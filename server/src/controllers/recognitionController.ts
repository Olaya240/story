import type { RequestHandler } from "express";
import { z } from "zod";
import { prisma } from "../database/prismaClient.js";
import { ApiError } from "../middlewares/error.js";
import { Prisma } from "@prisma/client";
import {
  awardRecognitionPoints,
  recognitionBadgeRules,
  recognitionCategories,
  reverseRecognitionPoints,
} from "../services/recognitionPointsService.js";

const recognitionInput = z.object({
  recipientId: z.string().min(1, "Recipient ID is required"),
  badge: z.enum(recognitionCategories, {
    errorMap: () => ({ message: `Invalid badge category. Must be one of: ${recognitionCategories.join(", ")}` }),
  }),
  category: z.enum(recognitionCategories, {
    errorMap: () => ({ message: `Invalid category. Must be one of: ${recognitionCategories.join(", ")}` }),
  }),
  message: z.string().trim().min(3, "Message must be at least 3 characters").max(2000),
});

const managerRoles = new Set(["ADMINISTRATOR", "HR_MANAGER", "DEPARTMENT_MANAGER"]);

function requireUser(req: Express.Request) {
  if (!req.user) throw new ApiError(401, "Authentication required");
  return req.user;
}

async function writeAuditLog(
  employeeId: string,
  action: string,
  resource: string,
  details?: string
): Promise<void> {
  try {
    const userRow = await prisma.user.findUnique({ where: { employeeId } });
    await prisma.auditLog.create({
      data: {
        action,
        resource,
        userId: userRow?.id ?? null,
        details,
      },
    });
  } catch (err) {
    console.error("[AuditLog] Failed to write audit log:", err);
  }
}

const toInitials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

// ── GET /api/recognitions ───────────────────────────────────────────────────

export const listRecognitions: RequestHandler = async (req, res, next) => {
  try {
    const user = requireUser(req);
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
    const category = typeof req.query.category === "string" ? req.query.category : undefined;
    const department = typeof req.query.department === "string" ? req.query.department : undefined;
    const search = typeof req.query.search === "string" ? req.query.search.trim() : undefined;

    const where: Prisma.RecognitionWhereInput = {};

    if (category && category !== "All Awards" && category !== "ALL") {
      where.category = category;
    }

    if (department && department !== "ALL") {
      where.to = { department: { name: department } };
    }

    if (search) {
      where.OR = [
        { message: { contains: search } },
        { from: { name: { contains: search } } },
        { to: { name: { contains: search } } },
      ];
    }

    const [records, total] = await Promise.all([
      prisma.recognition.findMany({
        where,
        include: {
          from: { include: { department: true } },
          to: { include: { department: true } },
          comments: true,
          pointTransaction: true,
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.recognition.count({ where }),
    ]);

    res.json({
      data: records.map((record) => ({
        id: record.id,
        badge: record.badge,
        category: record.category,
        message: record.message,
        reactions: record.reactions,
        comments: record.comments.length,
        pointsAwarded: record.pointTransaction?.points ?? 10,
        createdAt: record.createdAt.toISOString(),
        canDelete:
          record.fromId === user.id ||
          (managerRoles.has(user.role) &&
            (user.role !== "DEPARTMENT_MANAGER" || record.to.department.name === user.department)),
        from: {
          id: record.from.id,
          name: record.from.name,
          title: record.from.title,
          department: record.from.department.name,
          avatar: record.from.avatar,
          initials: toInitials(record.from.name),
        },
        to: {
          id: record.to.id,
          name: record.to.name,
          title: record.to.title,
          department: record.to.department.name,
          avatar: record.to.avatar,
          initials: toInitials(record.to.name),
        },
      })),
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    next(error);
  }
};

// ── POST /api/recognitions ──────────────────────────────────────────────────

export const createRecognition: RequestHandler = async (req, res, next) => {
  try {
    const user = requireUser(req);
    const body = recognitionInput.parse(req.body);

    if (body.recipientId === user.id) {
      throw new ApiError(422, "You cannot recognize yourself");
    }

    const recipient = await prisma.employee.findUnique({
      where: { id: body.recipientId },
      include: { department: true },
    });

    if (!recipient) {
      throw new ApiError(404, "Recognition recipient not found");
    }

    if (user.role === "DEPARTMENT_MANAGER" && recipient.department.name !== user.department) {
      throw new ApiError(403, "Department managers may only recognize employees in their department");
    }

    const { recipientId, ...recognitionData } = body;

    // Atomic creation: Recognition + EmployeePointTransaction + EmployeePoints + EmployeeBadge
    const recognition = await prisma.$transaction(async (tx) => {
      const created = await tx.recognition.create({
        data: {
          ...(recognitionData as any),
          fromId: user.id,
          toId: recipientId,
          reactions: 0,
        },
      });

      await awardRecognitionPoints(tx, created.id, user.id, recipientId);
      return created;
    });

    await writeAuditLog(user.id, "CREATE", "RECOGNITION", recognition.id);

    res.status(201).json({
      message: "Recognition submitted successfully",
      data: { id: recognition.id },
    });
  } catch (error) {
    next(
      error instanceof z.ZodError
        ? new ApiError(400, error.issues[0]?.message ?? "Invalid recognition request")
        : error
    );
  }
};

// ── DELETE /api/recognitions/:id ────────────────────────────────────────────

export const deleteRecognition: RequestHandler = async (req, res, next) => {
  try {
    const user = requireUser(req);
    const id = z.string().min(1).parse(req.params.id);

    // Atomic deletion: Recognition + EmployeePointTransaction + EmployeePoints recalculation + Badge cleanup
    await prisma.$transaction(async (tx) => {
      const recognition = await tx.recognition.findUnique({
        where: { id },
        include: { to: { include: { department: true } } },
      });

      if (!recognition) {
        throw new ApiError(404, "Recognition not found");
      }

      if (recognition.fromId !== user.id && !managerRoles.has(user.role)) {
        throw new ApiError(403, "You may only delete your own recognition");
      }

      if (user.role === "DEPARTMENT_MANAGER" && recognition.to.department.name !== user.department) {
        throw new ApiError(403, "Department managers may only delete recognitions in their department");
      }

      await reverseRecognitionPoints(tx, id, recognition.toId);
      await tx.recognition.delete({ where: { id } });
    });

    await writeAuditLog(user.id, "DELETE", "RECOGNITION", id);

    res.status(204).send();
  } catch (error) {
    next(
      error instanceof z.ZodError
        ? new ApiError(400, error.issues[0]?.message ?? "Invalid recognition request")
        : error
    );
  }
};

// ── POST /api/recognitions/:id/reactions ────────────────────────────────────

export const toggleRecognitionReaction: RequestHandler = async (req, res, next) => {
  try {
    requireUser(req);
    const id = z.string().min(1).parse(req.params.id);

    const recognition = await prisma.recognition.update({
      where: { id },
      data: {
        reactions: { increment: 1 },
      },
      select: { id: true, reactions: true },
    });

    res.json({
      message: "Reaction recorded",
      reactions: recognition.reactions,
    });
  } catch (error) {
    next(error);
  }
};

// ── GET /api/recognition/leaderboard ────────────────────────────────────────

export const getRecognitionLeaderboard: RequestHandler = async (req, res, next) => {
  try {
    requireUser(req);
    const scope = (req.query.scope as string) || "global";
    const department = req.query.department as string | undefined;
    const timeframe = (req.query.timeframe as string) || "all_time";
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));

    if (timeframe === "monthly") {
      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

      const whereClause: Prisma.EmployeePointTransactionWhereInput = {
        createdAt: { gte: startOfMonth },
      };

      if (department && department !== "ALL") {
        whereClause.employee = { department: { name: department } };
      }

      const grouped = await prisma.employeePointTransaction.groupBy({
        by: ["employeeId"],
        where: whereClause,
        _sum: { points: true },
        _count: { id: true },
        orderBy: [{ _sum: { points: "desc" } }, { _count: { id: "desc" } }],
        take: limit,
      });

      const empIds = grouped.map((g) => g.employeeId);
      const employees = await prisma.employee.findMany({
        where: { id: { in: empIds } },
        include: { department: true },
      });
      const empMap = new Map(employees.map((e) => [e.id, e]));

      const leaderboard = grouped.map((item, index) => {
        const emp = empMap.get(item.employeeId);
        return {
          rank: index + 1,
          employeeId: item.employeeId,
          name: emp?.name ?? "Unknown",
          title: emp?.title ?? "Hospitality Professional",
          department: emp?.department.name ?? "Unassigned",
          totalPoints: item._sum.points ?? 0,
          recognitionCount: item._count.id,
          avatar: emp?.avatar ?? null,
          initials: toInitials(emp?.name ?? "UN"),
        };
      });

      res.json({ leaderboard, timeframe: "monthly", scope });
      return;
    }

    // All-time leaderboard based on EmployeePoints model with deterministic tie-breaking
    const where: Prisma.EmployeePointsWhereInput = {
      totalPoints: { gt: 0 },
    };

    if (department && department !== "ALL") {
      where.employee = { department: { name: department } };
    }

    const points = await prisma.employeePoints.findMany({
      where,
      orderBy: [
        { totalPoints: "desc" },
        { employee: { recognitionsWon: { _count: "desc" } } },
        { employee: { name: "asc" } },
        { employee: { id: "asc" } },
      ],
      include: {
        employee: {
          include: {
            department: true,
            _count: { select: { recognitionsWon: true } },
          },
        },
      },
      take: limit,
    });

    const leaderboard = points.map((item, index) => ({
      rank: index + 1,
      employeeId: item.employeeId,
      name: item.employee.name,
      title: item.employee.title,
      department: item.employee.department.name,
      totalPoints: item.totalPoints,
      recognitionCount: item.employee._count.recognitionsWon,
      avatar: item.employee.avatar,
      initials: toInitials(item.employee.name),
    }));

    res.json({ leaderboard, timeframe: "all_time", scope });
  } catch (error) {
    next(error);
  }
};

// ── GET /api/recognition/my-stats & /api/recognition/points ──────────────────

export const getMyRecognitionStats: RequestHandler = async (req, res, next) => {
  try {
    const user = requireUser(req);

    const [pointsRecord, receivedCount, givenCount, badges, allRanked] = await Promise.all([
      prisma.employeePoints.findUnique({ where: { employeeId: user.id } }),
      prisma.recognition.count({ where: { toId: user.id } }),
      prisma.recognition.count({ where: { fromId: user.id } }),
      prisma.employeeBadge.findMany({
        where: { employeeId: user.id },
        orderBy: { awardedAt: "desc" },
      }),
      prisma.employeePoints.findMany({
        where: { totalPoints: { gt: 0 } },
        orderBy: [
          { totalPoints: "desc" },
          { employee: { recognitionsWon: { _count: "desc" } } },
          { employee: { name: "asc" } },
          { employee: { id: "asc" } },
        ],
        select: { employeeId: true },
      }),
    ]);

    const totalPoints = pointsRecord?.totalPoints ?? 0;
    const userRankIndex = allRanked.findIndex((r) => r.employeeId === user.id);
    const rank = userRankIndex !== -1 ? userRankIndex + 1 : null;
    const rankedEmployeeCount = allRanked.length;

    // Tier calculation
    let tier = "Bronze";
    let nextTier = "Silver";
    let nextTierPoints = 100;

    if (totalPoints >= 500) {
      tier = "Diamond Legend";
      nextTier = "Max Tier";
      nextTierPoints = 500;
    } else if (totalPoints >= 250) {
      tier = "Gold Luminary";
      nextTier = "Diamond Legend";
      nextTierPoints = 500;
    } else if (totalPoints >= 100) {
      tier = "Silver Star";
      nextTier = "Gold Luminary";
      nextTierPoints = 250;
    } else if (totalPoints >= 50) {
      tier = "Bronze Star";
      nextTier = "Silver Star";
      nextTierPoints = 100;
    }

    const progressToNextTier =
      nextTierPoints > 0 ? Math.min(100, Math.round((totalPoints / nextTierPoints) * 100)) : 100;

    res.json({
      totalPoints,
      receivedCount,
      givenCount,
      rank,
      rankedEmployeeCount,
      tier,
      nextTier,
      nextTierPoints,
      progressToNextTier,
      badges: badges.map((b) => {
        const rule = recognitionBadgeRules.find((r) => r.badgeType === b.badgeType);
        return {
          id: b.id,
          badgeType: b.badgeType,
          title: rule?.title ?? b.badgeType,
          description: rule?.description ?? "",
          awardedAt: b.awardedAt.toISOString(),
        };
      }),
    });
  } catch (error) {
    next(error);
  }
};

// ── GET /api/recognition/badges ─────────────────────────────────────────────

export const getMyRecognitionBadges: RequestHandler = async (req, res, next) => {
  try {
    const user = requireUser(req);

    const earnedBadges = await prisma.employeeBadge.findMany({
      where: { employeeId: user.id },
    });

    const earnedMap = new Map(earnedBadges.map((b) => [b.badgeType, b.awardedAt.toISOString()]));

    const catalog = recognitionBadgeRules.map((rule) => {
      const awardedAt = earnedMap.get(rule.badgeType);
      return {
        badgeType: rule.badgeType,
        title: rule.title,
        description: rule.description,
        minimumRecognitions: rule.minimumRecognitions,
        minimumPoints: rule.minimumPoints,
        isUnlocked: Boolean(awardedAt),
        awardedAt: awardedAt ?? null,
      };
    });

    res.json({
      earnedCount: earnedBadges.length,
      totalBadges: recognitionBadgeRules.length,
      data: catalog,
    });
  } catch (error) {
    next(error);
  }
};

// ── GET /api/recognition/transactions ───────────────────────────────────────

export const getRecognitionTransactions: RequestHandler = async (req, res, next) => {
  try {
    const user = requireUser(req);
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));

    const where: Prisma.EmployeePointTransactionWhereInput = {
      employeeId: user.id,
    };

    const [transactions, total] = await Promise.all([
      prisma.employeePointTransaction.findMany({
        where,
        include: {
          recognition: {
            include: {
              from: { select: { name: true, department: true } },
            },
          },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.employeePointTransaction.count({ where }),
    ]);

    res.json({
      data: transactions.map((t) => ({
        id: t.id,
        points: t.points,
        reason: t.reason,
        createdAt: t.createdAt.toISOString(),
        recognition: t.recognition
          ? {
              id: t.recognition.id,
              badge: t.recognition.badge,
              category: t.recognition.category,
              from: t.recognition.from.name,
              department: t.recognition.from.department.name,
            }
          : null,
      })),
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    next(error);
  }
};

// ── GET /api/recognition/analytics ──────────────────────────────────────────

export const getRecognitionAnalytics: RequestHandler = async (req, res, next) => {
  try {
    requireUser(req);

    // Support both startDate/endDate and from/to
    const rawFrom = req.query.from ?? req.query.startDate;
    const rawTo = req.query.to ?? req.query.endDate;
    const department = typeof req.query.department === "string" ? req.query.department : undefined;

    let startDate: Date | undefined;
    let endDate: Date | undefined;

    if (rawFrom) {
      startDate = new Date(String(rawFrom));
      if (isNaN(startDate.getTime())) {
        throw new ApiError(400, "Invalid start date parameter");
      }
    }

    if (rawTo) {
      endDate = new Date(String(rawTo));
      if (isNaN(endDate.getTime())) {
        throw new ApiError(400, "Invalid end date parameter");
      }
    }

    if (startDate && endDate && startDate > endDate) {
      throw new ApiError(400, "startDate must be before or equal to endDate");
    }

    const createdAt: Prisma.DateTimeFilter | undefined =
      startDate || endDate
        ? {
            ...(startDate ? { gte: startDate } : {}),
            ...(endDate ? { lte: endDate } : {}),
          }
        : undefined;

    const recognitionWhere: Prisma.RecognitionWhereInput = {};
    if (createdAt) recognitionWhere.createdAt = createdAt;
    if (department && department !== "ALL") {
      recognitionWhere.to = { department: { name: department } };
    }

    const [
      totalRecognitions,
      totalPointsAgg,
      activeRecognizers,
      byCategory,
      byRecipient,
      badgeDistribution,
      reactionsAgg,
      commentsCount,
      allRecsForDept,
    ] = await Promise.all([
      prisma.recognition.count({ where: recognitionWhere }),
      prisma.employeePointTransaction.aggregate({
        where: createdAt ? { createdAt } : {},
        _sum: { points: true },
      }),
      prisma.recognition.groupBy({
        by: ["fromId"],
        where: recognitionWhere,
        _count: { id: true },
        orderBy: { _count: { id: "desc" } },
        take: 10,
      }),
      prisma.recognition.groupBy({
        by: ["category"],
        where: recognitionWhere,
        _count: { id: true },
        orderBy: { _count: { id: "desc" } },
      }),
      prisma.recognition.groupBy({
        by: ["toId"],
        where: recognitionWhere,
        _count: { id: true },
        orderBy: { _count: { id: "desc" } },
        take: 10,
      }),
      prisma.employeeBadge.groupBy({
        by: ["badgeType"],
        _count: { id: true },
      }),
      prisma.recognition.aggregate({
        where: recognitionWhere,
        _sum: { reactions: true },
      }),
      prisma.comment.count({
        where: {
          recognitionId: { not: null },
          ...(createdAt ? { recognition: { createdAt } } : {}),
        },
      }),
      prisma.recognition.findMany({
        where: recognitionWhere,
        select: {
          to: { select: { department: { select: { name: true } } } },
        },
      }),
    ]);

    // Query involved employees for names, titles, departments, avatars
    const involvedIds = Array.from(
      new Set([...activeRecognizers.map((r) => r.fromId), ...byRecipient.map((r) => r.toId)])
    );

    const involvedEmployees = await prisma.employee.findMany({
      where: { id: { in: involvedIds } },
      include: { department: true, recognitionPoints: true },
    });

    const empMap = new Map(involvedEmployees.map((e) => [e.id, e]));

    // Recognitions by department calculation
    const deptCounts = new Map<string, number>();
    for (const r of allRecsForDept) {
      const deptName = r.to.department.name;
      deptCounts.set(deptName, (deptCounts.get(deptName) ?? 0) + 1);
    }

    const byDepartment = Array.from(deptCounts.entries()).map(([deptName, count]) => ({
      department: deptName,
      count,
    }));

    // Real Trend Series (grouped by period)
    const isPostgres = Boolean(process.env.DATABASE_URL?.startsWith("postgres") || process.env.DATABASE_URL?.startsWith("postgresql"));

    const trendQuery = isPostgres
      ? Prisma.sql`
        SELECT 
          to_char(r."createdAt", 'YYYY-MM') AS period,
          COUNT(DISTINCT r.id) AS recognitions,
          COALESCE(SUM(ept.points), 0) AS points
        FROM "Recognition" r
        LEFT JOIN "EmployeePointTransaction" ept ON r.id = ept."recognitionId"
        ${
          createdAt
            ? Prisma.sql`WHERE r."createdAt" >= ${createdAt.gte ?? new Date(0)} AND r."createdAt" <= ${
                createdAt.lte ?? new Date("9999-12-31")
              }`
            : Prisma.empty
        }
        GROUP BY to_char(r."createdAt", 'YYYY-MM')
        ORDER BY period ASC
      `
      : Prisma.sql`
        SELECT 
          strftime('%Y-%m', r.createdAt) AS period,
          COUNT(DISTINCT r.id) AS recognitions,
          COALESCE(SUM(ept.points), 0) AS points
        FROM Recognition r
        LEFT JOIN EmployeePointTransaction ept ON r.id = ept.recognitionId
        ${
          createdAt
            ? Prisma.sql`WHERE r.createdAt >= ${createdAt.gte ?? new Date(0)} AND r.createdAt <= ${
                createdAt.lte ?? new Date("9999-12-31")
              }`
            : Prisma.empty
        }
        GROUP BY strftime('%Y-%m', r.createdAt)
        ORDER BY period ASC
      `;

    const trendRecords = await prisma.$queryRaw<Array<{ period: string; recognitions: number; points: number }>>(trendQuery);

    // Points distribution bracket calculation
    const allPoints = await prisma.employeePoints.findMany({
      select: { totalPoints: true },
    });

    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;

    for (const p of allPoints) {
      if (p.totalPoints <= 50) b0++;
      else if (p.totalPoints <= 100) b1++;
      else if (p.totalPoints <= 250) b2++;
      else if (p.totalPoints <= 500) b3++;
      else b4++;
    }

    const pointsDistribution = [
      { bracket: "0 - 50 pts", count: b0 },
      { bracket: "51 - 100 pts", count: b1 },
      { bracket: "101 - 250 pts", count: b2 },
      { bracket: "251 - 500 pts", count: b3 },
      { bracket: "500+ pts", count: b4 },
    ];

    res.json({
      summary: {
        totalRecognitions,
        totalPoints: totalPointsAgg._sum.points ?? 0,
        activeRecognizers: activeRecognizers.length,
        totalReactions: reactionsAgg._sum.reactions ?? 0,
        totalComments: commentsCount,
      },
      byCategory: byCategory.map((item) => ({
        category: item.category,
        count: item._count.id,
      })),
      byDepartment,
      badgeDistribution: badgeDistribution.map((item) => ({
        badgeType: item.badgeType,
        count: item._count.id,
      })),
      pointsDistribution,
      trend: trendRecords.map((item) => ({
        period: item.period,
        recognitions: Number(item.recognitions),
        points: Number(item.points),
      })),
      topRecognized: byRecipient.map((item, index) => {
        const emp = empMap.get(item.toId);
        return {
          rank: index + 1,
          employeeId: item.toId,
          name: emp?.name ?? "Unknown",
          title: emp?.title ?? "Hospitality Professional",
          department: emp?.department.name ?? "Unassigned",
          avatar: emp?.avatar ?? null,
          recognitionsReceived: item._count.id,
          totalPoints: emp?.recognitionPoints?.totalPoints ?? 0,
        };
      }),
      topGivers: activeRecognizers.map((item, index) => {
        const emp = empMap.get(item.fromId);
        return {
          rank: index + 1,
          employeeId: item.fromId,
          name: emp?.name ?? "Unknown",
          title: emp?.title ?? "Hospitality Professional",
          department: emp?.department.name ?? "Unassigned",
          avatar: emp?.avatar ?? null,
          recognitionsGiven: item._count.id,
          pointsEarned: emp?.recognitionPoints?.totalPoints ?? 0,
        };
      }),
      topContributors: activeRecognizers.map((item, index) => {
        const emp = empMap.get(item.fromId);
        return {
          rank: index + 1,
          employeeId: item.fromId,
          name: emp?.name ?? "Unknown",
          title: emp?.title ?? "Hospitality Professional",
          department: emp?.department.name ?? "Unassigned",
          avatar: emp?.avatar ?? null,
          recognitionsGiven: item._count.id,
          pointsEarned: emp?.recognitionPoints?.totalPoints ?? 0,
        };
      }),
    });
  } catch (error) {
    next(
      error instanceof z.ZodError
        ? new ApiError(400, error.issues[0]?.message ?? "Invalid analytics query")
        : error
    );
  }
};

