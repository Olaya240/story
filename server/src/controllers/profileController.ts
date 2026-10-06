import type { RequestHandler } from "express";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { ApiError } from "../middlewares/error.js";
import { prisma } from "../database/prismaClient.js";
import { updatePasswordAndRevokeSessions } from "../services/passwordChangeService.js";

// ── Zod schemas ─────────────────────────────────────────────────────────────

export const updateProfileSchema = z.object({
  name: z.string().min(1, "Name cannot be empty").max(100).optional(),
  phone: z.string().max(30).optional(),
  location: z.string().max(100).optional(),
  biography: z.string().max(1000).optional(),
  avatar: z.string().url("Avatar must be a valid URL").or(z.string().min(1)).optional(),
});

// Protected fields that MUST NOT be updated via profile endpoint
const PROTECTED_FIELDS = [
  "role",
  "department",
  "departmentId",
  "id",
  "email",
  "risk",
  "satisfaction",
  "trainingCompletion",
  "recognitionScore",
  "permissions",
];

// ── Helpers ─────────────────────────────────────────────────────────────────

function requireAuth(req: Express.Request) {
  if (!req.user) throw new ApiError(401, "Authentication required");
  return req.user;
}

// ── GET /profile ─────────────────────────────────────────────────────────────

export const getMyProfile: RequestHandler = async (req, res, next) => {
  try {
    const user = requireAuth(req);
    const employee = await prisma.employee.findUnique({
      where: { id: user.id },
      include: {
        department: true,
        skills: true,
        user: true,
        recognitionsWon: { take: 5, orderBy: { createdAt: "desc" } },
        certificates: { take: 5, orderBy: { issuedAt: "desc" }, include: { course: true } },
        activities: { take: 10, orderBy: { createdAt: "desc" } },
        goals: { take: 5 },
      },
    });

    if (!employee) {
      next(new ApiError(404, "Employee record not found"));
      return;
    }

    res.json({
      profile: {
        ...employee,
        department: employee.department.name,
        role: employee.user?.role || user.role,
        skills: employee.skills.map((s) => s.name),
      },
    });
  } catch (err) {
    next(err);
  }
};

// ── PATCH /profile ───────────────────────────────────────────────────────────

export const updateMyProfile: RequestHandler = async (req, res, next) => {
  try {
    const user = requireAuth(req);
    const payloadKeys = Object.keys(req.body || {});
    const attemptedProtected = payloadKeys.filter((k) => PROTECTED_FIELDS.includes(k));
    if (attemptedProtected.length > 0) {
      next(
        new ApiError(
          400,
          `Fields [${attemptedProtected.join(", ")}] are protected by RBAC and cannot be modified via profile update`,
        ),
      );
      return;
    }

    const parsed = updateProfileSchema.safeParse(req.body);
    if (!parsed.success) {
      next(new ApiError(422, parsed.error.errors[0]?.message || "Validation error"));
      return;
    }

    const updated = await prisma.employee.update({
      where: { id: user.id },
      data: parsed.data,
      include: { department: true, skills: true, user: true },
    });

    res.json({
      message: "Profile updated successfully",
      profile: {
        ...updated,
        department: updated.department.name,
        role: updated.user?.role || user.role,
        skills: updated.skills.map((s) => s.name),
      },
    });
  } catch (err) {
    next(err);
  }
};

// ── GET /profile/:id ─────────────────────────────────────────────────────────

export const getProfileById: RequestHandler = async (req, res, next) => {
  try {
    const user = requireAuth(req);
    const idParam = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const id = typeof idParam === "string" ? idParam : "";

    const targetEmp = await prisma.employee.findUnique({
      where: { id },
      include: { department: true, skills: true, user: true },
    });

    if (!targetEmp) {
      next(new ApiError(404, "Requested profile not found"));
      return;
    }

    const isOwnProfile = user.id === targetEmp.id;
    if (user.role === "ADMINISTRATOR" || user.role === "HR_MANAGER") {
      // Full access
    } else if (user.role === "DEPARTMENT_MANAGER") {
      if (!isOwnProfile && targetEmp.department.name !== user.department) {
        next(new ApiError(403, "You do not have authorization to view profile data outside your department"));
        return;
      }
    } else {
      if (!isOwnProfile) {
        next(new ApiError(403, "Employees are not authorized to access another employee's private profile data"));
        return;
      }
    }

    res.json({
      profile: {
        ...targetEmp,
        department: targetEmp.department.name,
        role: targetEmp.user?.role || "EMPLOYEE",
        skills: targetEmp.skills.map((s) => s.name),
      },
    });
  } catch (err) {
    next(err);
  }
};

// ── GET /profile/kpis  ────────────────────────────────────────────────────────
// Returns role-appropriate KPI metrics from real database aggregates.
// ADMINISTRATOR: platform-wide stats
// HR_MANAGER: all employees + courses + surveys + recognitions counts
// DEPARTMENT_MANAGER: team size, avg satisfaction, avg training, recognitions in dept
// EMPLOYEE: own training completion, certificate count, recognition score, goal progress

export const getProfileKpis: RequestHandler = async (req, res, next) => {
  try {
    const user = requireAuth(req);

    if (user.role === "ADMINISTRATOR") {
      const [employeeCount, courseCount, surveyCount, recognitionCount] = await Promise.all([
        prisma.employee.count(),
        prisma.course.count({ where: { status: "PUBLISHED" } }),
        prisma.survey.count({ where: { status: "ACTIVE" } }),
        prisma.recognition.count(),
      ]);

      res.json({
        role: "ADMINISTRATOR",
        kpis: {
          employeeCount,
          courseCount,
          surveyCount,
          recognitionCount,
        },
      });
      return;
    }

    if (user.role === "HR_MANAGER") {
      const [employeeCount, courseCount, surveyCount, recognitionCount] = await Promise.all([
        prisma.employee.count(),
        prisma.course.count({ where: { status: "PUBLISHED" } }),
        prisma.survey.count({ where: { status: "ACTIVE" } }),
        prisma.recognition.count(),
      ]);

      res.json({
        role: "HR_MANAGER",
        kpis: {
          employeeCount,
          courseCount,
          surveyCount,
          recognitionCount,
        },
      });
      return;
    }

    if (user.role === "DEPARTMENT_MANAGER") {
      const [teamMembers, aggregates, recognitionCount] = await Promise.all([
        prisma.employee.findMany({
          where: { department: { name: user.department } },
          select: { satisfaction: true, trainingCompletion: true },
        }),
        prisma.employee.aggregate({
          where: { department: { name: user.department } },
          _avg: { satisfaction: true, trainingCompletion: true },
        }),
        prisma.recognition.count({
          where: {
            OR: [
              { from: { department: { name: user.department } } },
              { to: { department: { name: user.department } } },
            ],
          },
        }),
      ]);

      res.json({
        role: "DEPARTMENT_MANAGER",
        kpis: {
          teamSize: teamMembers.length,
          avgSatisfaction: Math.round(aggregates._avg.satisfaction ?? 0),
          avgTrainingCompletion: Math.round(aggregates._avg.trainingCompletion ?? 0),
          recognitionCount,
        },
      });
      return;
    }

    // EMPLOYEE
    const [employee, certificateCount, goals] = await Promise.all([
      prisma.employee.findUnique({
        where: { id: user.id },
        select: { trainingCompletion: true, recognitionScore: true },
      }),
      prisma.certificate.count({ where: { employeeId: user.id } }),
      prisma.goal.findMany({
        where: { employeeId: user.id },
        select: { progress: true },
      }),
    ]);

    const avgGoalProgress =
      goals.length > 0
        ? Math.round(goals.reduce((sum, g) => sum + g.progress, 0) / goals.length)
        : 0;

    res.json({
      role: "EMPLOYEE",
      kpis: {
        trainingCompletion: employee?.trainingCompletion ?? 0,
        certificateCount,
        recognitionScore: employee?.recognitionScore ?? 0,
        goalProgress: avgGoalProgress,
        goalCount: goals.length,
      },
    });
  } catch (err) {
    next(err);
  }
};

// ── GET /profile/hr-overview ─────────────────────────────────────────────────
// Real HR aggregates: total employees, avg satisfaction, avg training, at-risk count.

export const getHrOverview: RequestHandler = async (req, res, next) => {
  try {
    const user = requireAuth(req);
    if (user.role !== "HR_MANAGER" && user.role !== "ADMINISTRATOR") {
      next(new ApiError(403, "HR overview is restricted to HR Managers and Administrators"));
      return;
    }

    const [totalEmployees, aggregates, atRiskCount] = await Promise.all([
      prisma.employee.count(),
      prisma.employee.aggregate({
        _avg: { satisfaction: true, trainingCompletion: true },
      }),
      prisma.employee.count({ where: { risk: { not: "Low" } } }),
    ]);

    res.json({
      totalEmployees,
      avgSatisfaction: Math.round(aggregates._avg.satisfaction ?? 0),
      avgTrainingCompletion: Math.round(aggregates._avg.trainingCompletion ?? 0),
      atRiskCount,
    });
  } catch (err) {
    next(err);
  }
};

// ── GET /profile/activity ────────────────────────────────────────────────────
// Recent activity records for the authenticated employee.

export const getMyActivity: RequestHandler = async (req, res, next) => {
  try {
    const user = requireAuth(req);
    const limitParam = req.query.limit;
    const limit = typeof limitParam === "string" ? Math.min(50, Math.max(1, parseInt(limitParam, 10) || 10)) : 10;

    const activities = await prisma.activity.findMany({
      where: { employeeId: user.id },
      orderBy: { createdAt: "desc" },
      take: limit,
    });

    res.json({
      data: activities.map((a) => ({
        id: a.id,
        action: a.action,
        module: a.module,
        createdAt: a.createdAt.toISOString(),
      })),
    });
  } catch (err) {
    next(err);
  }
};

// ── GET /profile/team ────────────────────────────────────────────────────────
// Department manager: list own team members from the database.

export const getMyTeam: RequestHandler = async (req, res, next) => {
  try {
    const user = requireAuth(req);
    if (user.role !== "DEPARTMENT_MANAGER" && user.role !== "ADMINISTRATOR" && user.role !== "HR_MANAGER") {
      next(new ApiError(403, "Team view is restricted to managers"));
      return;
    }

    const department =
      (user.role === "ADMINISTRATOR" || user.role === "HR_MANAGER") && typeof req.query.department === "string"
        ? req.query.department
        : user.department;

    const members = await prisma.employee.findMany({
      where: { department: { name: department } },
      include: { department: true },
      orderBy: { name: "asc" },
    });

    const aggregates = await prisma.employee.aggregate({
      where: { department: { name: department } },
      _avg: { satisfaction: true, trainingCompletion: true },
    });

    res.json({
      department,
      memberCount: members.length,
      avgSatisfaction: Math.round(aggregates._avg.satisfaction ?? 0),
      avgTrainingCompletion: Math.round(aggregates._avg.trainingCompletion ?? 0),
      members: members.map((m) => ({
        id: m.id,
        name: m.name,
        title: m.title,
        avatar: m.avatar,
        satisfaction: m.satisfaction,
        trainingCompletion: m.trainingCompletion,
        department: m.department.name,
      })),
    });
  } catch (err) {
    next(err);
  }
};

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z.string().min(8, "New password must be at least 8 characters")
});

export const changePassword: RequestHandler = async (req, res, next) => {
  try {
    const user = requireAuth(req);
    const { currentPassword, newPassword } = changePasswordSchema.parse(req.body);

    const dbUser = await prisma.user.findFirst({
      where: { employeeId: user.id }
    });

    if (!dbUser) {
      next(new ApiError(404, "User account not found"));
      return;
    }

    const isMatch = await bcrypt.compare(currentPassword, dbUser.passwordHash);
    if (!isMatch) {
      next(new ApiError(400, "Current password is incorrect."));
      return;
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await prisma.$transaction((tx) => updatePasswordAndRevokeSessions(tx, dbUser, passwordHash));

    res.json({ message: "Password updated successfully." });
  } catch (err) {
    next(err);
  }
};
