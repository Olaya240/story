import type { RequestHandler } from "express";
import { z } from "zod";
import { prisma } from "../database/prismaClient.js";
import { ApiError } from "../middlewares/error.js";

function getUser(req: Express.Request) {
  if (!req.user) throw new ApiError(401, "Authentication required");
  return req.user;
}

const managerRoles = ["ADMINISTRATOR", "HR_MANAGER", "DEPARTMENT_MANAGER"];
const adminRoles = ["ADMINISTRATOR", "HR_MANAGER"];

// ──────────────────────────────────────────────────────────────
// GOALS
// ──────────────────────────────────────────────────────────────

const goalInput = z.object({
  title: z.string().trim().min(3).max(200),
  description: z.string().trim().max(1000).optional().nullable(),
  dueDate: z.coerce.date(),
  status: z.enum(["NOT_STARTED", "IN_PROGRESS", "COMPLETED", "ON_HOLD"]).default("IN_PROGRESS"),
  progress: z.number().int().min(0).max(100).default(0),
  category: z.enum(["INDIVIDUAL", "DEPARTMENT", "ORGANIZATIONAL"]).default("INDIVIDUAL"),
  department: z.string().trim().optional().nullable(),
  employeeId: z.string().optional(),
});

export const listGoals: RequestHandler = async (req, res, next) => {
  try {
    const user = getUser(req);
    const category = typeof req.query.category === "string" ? req.query.category : undefined;
    const status = typeof req.query.status === "string" ? req.query.status : undefined;
    const department = typeof req.query.department === "string" ? req.query.department : undefined;
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));

    const where: any = {};

    if (!managerRoles.includes(user.role)) {
      where.employeeId = user.id;
    } else if (user.role === "DEPARTMENT_MANAGER") {
      where.OR = [
        { employeeId: user.id },
        { employee: { department: { name: user.department } } }
      ];
    }

    if (category) where.category = category;
    if (status) where.status = status;
    if (department && adminRoles.includes(user.role)) where.department = department;

    const [goals, total] = await Promise.all([
      prisma.goal.findMany({
        where,
        include: { employee: { include: { department: true } } },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.goal.count({ where }),
    ]);

    const formatted = goals.map((g) => ({
      id: g.id,
      title: g.title,
      description: g.description,
      dueDate: g.dueDate.toISOString(),
      status: g.status,
      progress: g.progress,
      category: g.category,
      department: g.department,
      employee: {
        id: g.employee.id,
        name: g.employee.name,
        title: g.employee.title,
        avatar: g.employee.avatar,
        department: g.employee.department.name,
      },
      createdAt: g.createdAt.toISOString(),
      updatedAt: g.updatedAt.toISOString(),
    }));

    res.json({ data: formatted, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } });
  } catch (err) {
    next(err);
  }
};

async function checkGoalScope(user: NonNullable<Express.Request["user"]>, targetEmployeeId: string) {
  if (targetEmployeeId === user.id) return;
  if (adminRoles.includes(user.role)) return;
  if (user.role === "DEPARTMENT_MANAGER") {
    const targetEmp = await prisma.employee.findUnique({
      where: { id: targetEmployeeId },
      include: { department: true }
    });
    if (!targetEmp || targetEmp.department.name !== user.department) {
      throw new ApiError(403, "Department managers can only manage goals for employees in their own department");
    }
    return;
  }
  throw new ApiError(403, "Permission denied");
}

export const createGoal: RequestHandler = async (req, res, next) => {
  try {
    const user = getUser(req);
    const body = goalInput.parse(req.body);
    const targetId = (managerRoles.includes(user.role) && body.employeeId) ? body.employeeId : user.id;
    await checkGoalScope(user, targetId);

    const goal = await prisma.goal.create({
      data: {
        title: body.title,
        description: body.description,
        dueDate: body.dueDate,
        status: body.status,
        progress: body.progress,
        category: body.category,
        department: body.department,
        employeeId: targetId,
      },
      include: { employee: { include: { department: true } } },
    });

    await prisma.auditLog.create({
      data: { action: "CREATE", resource: "GOAL", userId: user.id, details: goal.id },
    });

    res.status(201).json({
      data: {
        id: goal.id,
        title: goal.title,
        description: goal.description,
        dueDate: goal.dueDate.toISOString(),
        status: goal.status,
        progress: goal.progress,
        category: goal.category,
        department: goal.department,
        employee: {
          id: goal.employee.id,
          name: goal.employee.name,
          title: goal.employee.title,
          avatar: goal.employee.avatar,
          department: goal.employee.department.name,
        },
        createdAt: goal.createdAt.toISOString(),
        updatedAt: goal.updatedAt.toISOString(),
      },
    });
  } catch (err) {
    next(err);
  }
};

export const updateGoal: RequestHandler = async (req, res, next) => {
  try {
    const user = getUser(req);
    const id = req.params.id as string;
    const existing = await prisma.goal.findUnique({ where: { id } });
    if (!existing) throw new ApiError(404, "Goal not found");
    await checkGoalScope(user, existing.employeeId);

    const body = goalInput.partial().parse(req.body);
    const updated = await prisma.goal.update({
      where: { id },
      data: {
        title: body.title,
        description: body.description,
        dueDate: body.dueDate,
        status: body.status,
        progress: body.progress,
        category: body.category,
        department: body.department,
      },
      include: { employee: { include: { department: true } } },
    });

    await prisma.auditLog.create({
      data: { action: "UPDATE", resource: "GOAL", userId: user.id, details: id },
    });

    res.json({
      data: {
        id: updated.id,
        title: updated.title,
        description: updated.description,
        dueDate: updated.dueDate.toISOString(),
        status: updated.status,
        progress: updated.progress,
        category: updated.category,
        department: updated.department,
        employee: {
          id: updated.employee.id,
          name: updated.employee.name,
          title: updated.employee.title,
          avatar: updated.employee.avatar,
          department: updated.employee.department.name,
        },
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
      },
    });
  } catch (err) {
    next(err);
  }
};

export const deleteGoal: RequestHandler = async (req, res, next) => {
  try {
    const user = getUser(req);
    const id = req.params.id as string;
    const existing = await prisma.goal.findUnique({ where: { id } });
    if (!existing) throw new ApiError(404, "Goal not found");
    await checkGoalScope(user, existing.employeeId);

    await prisma.goal.delete({ where: { id } });
    await prisma.auditLog.create({
      data: { action: "DELETE", resource: "GOAL", userId: user.id, details: id },
    });

    res.status(204).send();
  } catch (err) {
    next(err);
  }
};

// ──────────────────────────────────────────────────────────────
// PERFORMANCE REVIEWS
// ──────────────────────────────────────────────────────────────

const reviewInput = z.object({
  cycleName: z.string().trim().min(3).max(200),
  employeeId: z.string(),
  reviewerId: z.string().optional(),
  selfScore: z.number().min(1).max(10).optional(),
  selfAssessment: z.string().trim().max(5000).optional(),
  managerScore: z.number().min(1).max(10).optional(),
  managerFeedback: z.string().trim().max(5000).optional(),
});

export const listReviews: RequestHandler = async (req, res, next) => {
  try {
    const user = getUser(req);
    const status = typeof req.query.status === "string" ? req.query.status : undefined;
    const cycle = typeof req.query.cycle === "string" ? req.query.cycle : undefined;
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));

    const where: any = {};
    if (!adminRoles.includes(user.role)) {
      where.OR = [{ employeeId: user.id }, { reviewerId: user.id }];
    }
    if (status) where.status = status;
    if (cycle) where.cycleName = { contains: cycle };

    const [reviews, total] = await Promise.all([
      prisma.performanceReview.findMany({
        where,
        include: {
          employee: { include: { department: true } },
          reviewer: { include: { department: true } },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.performanceReview.count({ where }),
    ]);

    const formatted = reviews.map((r) => ({
      id: r.id,
      cycleName: r.cycleName,
      status: r.status,
      selfScore: r.selfScore,
      selfAssessment: r.selfAssessment,
      managerScore: r.managerScore,
      managerFeedback: r.managerFeedback,
      finalScore: r.finalScore,
      reviewedAt: r.reviewedAt?.toISOString() ?? null,
      employee: {
        id: r.employee.id,
        name: r.employee.name,
        title: r.employee.title,
        avatar: r.employee.avatar,
        department: r.employee.department.name,
      },
      reviewer: {
        id: r.reviewer.id,
        name: r.reviewer.name,
        title: r.reviewer.title,
        avatar: r.reviewer.avatar,
        department: r.reviewer.department.name,
      },
      createdAt: r.createdAt.toISOString(),
    }));

    res.json({ data: formatted, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } });
  } catch (err) {
    next(err);
  }
};

export const createReview: RequestHandler = async (req, res, next) => {
  try {
    const user = getUser(req);
    if (!managerRoles.includes(user.role)) throw new ApiError(403, "Only managers can create review cycles");

    const body = reviewInput.parse(req.body);
    const employee = await prisma.employee.findUnique({
      where: { id: body.employeeId },
      select: { id: true, department: { select: { name: true } } },
    });
    if (!employee) throw new ApiError(404, "Employee not found");
    if (user.role === "DEPARTMENT_MANAGER" && employee.department.name !== user.department) {
      throw new ApiError(403, "Cannot create a review outside your department");
    }
    const reviewerId = user.role === "DEPARTMENT_MANAGER" ? user.id : body.reviewerId || user.id;

    const review = await prisma.performanceReview.create({
      data: {
        cycleName: body.cycleName,
        employeeId: body.employeeId,
        reviewerId,
        status: "PENDING_SELF",
      },
      include: {
        employee: { include: { department: true } },
        reviewer: { include: { department: true } },
      },
    });

    await prisma.notification.create({
      data: {
        userId: (await prisma.user.findFirst({ where: { employeeId: body.employeeId } }))?.id || "",
        type: "Review",
        title: `Performance review started: ${body.cycleName}`,
        body: "Please complete your self-assessment to begin your performance review.",
        link: `/app/performance?tab=reviews&id=${review.id}`,
      },
    });

    await prisma.auditLog.create({
      data: { action: "CREATE", resource: "PERFORMANCE_REVIEW", userId: user.id, details: review.id },
    });

    res.status(201).json({ data: review });
  } catch (err) {
    next(err);
  }
};

export const submitSelfAssessment: RequestHandler = async (req, res, next) => {
  try {
    const user = getUser(req);
    const id = req.params.id as string;

    const existing = await prisma.performanceReview.findUnique({ where: { id } });
    if (!existing) throw new ApiError(404, "Review not found");
    if (existing.employeeId !== user.id) throw new ApiError(403, "Only the reviewee can submit self-assessment");
    if (existing.status !== "PENDING_SELF") throw new ApiError(400, "Self-assessment already submitted");

    const { selfScore, selfAssessment } = z.object({
      selfScore: z.number().min(1).max(10),
      selfAssessment: z.string().trim().min(10).max(5000),
    }).parse(req.body);

    const updated = await prisma.performanceReview.update({
      where: { id },
      data: { selfScore, selfAssessment, status: "PENDING_MANAGER" },
      include: {
        employee: { include: { department: true } },
        reviewer: { include: { department: true } },
      },
    });

    const reviewerUser = await prisma.user.findFirst({ where: { employeeId: existing.reviewerId } });
    if (reviewerUser) {
      await prisma.notification.create({
        data: {
          userId: reviewerUser.id,
          type: "Review",
          title: `Self-assessment completed by ${user.name}`,
          body: `${user.name} has submitted their self-assessment. Your manager feedback is required.`,
          link: `/app/performance?tab=reviews&id=${id}`,
        },
      });
    }

    await prisma.auditLog.create({
      data: { action: "UPDATE", resource: "PERFORMANCE_REVIEW", userId: user.id, details: `self:${id}` },
    });

    res.json({ data: updated });
  } catch (err) {
    next(err);
  }
};

export const submitManagerAssessment: RequestHandler = async (req, res, next) => {
  try {
    const user = getUser(req);
    const id = req.params.id as string;

    const existing = await prisma.performanceReview.findUnique({ where: { id } });
    if (!existing) throw new ApiError(404, "Review not found");
    if (existing.reviewerId !== user.id && !adminRoles.includes(user.role)) {
      throw new ApiError(403, "Only the assigned reviewer can submit manager assessment");
    }
    if (existing.status !== "PENDING_MANAGER") throw new ApiError(400, "Self-assessment not yet submitted");

    const { managerScore, managerFeedback } = z.object({
      managerScore: z.number().min(1).max(10),
      managerFeedback: z.string().trim().min(10).max(5000),
    }).parse(req.body);

    const selfScore = existing.selfScore ?? managerScore;
    const finalScore = Math.round(((selfScore * 0.4) + (managerScore * 0.6)) * 10) / 10;

    const updated = await prisma.performanceReview.update({
      where: { id },
      data: {
        managerScore,
        managerFeedback,
        finalScore,
        status: "COMPLETED",
        reviewedAt: new Date(),
      },
      include: {
        employee: { include: { department: true } },
        reviewer: { include: { department: true } },
      },
    });

    const employeeUser = await prisma.user.findFirst({ where: { employeeId: existing.employeeId } });
    if (employeeUser) {
      await prisma.notification.create({
        data: {
          userId: employeeUser.id,
          type: "Review",
          title: `Performance review completed — Score: ${finalScore}/10`,
          body: `Your ${existing.cycleName} review is complete. Final score: ${finalScore}/10.`,
          link: `/app/performance?tab=reviews&id=${id}`,
        },
      });
    }

    await prisma.auditLog.create({
      data: { action: "UPDATE", resource: "PERFORMANCE_REVIEW", userId: user.id, details: `manager:${id}` },
    });

    res.json({ data: updated });
  } catch (err) {
    next(err);
  }
};

export const getReview: RequestHandler = async (req, res, next) => {
  try {
    const user = getUser(req);
    const id = req.params.id as string;

    const review = await prisma.performanceReview.findUnique({
      where: { id },
      include: {
        employee: { include: { department: true } },
        reviewer: { include: { department: true } },
      },
    });

    if (!review) throw new ApiError(404, "Review not found");
    if (
      review.employeeId !== user.id &&
      review.reviewerId !== user.id &&
      !adminRoles.includes(user.role)
    ) {
      throw new ApiError(403, "Access denied");
    }

    res.json({ data: review });
  } catch (err) {
    next(err);
  }
};

// ──────────────────────────────────────────────────────────────
// CAREER PATHS
// ──────────────────────────────────────────────────────────────

export const listCareerPaths: RequestHandler = async (req, res, next) => {
  try {
    const department = typeof req.query.department === "string" ? req.query.department : undefined;
    const where: any = {};
    if (department) where.department = department;

    const paths = await prisma.careerPath.findMany({
      where,
      orderBy: [{ department: "asc" }, { level: "asc" }],
    });

    const formatted = paths.map((p) => ({
      id: p.id,
      department: p.department,
      level: p.level,
      title: p.title,
      nextTitle: p.nextTitle,
      requiredMonths: p.requiredMonths,
      coreSkills: JSON.parse(p.coreSkills || "[]"),
      salaryRange: p.salaryRange,
    }));

    res.json({ data: formatted });
  } catch (err) {
    next(err);
  }
};

export const createCareerPath: RequestHandler = async (req, res, next) => {
  try {
    const user = getUser(req);
    if (!adminRoles.includes(user.role)) throw new ApiError(403, "Only admins can manage career paths");

    const body = z.object({
      department: z.string().trim().min(2),
      level: z.number().int().min(1).max(5),
      title: z.string().trim().min(2),
      nextTitle: z.string().trim().optional().nullable(),
      requiredMonths: z.number().int().min(0).default(12),
      coreSkills: z.array(z.string()).default([]),
      salaryRange: z.string().trim().optional().nullable(),
    }).parse(req.body);

    const path = await prisma.careerPath.create({
      data: {
        department: body.department,
        level: body.level,
        title: body.title,
        nextTitle: body.nextTitle,
        requiredMonths: body.requiredMonths,
        coreSkills: JSON.stringify(body.coreSkills),
        salaryRange: body.salaryRange,
      },
    });

    await prisma.auditLog.create({
      data: { action: "CREATE", resource: "CAREER_PATH", userId: user.id, details: path.id },
    });

    res.status(201).json({ data: { ...path, coreSkills: JSON.parse(path.coreSkills) } });
  } catch (err) {
    next(err);
  }
};

export const getMyCareerProfile: RequestHandler = async (req, res, next) => {
  try {
    const user = getUser(req);

    const employee = await prisma.employee.findUnique({
      where: { id: user.id },
      include: {
        department: true,
        skills: true,
        careers: { orderBy: { updatedAt: "desc" }, take: 1 },
        goals: { where: { status: { not: "COMPLETED" } }, orderBy: { dueDate: "asc" }, take: 5 },
        performanceReviews: {
          orderBy: { createdAt: "desc" },
          take: 3,
          include: { reviewer: true },
        },
        promotionsTarget: {
          orderBy: { createdAt: "desc" },
          take: 1,
        },
        certificates: { take: 5 },
      },
    });

    if (!employee) throw new ApiError(404, "Employee not found");

    const latestCareer = employee.careers[0];
    const latestReview = employee.performanceReviews[0];
    const avgScore = employee.performanceReviews
      .filter((r) => r.finalScore !== null)
      .reduce((acc, r, _, arr) => acc + (r.finalScore! / arr.length), 0);

    const nextCareerPath = latestCareer
      ? await prisma.careerPath.findFirst({
          where: {
            department: employee.department.name,
            title: latestCareer.targetTitle,
          },
        })
      : null;

    const mySkills = employee.skills.map((s) => s.name.toLowerCase().trim());
    const requiredSkills: string[] = latestCareer
      ? JSON.parse(latestCareer.requiredSkills || "[]")
      : nextCareerPath
        ? JSON.parse(nextCareerPath?.coreSkills || "[]")
        : [];

    const missingSkills = requiredSkills.filter(
      (s) => !mySkills.some((ms) => ms.includes(s.toLowerCase()) || s.toLowerCase().includes(ms))
    );

    const promotionReadiness = avgScore >= 8 && missingSkills.length <= 2 && employee.goals.length >= 1;

    res.json({
      data: {
        id: employee.id,
        name: employee.name,
        title: employee.title,
        avatar: employee.avatar,
        department: employee.department.name,
        performanceScore: latestCareer?.performanceScore ?? (Math.round(avgScore * 10) || 0),
        currentCareer: latestCareer ? {
          currentTitle: latestCareer.currentTitle,
          targetTitle: latestCareer.targetTitle,
          promotionReady: latestCareer.promotionReady,
          requiredSkills: JSON.parse(latestCareer.requiredSkills || "[]"),
        } : null,
        skills: employee.skills.map((s) => ({ id: s.id, name: s.name })),
        missingSkills,
        promotionReadiness,
        latestReview: latestReview ? {
          cycleName: latestReview.cycleName,
          finalScore: latestReview.finalScore,
          status: latestReview.status,
          reviewedAt: latestReview.reviewedAt?.toISOString() ?? null,
        } : null,
        avgPerformanceScore: Math.round(avgScore * 10) / 10,
        activeGoals: employee.goals.map((g) => ({ id: g.id, title: g.title, progress: g.progress, dueDate: g.dueDate.toISOString() })),
        latestPromotion: employee.promotionsTarget[0] ?? null,
        certCount: employee.certificates.length,
      },
    });
  } catch (err) {
    next(err);
  }
};

// ──────────────────────────────────────────────────────────────
// COMPETENCIES
// ──────────────────────────────────────────────────────────────

export const listCompetencies: RequestHandler = async (req, res, next) => {
  try {
    const category = typeof req.query.category === "string" ? req.query.category : undefined;
    const department = typeof req.query.department === "string" ? req.query.department : undefined;
    const where: any = {};
    if (category) where.category = category;
    if (department) where.OR = [{ department }, { department: null }];

    const competencies = await prisma.competency.findMany({
      where,
      orderBy: [{ category: "asc" }, { level: "asc" }],
    });

    res.json({ data: competencies });
  } catch (err) {
    next(err);
  }
};

export const createCompetency: RequestHandler = async (req, res, next) => {
  try {
    const user = getUser(req);
    if (!adminRoles.includes(user.role)) throw new ApiError(403, "Admins only");

    const body = z.object({
      name: z.string().trim().min(2).max(120),
      category: z.enum(["Service", "Technical", "Leadership", "Compliance"]),
      level: z.number().int().min(1).max(4).default(1),
      description: z.string().trim().max(500).optional().nullable(),
      department: z.string().trim().optional().nullable(),
    }).parse(req.body);

    const comp = await prisma.competency.create({ data: body as any });
    await prisma.auditLog.create({
      data: { action: "CREATE", resource: "COMPETENCY", userId: user.id, details: comp.id },
    });

    res.status(201).json({ data: comp });
  } catch (err) {
    next(err);
  }
};

export const deleteCompetency: RequestHandler = async (req, res, next) => {
  try {
    const user = getUser(req);
    if (!adminRoles.includes(user.role)) throw new ApiError(403, "Admins only");
    const id = req.params.id as string;
    const existing = await prisma.competency.findUnique({ where: { id } });
    if (!existing) throw new ApiError(404, "Competency not found");
    await prisma.competency.delete({ where: { id } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
};

// ──────────────────────────────────────────────────────────────
// PROMOTIONS
// ──────────────────────────────────────────────────────────────

export const listPromotions: RequestHandler = async (req, res, next) => {
  try {
    const user = getUser(req);
    const status = typeof req.query.status === "string" ? req.query.status : undefined;
    const where: any = {};

    if (!managerRoles.includes(user.role)) {
      where.employeeId = user.id;
    } else if (user.role === "DEPARTMENT_MANAGER") {
      where.OR = [
        { employee: { department: { name: user.department } } },
        { nominatorId: user.id }
      ];
    }
    if (status) where.status = status;

    const promotions = await prisma.promotion.findMany({
      where,
      include: {
        employee: { include: { department: true } },
        nominator: { include: { department: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    res.json({ data: promotions });
  } catch (err) {
    next(err);
  }
};

export const createPromotion: RequestHandler = async (req, res, next) => {
  try {
    const user = getUser(req);
    if (!managerRoles.includes(user.role)) throw new ApiError(403, "Only managers can nominate promotions");

    const body = z.object({
      employeeId: z.string(),
      fromTitle: z.string().trim().min(2),
      toTitle: z.string().trim().min(2),
      notes: z.string().trim().max(2000).optional(),
    }).parse(req.body);

    const targetEmp = await prisma.employee.findUnique({
      where: { id: body.employeeId },
      include: { department: true }
    });
    if (!targetEmp) throw new ApiError(404, "Employee not found");
    if (user.role === "DEPARTMENT_MANAGER" && targetEmp.department.name !== user.department) {
      throw new ApiError(403, "Department managers can only nominate employees in their own department");
    }

    const promotion = await prisma.promotion.create({
      data: {
        employeeId: body.employeeId,
        fromTitle: body.fromTitle,
        toTitle: body.toTitle,
        notes: body.notes,
        nominatorId: user.id,
        status: "NOMINATED",
      },
      include: {
        employee: { include: { department: true, user: true } },
        nominator: { include: { department: true } },
      },
    });

    if (promotion.employee.user) {
      await prisma.notification.create({
        data: {
          userId: promotion.employee.user.id,
          type: "Promotion",
          title: `You have been nominated for promotion!`,
          body: `${user.name} has nominated you for ${body.toTitle}. HR will review shortly.`,
          link: `/app/performance?tab=promotions`,
        },
      });
    }

    await prisma.auditLog.create({
      data: { action: "CREATE", resource: "PROMOTION", userId: user.id, details: promotion.id },
    });

    res.status(201).json({ data: promotion });
  } catch (err) {
    next(err);
  }
};

export const updatePromotion: RequestHandler = async (req, res, next) => {
  try {
    const user = getUser(req);
    if (!adminRoles.includes(user.role)) throw new ApiError(403, "Only HR can approve/reject promotions");
    const id = req.params.id as string;

    const body = z.object({
      status: z.enum(["NOMINATED", "UNDER_REVIEW", "APPROVED", "REJECTED"]),
      notes: z.string().trim().max(2000).optional(),
    }).parse(req.body);

    const existing = await prisma.promotion.findUnique({ where: { id }, include: { employee: { include: { user: true } } } });
    if (!existing) throw new ApiError(404, "Promotion not found");

    const updated = await prisma.promotion.update({ where: { id }, data: body });

    if (existing.employee.user && (body.status === "APPROVED" || body.status === "REJECTED")) {
      await prisma.notification.create({
        data: {
          userId: existing.employee.user.id,
          type: "Promotion",
          title: `Promotion ${body.status.toLowerCase()}: ${existing.toTitle}`,
          body: body.status === "APPROVED"
            ? `Congratulations! Your promotion to ${existing.toTitle} has been approved.`
            : `Your promotion nomination for ${existing.toTitle} was not approved at this time.`,
          link: `/app/performance?tab=promotions`,
        },
      });
    }

    await prisma.auditLog.create({
      data: { action: "UPDATE", resource: "PROMOTION", userId: user.id, details: `${body.status}:${id}` },
    });

    res.json({ data: updated });
  } catch (err) {
    next(err);
  }
};

// ──────────────────────────────────────────────────────────────
// PERFORMANCE ANALYTICS
// ──────────────────────────────────────────────────────────────

export const getPerformanceAnalytics: RequestHandler = async (req, res, next) => {
  try {
    const user = getUser(req);
    if (!managerRoles.includes(user.role)) throw new ApiError(403, "Managers only");

    const [
      totalGoals,
      completedGoals,
      totalReviews,
      completedReviews,
      avgScore,
      totalPromotions,
      approvedPromotions,
      goalsByStatus,
      reviewsByCycle,
      promotionsByStatus,
      topPerformers,
    ] = await Promise.all([
      prisma.goal.count(),
      prisma.goal.count({ where: { status: "COMPLETED" } }),
      prisma.performanceReview.count(),
      prisma.performanceReview.count({ where: { status: "COMPLETED" } }),
      prisma.performanceReview.aggregate({
        where: { status: "COMPLETED", finalScore: { not: null } },
        _avg: { finalScore: true },
      }),
      prisma.promotion.count(),
      prisma.promotion.count({ where: { status: "APPROVED" } }),
      prisma.goal.groupBy({ by: ["status"], _count: { status: true } }),
      prisma.performanceReview.groupBy({
        by: ["cycleName"],
        _count: { id: true },
        _avg: { finalScore: true },
        orderBy: { _count: { id: "desc" } },
        take: 6,
      }),
      prisma.promotion.groupBy({ by: ["status"], _count: { status: true } }),
      prisma.performanceReview.findMany({
        where: { status: "COMPLETED", finalScore: { not: null } },
        orderBy: { finalScore: "desc" },
        take: 5,
        include: { employee: { include: { department: true } } },
      }),
    ]);

    const goalCompletionRate = totalGoals > 0 ? Math.round((completedGoals / totalGoals) * 100) : 0;
    const reviewCompletionRate = totalReviews > 0 ? Math.round((completedReviews / totalReviews) * 100) : 0;

    res.json({
      summary: {
        totalGoals,
        completedGoals,
        goalCompletionRate,
        totalReviews,
        completedReviews,
        reviewCompletionRate,
        avgPerformanceScore: Math.round((avgScore._avg.finalScore ?? 0) * 10) / 10,
        totalPromotions,
        approvedPromotions,
        promotionRate: totalPromotions > 0 ? Math.round((approvedPromotions / totalPromotions) * 100) : 0,
      },
      goalsByStatus: goalsByStatus.map((g) => ({ status: g.status, count: g._count.status })),
      reviewsByCycle: reviewsByCycle.map((r) => ({
        cycle: r.cycleName,
        count: r._count.id,
        avgScore: Math.round((r._avg.finalScore ?? 0) * 10) / 10,
      })),
      promotionsByStatus: promotionsByStatus.map((p) => ({ status: p.status, count: p._count.status })),
      topPerformers: topPerformers.map((r) => ({
        employeeId: r.employeeId,
        name: r.employee.name,
        title: r.employee.title,
        avatar: r.employee.avatar,
        department: r.employee.department.name,
        finalScore: r.finalScore,
        cycle: r.cycleName,
      })),
    });
  } catch (err) {
    next(err);
  }
};
