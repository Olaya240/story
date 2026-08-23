import type { RequestHandler } from "express";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "../database/prismaClient.js";
import { ApiError } from "../middlewares/error.js";

const analyticsRoles = ["ADMINISTRATOR", "HR_MANAGER", "DEPARTMENT_MANAGER"];
const querySchema = z.object({
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
});

type DepartmentRow = {
  id: string;
  name: string;
  employeeCount: bigint;
  activeEmployees: bigint;
  averageSatisfaction: number | null;
  averageTrainingProgress: number | null;
  recognitionCount: bigint;
  surveyResponses: bigint;
};

type TrendRow = { period: string; recognitions: bigint; certificates: bigint; surveyResponses: bigint };

const asNumber = (value: bigint | number | null) => Number(value ?? 0);

export const getAnalyticsOverview: RequestHandler = async (req, res, next) => {
  try {
    const user = req.user;
    if (!user) throw new ApiError(401, "Authentication required");
    if (!analyticsRoles.includes(user.role)) throw new ApiError(403, "Enterprise analytics are restricted to managers and administrators");

    const { from: requestedFrom, to: requestedTo } = querySchema.parse(req.query);
    if (requestedFrom && requestedTo && requestedFrom > requestedTo) {
      throw new ApiError(400, "from must be before to");
    }
    const defaultFrom = new Date();
    defaultFrom.setMonth(defaultFrom.getMonth() - 6);
    const from = requestedFrom ?? defaultFrom;
    const to = requestedTo ?? new Date();
    if (to.getTime() - from.getTime() > 366 * 24 * 60 * 60 * 1000) {
      throw new ApiError(400, "Analytics date range cannot exceed 366 days");
    }

    const authenticatedEmployee = await prisma.employee.findUnique({
      where: { id: user.id },
      select: { departmentId: true, department: { select: { name: true } } },
    });
    if (!authenticatedEmployee) throw new ApiError(404, "Authenticated employee record not found");

    // Department managers are always restricted to the department stored on their
    // employee record. No client department identifier is accepted by this API.
    const departmentId = user.role === "DEPARTMENT_MANAGER" ? authenticatedEmployee.departmentId : null;
    const scope = departmentId ? Prisma.sql`WHERE d.id = ${departmentId}` : Prisma.empty;

    const isPostgres = Boolean(process.env.DATABASE_URL?.startsWith("postgres") || process.env.DATABASE_URL?.startsWith("postgresql"));

    const deptQuery = isPostgres
      ? Prisma.sql`
        SELECT d.id, d.name,
          (SELECT COUNT(*) FROM "Employee" e WHERE e."departmentId" = d.id) AS "employeeCount",
          (SELECT COUNT(*) FROM "Employee" e WHERE e."departmentId" = d.id AND e.status = 'Active') AS "activeEmployees",
          (SELECT AVG(e.satisfaction) FROM "Employee" e WHERE e."departmentId" = d.id) AS "averageSatisfaction",
          (SELECT AVG(en.progress) FROM "Enrollment" en JOIN "Employee" e ON e.id = en."employeeId" WHERE e."departmentId" = d.id) AS "averageTrainingProgress",
          (SELECT COUNT(*) FROM "Recognition" r JOIN "Employee" recipient ON recipient.id = r."toId" WHERE recipient."departmentId" = d.id) AS "recognitionCount",
          (SELECT COUNT(*) FROM "SurveyResponse" sr JOIN "Employee" e ON e.id = sr."employeeId" WHERE e."departmentId" = d.id) AS "surveyResponses"
        FROM "Department" d
        ${scope}
        ORDER BY d.name ASC
      `
      : Prisma.sql`
        SELECT d.id, d.name,
          (SELECT COUNT(*) FROM Employee e WHERE e.departmentId = d.id) AS employeeCount,
          (SELECT COUNT(*) FROM Employee e WHERE e.departmentId = d.id AND e.status = 'Active') AS activeEmployees,
          (SELECT AVG(e.satisfaction) FROM Employee e WHERE e.departmentId = d.id) AS averageSatisfaction,
          (SELECT AVG(en.progress) FROM Enrollment en JOIN Employee e ON e.id = en.employeeId WHERE e.departmentId = d.id) AS averageTrainingProgress,
          (SELECT COUNT(*) FROM Recognition r JOIN Employee recipient ON recipient.id = r.toId WHERE recipient.departmentId = d.id) AS recognitionCount,
          (SELECT COUNT(*) FROM SurveyResponse sr JOIN Employee e ON e.id = sr.employeeId WHERE e.departmentId = d.id) AS surveyResponses
        FROM Department d
        ${scope}
        ORDER BY d.name ASC
      `;

    const trendQuery = isPostgres
      ? Prisma.sql`
        SELECT months.period,
          (SELECT COUNT(*) FROM "Recognition" r JOIN "Employee" e ON e.id = r."toId" WHERE to_char(r."createdAt", 'YYYY-MM') = months.period AND r."createdAt" >= ${from} AND r."createdAt" <= ${to} ${departmentId ? Prisma.sql`AND e."departmentId" = ${departmentId}` : Prisma.empty}) AS recognitions,
          (SELECT COUNT(*) FROM "Certificate" c JOIN "Employee" e ON e.id = c."employeeId" WHERE to_char(c."issuedAt", 'YYYY-MM') = months.period AND c."issuedAt" >= ${from} AND c."issuedAt" <= ${to} ${departmentId ? Prisma.sql`AND e."departmentId" = ${departmentId}` : Prisma.empty}) AS certificates,
          (SELECT COUNT(*) FROM "SurveyResponse" sr JOIN "Employee" e ON e.id = sr."employeeId" WHERE to_char(sr."createdAt", 'YYYY-MM') = months.period AND sr."createdAt" >= ${from} AND sr."createdAt" <= ${to} ${departmentId ? Prisma.sql`AND e."departmentId" = ${departmentId}` : Prisma.empty}) AS surveyResponses
        FROM (
          SELECT to_char(r."createdAt", 'YYYY-MM') AS period FROM "Recognition" r JOIN "Employee" e ON e.id = r."toId" WHERE r."createdAt" >= ${from} AND r."createdAt" <= ${to} ${departmentId ? Prisma.sql`AND e."departmentId" = ${departmentId}` : Prisma.empty}
          UNION SELECT to_char(c."issuedAt", 'YYYY-MM') AS period FROM "Certificate" c JOIN "Employee" e ON e.id = c."employeeId" WHERE c."issuedAt" >= ${from} AND c."issuedAt" <= ${to} ${departmentId ? Prisma.sql`AND e."departmentId" = ${departmentId}` : Prisma.empty}
          UNION SELECT to_char(sr."createdAt", 'YYYY-MM') AS period FROM "SurveyResponse" sr JOIN "Employee" e ON e.id = sr."employeeId" WHERE sr."createdAt" >= ${from} AND sr."createdAt" <= ${to} ${departmentId ? Prisma.sql`AND e."departmentId" = ${departmentId}` : Prisma.empty}
        ) months
        ORDER BY months.period ASC
      `
      : Prisma.sql`
        SELECT months.period,
          (SELECT COUNT(*) FROM Recognition r JOIN Employee e ON e.id = r.toId WHERE strftime('%Y-%m', r.createdAt) = months.period AND r.createdAt >= ${from} AND r.createdAt <= ${to} ${departmentId ? Prisma.sql`AND e.departmentId = ${departmentId}` : Prisma.empty}) AS recognitions,
          (SELECT COUNT(*) FROM Certificate c JOIN Employee e ON e.id = c.employeeId WHERE strftime('%Y-%m', c.issuedAt) = months.period AND c.issuedAt >= ${from} AND c.issuedAt <= ${to} ${departmentId ? Prisma.sql`AND e.departmentId = ${departmentId}` : Prisma.empty}) AS certificates,
          (SELECT COUNT(*) FROM SurveyResponse sr JOIN Employee e ON e.id = sr.employeeId WHERE strftime('%Y-%m', sr.createdAt) = months.period AND sr.createdAt >= ${from} AND sr.createdAt <= ${to} ${departmentId ? Prisma.sql`AND e.departmentId = ${departmentId}` : Prisma.empty}) AS surveyResponses
        FROM (
          SELECT strftime('%Y-%m', r.createdAt) AS period FROM Recognition r JOIN Employee e ON e.id = r.toId WHERE r.createdAt >= ${from} AND r.createdAt <= ${to} ${departmentId ? Prisma.sql`AND e.departmentId = ${departmentId}` : Prisma.empty}
          UNION SELECT strftime('%Y-%m', c.issuedAt) AS period FROM Certificate c JOIN Employee e ON e.id = c.employeeId WHERE c.issuedAt >= ${from} AND c.issuedAt <= ${to} ${departmentId ? Prisma.sql`AND e.departmentId = ${departmentId}` : Prisma.empty}
          UNION SELECT strftime('%Y-%m', sr.createdAt) AS period FROM SurveyResponse sr JOIN Employee e ON e.id = sr.employeeId WHERE sr.createdAt >= ${from} AND sr.createdAt <= ${to} ${departmentId ? Prisma.sql`AND e.departmentId = ${departmentId}` : Prisma.empty}
        ) months
        ORDER BY months.period ASC
      `;

    const [departments, trend, headcount, activeEmployees, satisfaction, training, recognitions, points, surveyResponses, completedReviews, activeGoals] = await Promise.all([
      prisma.$queryRaw<DepartmentRow[]>(deptQuery),
      prisma.$queryRaw<TrendRow[]>(trendQuery),
      prisma.employee.count({ where: departmentId ? { departmentId } : {} }),
      prisma.employee.count({ where: { ...(departmentId ? { departmentId } : {}), status: "Active" } }),
      prisma.employee.aggregate({ where: departmentId ? { departmentId } : {}, _avg: { satisfaction: true } }),
      prisma.enrollment.aggregate({ where: departmentId ? { employee: { departmentId } } : {}, _avg: { progress: true }, _count: { id: true } }),
      prisma.recognition.count({ where: { createdAt: { gte: from, lte: to }, ...(departmentId ? { to: { departmentId } } : {}) } }),
      prisma.employeePoints.aggregate({ where: departmentId ? { employee: { departmentId } } : {}, _sum: { totalPoints: true } }),
      prisma.surveyResponse.count({ where: { createdAt: { gte: from, lte: to }, ...(departmentId ? { employee: { departmentId } } : {}) } }),
      prisma.performanceReview.count({ where: { status: "COMPLETED", ...(departmentId ? { employee: { departmentId } } : {}) } }),
      prisma.goal.count({ where: { status: { in: ["NOT_STARTED", "IN_PROGRESS", "ON_HOLD"] }, ...(departmentId ? { employee: { departmentId } } : {}) } }),
    ]);

    res.json({
      scope: departmentId ? { type: "DEPARTMENT", departmentId, departmentName: authenticatedEmployee.department.name } : { type: "GLOBAL" },
      period: { from: from.toISOString(), to: to.toISOString() },
      summary: {
        headcount,
        activeEmployees,
        averageSatisfaction: satisfaction._avg.satisfaction === null ? null : Math.round(satisfaction._avg.satisfaction),
        averageTrainingProgress: training._avg.progress === null ? null : Math.round(training._avg.progress),
      },
      departments: departments.map((department) => ({
        id: department.id,
        name: department.name,
        employeeCount: asNumber(department.employeeCount),
        activeEmployees: asNumber(department.activeEmployees),
        averageSatisfaction: department.averageSatisfaction === null ? null : Math.round(department.averageSatisfaction),
        averageTrainingProgress: department.averageTrainingProgress === null ? null : Math.round(department.averageTrainingProgress),
        recognitionCount: asNumber(department.recognitionCount),
        surveyResponses: asNumber(department.surveyResponses),
      })),
      trends: trend.map((entry) => ({ period: entry.period, recognitions: asNumber(entry.recognitions), certificates: asNumber(entry.certificates), surveyResponses: asNumber(entry.surveyResponses) })),
      training: { enrollmentCount: training._count.id, averageProgress: training._avg.progress === null ? null : Math.round(training._avg.progress) },
      recognition: { count: recognitions, totalPoints: asNumber(points._sum.totalPoints) },
      survey: { responseCount: surveyResponses, participationRate: headcount ? Math.round((surveyResponses / headcount) * 100) : null },
      performance: { completedReviews, activeGoals },
    });
  } catch (error) {
    next(error);
  }
};
