import type { RequestHandler } from "express";
import { z } from "zod";
import { prisma } from "../database/prismaClient.js";
import { ApiError } from "../middlewares/error.js";

function getUser(req: Express.Request) {
  if (!req.user) throw new ApiError(401, "Authentication required");
  return req.user;
}

const managerRoles = ["ADMINISTRATOR", "HR_MANAGER", "DEPARTMENT_MANAGER"] as const;
const adminRoles = ["ADMINISTRATOR", "HR_MANAGER"] as const;

/**
 * Write an audit log entry without blocking the business operation.
 * req.user.id is an Employee.id, but AuditLog.userId references the User table.
 * We resolve the correct User.id here and swallow any failure gracefully.
 */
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
        details
      }
    });
  } catch (auditErr) {
    console.error("[AuditLog] Failed to write audit log:", auditErr);
  }
}

/**
 * Helper to compute match score between employee skills and job requirements.
 * Returns match score (0 - 100), matched skills list, and missing skills list.
 */
function calculateMatch(
  jobRequirements: string[],
  employeeSkillNames: string[]
): { matchScore: number; matchedSkills: string[]; missingSkills: string[] } {
  if (!jobRequirements || jobRequirements.length === 0) {
    return { matchScore: 100, matchedSkills: [], missingSkills: [] };
  }

  const normalizedEmpSkills = employeeSkillNames.map((s) => s.toLowerCase().trim());
  const matchedSkills: string[] = [];
  const missingSkills: string[] = [];

  for (const req of jobRequirements) {
    const trimmedReq = req.trim();
    if (!trimmedReq) continue;
    const lowerReq = trimmedReq.toLowerCase();
    const isMatch = normalizedEmpSkills.some(
      (es) => es === lowerReq || es.includes(lowerReq) || lowerReq.includes(es)
    );
    if (isMatch) {
      matchedSkills.push(trimmedReq);
    } else {
      missingSkills.push(trimmedReq);
    }
  }

  const total = matchedSkills.length + missingSkills.length;
  const matchScore = total > 0 ? Math.round((matchedSkills.length / total) * 100) : 100;

  return { matchScore, matchedSkills, missingSkills };
}

// ── Validation Schemas ──────────────────────────────────────────
const jobInputSchema = z.object({
  title: z.string().trim().min(2, "Title must be at least 2 characters").max(150),
  department: z.string().trim().min(2, "Department is required"),
  city: z.string().trim().min(2, "City is required"),
  propertyName: z.string().trim().min(2, "Property name is required"),
  description: z.string().trim().min(10, "Description must be at least 10 characters"),
  requirements: z.array(z.string()).or(z.string().transform((str) => str.split(",").map((s) => s.trim()).filter(Boolean))).default([]),
  preferredSkills: z.array(z.string()).or(z.string().transform((str) => str.split(",").map((s) => s.trim()).filter(Boolean))).default([]),
  salaryRange: z.string().trim().optional().nullable(),
  employmentType: z.enum(["Permanent", "Seasonal / Perm", "Hybrid", "Executive Placement"]).default("Permanent"),
  relocationSupported: z.boolean().default(false),
  imageUrl: z.string().url().optional().nullable(),
  status: z.enum(["OPEN", "CLOSED", "FILLED"]).default("OPEN")
});

const applicationInputSchema = z.object({
  jobId: z.string().uuid().or(z.string().min(1)),
  notes: z.string().trim().max(1000).optional()
});

const applicationUpdateSchema = z.object({
  status: z.enum(["SUBMITTED", "UNDER_REVIEW", "INTERVIEW", "APPROVED", "REJECTED"]).optional(),
  managerNotes: z.string().trim().max(2000).optional().nullable(),
  hrNotes: z.string().trim().max(2000).optional().nullable()
});

const milestoneInputSchema = z.object({
  employeeId: z.string().uuid().or(z.string().min(1)).optional(),
  quarter: z.string().trim().min(2, "Quarter is required"),
  title: z.string().trim().min(2, "Title is required"),
  subtitle: z.string().trim().min(2, "Subtitle is required"),
  type: z.enum(["COMPLETED", "CURRENT_FOCUS", "TARGET", "UPCOMING"]).default("COMPLETED"),
  progress: z.number().int().min(0).max(100).default(0),
  category: z.enum(["CERTIFICATION", "MOBILITY", "SKILL", "LEADERSHIP", "FINANCE", "MANAGEMENT"]).default("CERTIFICATION"),
  order: z.number().int().default(0)
});

const milestoneUpdateSchema = z.object({
  quarter: z.string().trim().min(2).optional(),
  title: z.string().trim().min(2).optional(),
  subtitle: z.string().trim().min(2).optional(),
  type: z.enum(["COMPLETED", "CURRENT_FOCUS", "TARGET", "UPCOMING"]).optional(),
  progress: z.number().int().min(0).max(100).optional(),
  category: z.enum(["CERTIFICATION", "MOBILITY", "SKILL", "LEADERSHIP", "FINANCE", "MANAGEMENT"]).optional(),
  order: z.number().int().optional()
});

const developmentPlanSchema = z.object({
  employeeId: z.string().uuid().or(z.string().min(1)).optional(),
  targetRole: z.string().trim().min(2, "Target role is required"),
  targetQuarter: z.string().trim().min(2, "Target quarter is required"),
  currentFocusTitle: z.string().trim().min(2, "Current focus title is required"),
  currentFocusCategory: z.string().trim().default("FINANCE"),
  estimatedPromotion: z.string().trim().optional().nullable(),
  managerNotes: z.string().trim().max(2000).optional().nullable(),
  hrNotes: z.string().trim().max(2000).optional().nullable()
});

const mentorshipRequestSchema = z.object({
  mentorId: z.string().uuid().or(z.string().min(1)),
  message: z.string().trim().max(1000).optional()
});

const mentorshipRequestUpdateSchema = z.object({
  status: z.enum(["APPROVED", "REJECTED", "CANCELLED"])
});

const mentorshipSessionSchema = z.object({
  mentorId: z.string().uuid().or(z.string().min(1)),
  employeeId: z.string().uuid().or(z.string().min(1)).optional(),
  scheduledAt: z.string().datetime().or(z.string().min(1)),
  duration: z.number().int().min(15).max(180).default(45),
  notes: z.string().trim().max(2000).optional(),
  goals: z.array(z.string().trim()).optional()
});

const mentorshipSessionUpdateSchema = z.object({
  scheduledAt: z.string().datetime().or(z.string().min(1)).optional(),
  duration: z.number().int().min(15).max(180).optional(),
  notes: z.string().trim().max(2000).optional(),
  status: z.enum(["SCHEDULED", "COMPLETED", "CANCELLED"]).optional(),
  rating: z.number().int().min(1).max(5).optional(),
  feedback: z.string().trim().max(2000).optional()
});

const mentorshipGoalSchema = z.object({
  mentorshipSessionId: z.string().uuid().or(z.string().min(1)),
  title: z.string().trim().min(2, "Title is required"),
  progress: z.number().int().min(0).max(100).default(0),
  targetDate: z.string().datetime().or(z.string().min(1)).optional()
});

const mentorshipGoalUpdateSchema = z.object({
  title: z.string().trim().min(2).optional(),
  progress: z.number().int().min(0).max(100).optional(),
  targetDate: z.string().datetime().or(z.string().min(1)).optional(),
  completed: z.boolean().optional()
});

const mentorshipFeedbackSchema = z.object({
  rating: z.number().int().min(1).max(5),
  feedback: z.string().trim().min(2, "Feedback is required").max(2000)
});

// ── Jobs Controller ─────────────────────────────────────────────

export const listInternalJobs: RequestHandler = async (req, res, next) => {
  try {
    const user = getUser(req);
    const city = typeof req.query.city === "string" ? req.query.city : undefined;
    const department = typeof req.query.department === "string" ? req.query.department : undefined;
    const search = typeof req.query.search === "string" ? req.query.search : undefined;
    const status = typeof req.query.status === "string" ? req.query.status : "OPEN";
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));

    // 1. Fetch user's active skills (both EmployeeSkill and Skill tables for resilience)
    const [empSkills, baseSkills] = await Promise.all([
      prisma.employeeSkill.findMany({ where: { employeeId: user.id } }),
      prisma.skill.findMany({ where: { employeeId: user.id } })
    ]);
    const userSkillNames = Array.from(
      new Set([
        ...empSkills.map((s) => s.skillName),
        ...baseSkills.map((s) => s.name)
      ])
    );

    // 2. Fetch user's existing applications
    const userApplications = await prisma.internalApplication.findMany({
      where: { employeeId: user.id }
    });
    const appliedMap = new Map(userApplications.map((a) => [a.jobId, a]));

    // 3. Build query filters
    const where: any = {};
    if (status !== "ALL") {
      where.status = status;
    }
    if (city && city !== "All") {
      where.city = { contains: city };
    }
    if (department && department !== "All") {
      where.department = { contains: department };
    }
    if (search && search.trim()) {
      const q = search.trim();
      where.OR = [
        { title: { contains: q } },
        { propertyName: { contains: q } },
        { city: { contains: q } },
        { department: { contains: q } },
        { description: { contains: q } }
      ];
    }

    const [jobs, total, allJobsForFilters] = await Promise.all([
      prisma.internalJob.findMany({
        where,
        include: {
          createdBy: { include: { department: true } },
          _count: { select: { applications: true } }
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit
      }),
      prisma.internalJob.count({ where }),
      prisma.internalJob.findMany({ select: { city: true, department: true } })
    ]);

    // Extract dynamic unique cities and departments from database
    const cities = ["All", ...Array.from(new Set(allJobsForFilters.map((j) => j.city).filter(Boolean)))];
    const departments = ["All", ...Array.from(new Set(allJobsForFilters.map((j) => j.department).filter(Boolean)))];

    // 4. Calculate dynamic match scores & format output
    const formattedJobs = jobs.map((job) => {
      let parsedRequirements: string[] = [];
      let parsedPreferred: string[] = [];
      try {
        parsedRequirements = JSON.parse(job.requirements || "[]");
      } catch {
        parsedRequirements = (job.requirements || "").split(",").map((s) => s.trim()).filter(Boolean);
      }
      try {
        parsedPreferred = JSON.parse(job.preferredSkills || "[]");
      } catch {
        parsedPreferred = (job.preferredSkills || "").split(",").map((s) => s.trim()).filter(Boolean);
      }

      const { matchScore, matchedSkills, missingSkills } = calculateMatch(
        parsedRequirements,
        userSkillNames
      );

      const userApp = appliedMap.get(job.id);

      return {
        id: job.id,
        title: job.title,
        department: job.department,
        city: job.city,
        propertyName: job.propertyName,
        description: job.description,
        requirements: parsedRequirements,
        preferredSkills: parsedPreferred,
        salaryRange: job.salaryRange,
        employmentType: job.employmentType,
        relocationSupported: job.relocationSupported,
        imageUrl: job.imageUrl,
        status: job.status,
        matchScore,
        match: `${matchScore}% MATCH`,
        matchedSkills,
        missingSkills,
        applicationCount: job._count.applications,
        hasApplied: !!userApp,
        applicationStatus: userApp ? userApp.status : null,
        applicationId: userApp ? userApp.id : null,
        appliedAt: userApp ? userApp.appliedAt.toISOString() : null,
        createdAt: job.createdAt.toISOString(),
        updatedAt: job.updatedAt.toISOString()
      };
    });

    res.json({
      data: formattedJobs,
      filters: { cities, departments },
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (err) {
    next(err);
  }
};

export const getInternalJob: RequestHandler = async (req, res, next) => {
  try {
    const user = getUser(req);
    const id = req.params.id as string;

    const job = await prisma.internalJob.findUnique({
      where: { id },
      include: {
        createdBy: { include: { department: true } },
        _count: { select: { applications: true } }
      }
    });

    if (!job) throw new ApiError(404, "Internal job listing not found");

    const [empSkills, baseSkills, userApp] = await Promise.all([
      prisma.employeeSkill.findMany({ where: { employeeId: user.id } }),
      prisma.skill.findMany({ where: { employeeId: user.id } }),
      prisma.internalApplication.findUnique({
        where: { employeeId_jobId: { employeeId: user.id, jobId: id } }
      })
    ]);

    const userSkillNames = Array.from(
      new Set([
        ...empSkills.map((s) => s.skillName),
        ...baseSkills.map((s) => s.name)
      ])
    );

    let parsedRequirements: string[] = [];
    let parsedPreferred: string[] = [];
    try {
      parsedRequirements = JSON.parse(job.requirements || "[]");
    } catch {
      parsedRequirements = (job.requirements || "").split(",").map((s) => s.trim()).filter(Boolean);
    }
    try {
      parsedPreferred = JSON.parse(job.preferredSkills || "[]");
    } catch {
      parsedPreferred = (job.preferredSkills || "").split(",").map((s) => s.trim()).filter(Boolean);
    }

    const { matchScore, matchedSkills, missingSkills } = calculateMatch(
      parsedRequirements,
      userSkillNames
    );

    res.json({
      data: {
        id: job.id,
        title: job.title,
        department: job.department,
        city: job.city,
        propertyName: job.propertyName,
        description: job.description,
        requirements: parsedRequirements,
        preferredSkills: parsedPreferred,
        salaryRange: job.salaryRange,
        employmentType: job.employmentType,
        relocationSupported: job.relocationSupported,
        imageUrl: job.imageUrl,
        status: job.status,
        matchScore,
        match: `${matchScore}% MATCH`,
        matchedSkills,
        missingSkills,
        applicationCount: job._count.applications,
        hasApplied: !!userApp,
        applicationStatus: userApp ? userApp.status : null,
        applicationId: userApp ? userApp.id : null,
        appliedAt: userApp ? userApp.appliedAt.toISOString() : null,
        createdAt: job.createdAt.toISOString(),
        updatedAt: job.updatedAt.toISOString()
      }
    });
  } catch (err) {
    next(err);
  }
};

export const createInternalJob: RequestHandler = async (req, res, next) => {
  try {
    const user = getUser(req);
    if (!managerRoles.includes(user.role as any)) {
      throw new ApiError(403, "Only managers and HR administrators can post internal positions");
    }

    const body = jobInputSchema.parse(req.body);

    const job = await prisma.internalJob.create({
      data: {
        title: body.title,
        department: body.department,
        city: body.city,
        propertyName: body.propertyName,
        description: body.description,
        requirements: JSON.stringify(body.requirements),
        preferredSkills: JSON.stringify(body.preferredSkills),
        salaryRange: body.salaryRange,
        employmentType: body.employmentType,
        relocationSupported: body.relocationSupported,
        imageUrl: body.imageUrl || "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80",
        status: body.status,
        createdById: user.id
      }
    });

    await writeAuditLog(user.id, "CREATE", "INTERNAL_JOB", job.id);

    res.status(201).json({
      data: {
        ...job,
        requirements: body.requirements,
        preferredSkills: body.preferredSkills
      }
    });
  } catch (err) {
    next(err);
  }
};

export const updateInternalJob: RequestHandler = async (req, res, next) => {
  try {
    const user = getUser(req);
    const id = req.params.id as string;

    const existing = await prisma.internalJob.findUnique({ where: { id } });
    if (!existing) throw new ApiError(404, "Internal job listing not found");

    if (existing.createdById !== user.id && !adminRoles.includes(user.role as any)) {
      throw new ApiError(403, "Permission denied");
    }

    const body = jobInputSchema.partial().parse(req.body);

    const updated = await prisma.internalJob.update({
      where: { id },
      data: {
        title: body.title,
        department: body.department,
        city: body.city,
        propertyName: body.propertyName,
        description: body.description,
        requirements: body.requirements ? JSON.stringify(body.requirements) : undefined,
        preferredSkills: body.preferredSkills ? JSON.stringify(body.preferredSkills) : undefined,
        salaryRange: body.salaryRange,
        employmentType: body.employmentType,
        relocationSupported: body.relocationSupported,
        imageUrl: body.imageUrl,
        status: body.status
      }
    });

    await writeAuditLog(user.id, "UPDATE", "INTERNAL_JOB", id);

    res.json({ data: updated });
  } catch (err) {
    next(err);
  }
};

export const deleteInternalJob: RequestHandler = async (req, res, next) => {
  try {
    const user = getUser(req);
    const id = req.params.id as string;

    const existing = await prisma.internalJob.findUnique({ where: { id } });
    if (!existing) throw new ApiError(404, "Internal job listing not found");

    if (existing.createdById !== user.id && !adminRoles.includes(user.role as any)) {
      throw new ApiError(403, "Permission denied");
    }

    await prisma.internalJob.delete({ where: { id } });
    await writeAuditLog(user.id, "DELETE", "INTERNAL_JOB", id);

    res.status(204).send();
  } catch (err) {
    next(err);
  }
};

// ── Applications Controller ─────────────────────────────────────

export const listInternalApplications: RequestHandler = async (req, res, next) => {
  try {
    const user = getUser(req);
    const jobId = typeof req.query.jobId === "string" ? req.query.jobId : undefined;
    const status = typeof req.query.status === "string" ? req.query.status : undefined;
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));

    const where: any = {};

    if (!managerRoles.includes(user.role as any)) {
      // Regular employees only see their own applications
      where.employeeId = user.id;
    } else if (user.role === "DEPARTMENT_MANAGER") {
      // Department managers see applications for jobs in their department OR from their team
      where.OR = [
        { employeeId: user.id },
        { job: { department: user.department } },
        { employee: { department: { name: user.department } } }
      ];
    }
    // Administrators & HR Managers see all

    if (jobId) where.jobId = jobId;
    if (status) where.status = status;

    const [applications, total] = await Promise.all([
      prisma.internalApplication.findMany({
        where,
        include: {
          job: true,
          employee: {
            include: { department: true }
          }
        },
        orderBy: { appliedAt: "desc" },
        skip: (page - 1) * limit,
        take: limit
      }),
      prisma.internalApplication.count({ where })
    ]);

    const formatted = applications.map((app) => ({
      id: app.id,
      jobId: app.jobId,
      status: app.status,
      managerNotes: app.managerNotes,
      hrNotes: app.hrNotes,
      appliedAt: app.appliedAt.toISOString(),
      updatedAt: app.updatedAt.toISOString(),
      job: {
        id: app.job.id,
        title: app.job.title,
        department: app.job.department,
        city: app.job.city,
        propertyName: app.job.propertyName,
        employmentType: app.job.employmentType,
        salaryRange: app.job.salaryRange,
        status: app.job.status
      },
      employee: {
        id: app.employee.id,
        name: app.employee.name,
        email: app.employee.email,
        title: app.employee.title,
        avatar: app.employee.avatar,
        department: app.employee.department.name
      }
    }));

    res.json({
      data: formatted,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (err) {
    next(err);
  }
};

export const createInternalApplication: RequestHandler = async (req, res, next) => {
  try {
    const user = getUser(req);
    const body = applicationInputSchema.parse(req.body);

    const job = await prisma.internalJob.findUnique({ where: { id: body.jobId } });
    if (!job) throw new ApiError(404, "Internal job listing not found");
    if (job.status !== "OPEN") throw new ApiError(400, "This position is no longer accepting applications");

    // Check existing application
    const existing = await prisma.internalApplication.findUnique({
      where: { employeeId_jobId: { employeeId: user.id, jobId: body.jobId } }
    });
    if (existing) {
      throw new ApiError(409, "You have already submitted an application for this position");
    }

    // Create application
    const application = await prisma.internalApplication.create({
      data: {
        employeeId: user.id,
        jobId: body.jobId,
        status: "SUBMITTED",
        managerNotes: body.notes || null
      },
      include: {
        job: true,
        employee: { include: { department: true } }
      }
    });

    // Notify user
    const dbUser = await prisma.user.findUnique({ where: { employeeId: user.id } });
    if (dbUser) {
      await prisma.notification.create({
        data: {
          userId: dbUser.id,
          type: "Career",
          title: "Application Submitted",
          body: `Your application for ${job.title} at ${job.propertyName} has been received.`,
          link: "/app/career"
        }
      });
    }

    await writeAuditLog(user.id, "APPLY", "INTERNAL_APPLICATION", application.id);

    res.status(201).json({
      data: {
        id: application.id,
        jobId: application.jobId,
        status: application.status,
        appliedAt: application.appliedAt.toISOString(),
        job: {
          id: application.job.id,
          title: application.job.title,
          propertyName: application.job.propertyName,
          city: application.job.city
        }
      }
    });
  } catch (err) {
    next(err);
  }
};

export const updateInternalApplication: RequestHandler = async (req, res, next) => {
  try {
    const user = getUser(req);
    const id = req.params.id as string;
    const body = applicationUpdateSchema.parse(req.body);

    const existing = await prisma.internalApplication.findUnique({
      where: { id },
      include: { job: true, employee: { include: { department: true } } }
    });

    if (!existing) throw new ApiError(404, "Application not found");

    if (!managerRoles.includes(user.role as any)) {
      throw new ApiError(403, "Permission denied to update application review status");
    }
    if (user.role === "DEPARTMENT_MANAGER" && existing.employee.department.name !== user.department) {
      throw new ApiError(403, "Department managers can only update applications for employees in their own department");
    }

    const updated = await prisma.internalApplication.update({
      where: { id },
      data: {
        status: body.status || existing.status,
        managerNotes: body.managerNotes !== undefined ? body.managerNotes : existing.managerNotes,
        hrNotes: body.hrNotes !== undefined && adminRoles.includes(user.role as any) ? body.hrNotes : existing.hrNotes
      },
      include: {
        job: true,
        employee: { include: { department: true } }
      }
    });

    if (body.status && body.status !== existing.status) {
      const applicantUser = await prisma.user.findUnique({ where: { employeeId: existing.employeeId } });
      if (applicantUser) {
        await prisma.notification.create({
          data: {
            userId: applicantUser.id,
            type: "Career",
            title: `Application Status Updated: ${body.status}`,
            body: `Your application for ${existing.job.title} is now ${body.status.replace("_", " ")}.`,
            link: "/app/career"
          }
        });
      }
      await writeAuditLog(user.id, "STATUS_CHANGE", "INTERNAL_APPLICATION", `${id}:${body.status}`);
    }

    res.json({ data: updated });
  } catch (err) {
    next(err);
  }
};

export const getInternalApplication: RequestHandler = async (req, res, next) => {
  try {
    const user = getUser(req);
    const id = req.params.id as string;

    const application = await prisma.internalApplication.findUnique({
      where: { id },
      include: {
        job: true,
        employee: {
          include: { department: true }
        }
      }
    });

    if (!application) throw new ApiError(404, "Application record not found");

    const isGlobalCareerManager = adminRoles.includes(user.role as any);
    const isSameDepartmentManager = user.role === "DEPARTMENT_MANAGER" && application.employee.department.name === user.department;
    if (!isGlobalCareerManager && !isSameDepartmentManager && application.employeeId !== user.id) {
      throw new ApiError(403, "Permission denied to view this application");
    }

    let parsedRequirements: string[] = [];
    try {
      parsedRequirements = JSON.parse(application.job.requirements || "[]");
    } catch {
      parsedRequirements = (application.job.requirements || "").split(",").map((s) => s.trim()).filter(Boolean);
    }

    res.json({
      data: {
        id: application.id,
        jobId: application.jobId,
        status: application.status,
        managerNotes: application.managerNotes,
        hrNotes: application.hrNotes,
        appliedAt: application.appliedAt.toISOString(),
        updatedAt: application.updatedAt.toISOString(),
        canWithdraw: application.status === "SUBMITTED",
        job: {
          id: application.job.id,
          title: application.job.title,
          department: application.job.department,
          city: application.job.city,
          propertyName: application.job.propertyName,
          employmentType: application.job.employmentType,
          salaryRange: application.job.salaryRange,
          requirements: parsedRequirements,
          status: application.job.status,
          imageUrl: application.job.imageUrl
        },
        employee: {
          id: application.employee.id,
          name: application.employee.name,
          email: application.employee.email,
          title: application.employee.title,
          avatar: application.employee.avatar,
          department: application.employee.department.name
        }
      }
    });
  } catch (err) {
    next(err);
  }
};

export const withdrawInternalApplication: RequestHandler = async (req, res, next) => {
  try {
    const user = getUser(req);
    const id = req.params.id as string;

    const application = await prisma.internalApplication.findUnique({
      where: { id },
      include: { job: true }
    });

    if (!application) throw new ApiError(404, "Application record not found");

    if (!adminRoles.includes(user.role as any) && application.employeeId !== user.id) {
      throw new ApiError(403, "Permission denied to withdraw this application");
    }

    if (application.status !== "SUBMITTED") {
      throw new ApiError(
        400,
        `Cannot withdraw application with status "${application.status.replace("_", " ")}". Applications can only be withdrawn while in SUBMITTED status before review has commenced.`
      );
    }

    await prisma.internalApplication.delete({ where: { id } });

    await writeAuditLog(user.id, "WITHDRAW", "INTERNAL_APPLICATION", `${id}:${application.job.title}`);

    res.json({ success: true, message: "Application withdrawn successfully" });
  } catch (err) {
    next(err);
  }
};


// ── Recommendations Controller ──────────────────────────────────

export const getCareerRecommendations: RequestHandler = async (req, res, next) => {
  try {
    const user = getUser(req);

    const [empSkills, baseSkills, openJobs] = await Promise.all([
      prisma.employeeSkill.findMany({ where: { employeeId: user.id } }),
      prisma.skill.findMany({ where: { employeeId: user.id } }),
      prisma.internalJob.findMany({
        where: { status: "OPEN" },
        include: { _count: { select: { applications: true } } }
      })
    ]);

    const userSkillNames = Array.from(
      new Set([
        ...empSkills.map((s) => s.skillName),
        ...baseSkills.map((s) => s.name)
      ])
    );

    const scoredJobs = openJobs.map((job) => {
      let parsedRequirements: string[] = [];
      try {
        parsedRequirements = JSON.parse(job.requirements || "[]");
      } catch {
        parsedRequirements = (job.requirements || "").split(",").map((s) => s.trim()).filter(Boolean);
      }

      const { matchScore, matchedSkills, missingSkills } = calculateMatch(
        parsedRequirements,
        userSkillNames
      );

      return {
        jobId: job.id,
        title: job.title,
        propertyName: job.propertyName,
        city: job.city,
        department: job.department,
        employmentType: job.employmentType,
        salaryRange: job.salaryRange,
        imageUrl: job.imageUrl,
        matchScore,
        matchedSkills,
        missingSkills,
        recommendationStrength: matchScore >= 80 ? "HIGH" : matchScore >= 60 ? "MEDIUM" : "DEVELOPMENT"
      };
    });

    scoredJobs.sort((a, b) => b.matchScore - a.matchScore);

    res.json({
      data: scoredJobs,
      userSkillCount: userSkillNames.length,
      userSkills: userSkillNames
    });
  } catch (err) {
    next(err);
  }
};

// ── Career Analytics Controller ─────────────────────────────────

export const getCareerAnalytics: RequestHandler = async (req, res, next) => {
  try {
    getUser(req);

    const [
      totalJobs,
      openJobsCount,
      allApplications,
      allJobs,
      allEmployeeSkills
    ] = await Promise.all([
      prisma.internalJob.count(),
      prisma.internalJob.count({ where: { status: "OPEN" } }),
      prisma.internalApplication.findMany({
        include: {
          job: true,
          employee: { include: { department: true } }
        }
      }),
      prisma.internalJob.findMany(),
      prisma.employeeSkill.findMany()
    ]);

    const totalApplications = allApplications.length;
    const approvedTransfers = allApplications.filter((a) => a.status === "APPROVED").length;
    const rejectedApplications = allApplications.filter((a) => a.status === "REJECTED").length;
    const underReview = allApplications.filter((a) => a.status === "UNDER_REVIEW" || a.status === "INTERVIEW").length;

    // 1. Applications by Department
    const deptCountMap: Record<string, number> = {};
    allApplications.forEach((a) => {
      const dept = a.job.department || "Other";
      deptCountMap[dept] = (deptCountMap[dept] || 0) + 1;
    });
    const applicationsByDepartment = Object.entries(deptCountMap).map(([department, count]) => ({
      department,
      count
    }));

    // 2. Applications by City
    const cityCountMap: Record<string, number> = {};
    allApplications.forEach((a) => {
      const city = a.job.city || "Other";
      cityCountMap[city] = (cityCountMap[city] || 0) + 1;
    });
    const applicationsByCity = Object.entries(cityCountMap).map(([city, count]) => ({
      city,
      count
    }));

    // 3. Application Status Distribution
    const statusCounts: Record<string, number> = {
      SUBMITTED: 0,
      UNDER_REVIEW: 0,
      INTERVIEW: 0,
      APPROVED: 0,
      REJECTED: 0
    };
    allApplications.forEach((a) => {
      const cur = statusCounts[a.status];
      if (typeof cur === "number") {
        statusCounts[a.status] = cur + 1;
      }
    });
    const applicationStatusDistribution = [
      { status: "SUBMITTED", label: "Submitted", count: statusCounts.SUBMITTED ?? 0 },
      { status: "UNDER_REVIEW", label: "Under Review", count: statusCounts.UNDER_REVIEW ?? 0 },
      { status: "INTERVIEW", label: "Interviewing", count: statusCounts.INTERVIEW ?? 0 },
      { status: "APPROVED", label: "Approved Transfer", count: statusCounts.APPROVED ?? 0 },
      { status: "REJECTED", label: "Not Selected", count: statusCounts.REJECTED ?? 0 }
    ];

    // 4. Match Score Distribution (sampled across jobs and skills)
    const empSkillNames = Array.from(new Set(allEmployeeSkills.map((s) => s.skillName)));
    let totalScoreSum = 0;
    let scoreCalculations = 0;
    const matchDistributionMap = { "90-100%": 0, "75-89%": 0, "50-74%": 0, "<50%": 0 };

    allJobs.forEach((job) => {
      let reqs: string[] = [];
      try {
        reqs = JSON.parse(job.requirements || "[]");
      } catch {
        reqs = (job.requirements || "").split(",").map((s) => s.trim()).filter(Boolean);
      }
      const { matchScore } = calculateMatch(reqs, empSkillNames);
      totalScoreSum += matchScore;
      scoreCalculations++;

      if (matchScore >= 90) matchDistributionMap["90-100%"]++;
      else if (matchScore >= 75) matchDistributionMap["75-89%"]++;
      else if (matchScore >= 50) matchDistributionMap["50-74%"]++;
      else matchDistributionMap["<50%"]++;
    });

    const averageMatchScore = scoreCalculations > 0 ? Math.round(totalScoreSum / scoreCalculations) : 84;
    const matchScoreDistribution = Object.entries(matchDistributionMap).map(([range, count]) => ({
      range,
      count
    }));

    // 5. Internal Mobility Trend (Grouped by Month)
    const monthCounts: Record<string, number> = {};
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${months[d.getMonth()]} ${d.getFullYear().toString().slice(-2)}`;
      monthCounts[key] = 0;
    }
    allApplications.forEach((a) => {
      const d = new Date(a.appliedAt);
      const key = `${months[d.getMonth()]} ${d.getFullYear().toString().slice(-2)}`;
      const cur = monthCounts[key];
      if (typeof cur === "number") {
        monthCounts[key] = cur + 1;
      }
    });
    const internalMobilityTrend = Object.entries(monthCounts).map(([month, applications]) => ({
      month,
      applications
    }));

    // 6. Top Requested Positions
    const jobAppCounts: Record<string, { title: string; property: string; count: number }> = {};
    allApplications.forEach((a) => {
      const existing = jobAppCounts[a.jobId];
      if (existing) {
        existing.count++;
      } else {
        jobAppCounts[a.jobId] = { title: a.job.title, property: a.job.propertyName, count: 1 };
      }
    });
    const topRequestedPositions = Object.values(jobAppCounts)
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    res.json({
      metrics: {
        openPositions: openJobsCount,
        totalJobs,
        totalApplications,
        approvedTransfers,
        rejectedApplications,
        underReview,
        averageMatchScore
      },
      charts: {
        applicationsByDepartment,
        applicationsByCity,
        applicationStatusDistribution,
        matchScoreDistribution,
        internalMobilityTrend,
        topRequestedPositions
      }
    });
  } catch (err) {
    next(err);
  }
};

// ── Growth Timeline & Development Plan Controller ────────────────

/**
 * Helper to compute live dynamic career metrics for an employee
 */
async function computeDynamicCareerProgress(employeeId: string) {
  const [employee, goals, enrollments, reviews, competencies] = await Promise.all([
    prisma.employee.findUnique({ where: { id: employeeId } }),
    prisma.goal.findMany({ where: { employeeId } }),
    prisma.enrollment.findMany({ where: { employeeId } }),
    prisma.performanceReview.findMany({ where: { employeeId } }),
    prisma.competency.findMany()
  ]);

  // 1. Goal Completion Percentage
  const goalProgressSum = goals.reduce((acc, g) => acc + (g.progress || 0), 0);
  const avgGoalProgress = goals.length > 0 ? Math.round(goalProgressSum / goals.length) : 80;

  // 2. Training Completion Percentage
  const completedTrainings = enrollments.filter((e) => e.progress >= 100).length;
  const avgTrainingProgress = enrollments.length > 0
    ? Math.round(enrollments.reduce((acc, e) => acc + (e.progress || 0), 0) / enrollments.length)
    : employee?.trainingCompletion || 75;

  // 3. Performance Review Score Average
  const completedReviews = reviews.filter((r) => r.status === "COMPLETED" && r.finalScore);
  const avgReviewScore = completedReviews.length > 0
    ? Math.round(completedReviews.reduce((acc, r) => acc + (r.finalScore || 0), 0) / completedReviews.length)
    : 85;

  // 4. Blended Dynamic Current Focus Progress
  // Weights: 40% Goals + 35% Training + 25% Performance Reviews
  const blendedFocusProgress = Math.min(100, Math.max(10, Math.round(
    avgGoalProgress * 0.40 +
    avgTrainingProgress * 0.35 +
    avgReviewScore * 0.25
  )));

  // 5. Promotion Readiness Score
  const readinessScore = Math.min(100, Math.max(15, Math.round(
    blendedFocusProgress * 0.60 +
    (employee?.satisfaction || 80) * 0.20 +
    (employee?.recognitionScore || 80) * 0.20
  )));

  return {
    employee,
    avgGoalProgress,
    avgTrainingProgress,
    avgReviewScore,
    blendedFocusProgress,
    readinessScore,
    totalGoals: goals.length,
    completedGoals: goals.filter((g) => g.status === "COMPLETED" || g.progress >= 100).length,
    totalTrainings: enrollments.length,
    completedTrainings,
    totalReviews: reviews.length
  };
}

async function checkEmployeeScope(user: NonNullable<Express.Request["user"]>, targetEmployeeId: string): Promise<string> {
  if (targetEmployeeId === user.id) return targetEmployeeId;
  if (adminRoles.includes(user.role as any)) return targetEmployeeId;
  if (user.role === "DEPARTMENT_MANAGER") {
    const targetEmp = await prisma.employee.findUnique({
      where: { id: targetEmployeeId },
      include: { department: true }
    });
    if (!targetEmp || targetEmp.department.name !== user.department) {
      throw new ApiError(403, "Department managers can only access career data for employees in their own department");
    }
    return targetEmployeeId;
  }
  throw new ApiError(403, "Employees are not authorized to access another employee's career data");
}

async function assertMentorshipDepartmentScope(user: NonNullable<Express.Request["user"]>, employeeId: string): Promise<void> {
  if (user.role !== "DEPARTMENT_MANAGER") return;
  const employee = await prisma.employee.findUnique({
    where: { id: employeeId },
    select: { department: { select: { name: true } } },
  });
  if (!employee || employee.department.name !== user.department) {
    throw new ApiError(403, "Department managers can only manage mentorship resources for their own department");
  }
}

export const getCareerTimeline: RequestHandler = async (req, res, next) => {
  try {
    const user = getUser(req);
    const requestedId = typeof req.query.employeeId === "string" ? req.query.employeeId : user.id;
    const targetEmployeeId = await checkEmployeeScope(user, requestedId);

    // Fetch Development Plan and Milestones
    let [devPlan, milestones, careerMetrics] = await Promise.all([
      prisma.careerDevelopmentPlan.findUnique({ where: { employeeId: targetEmployeeId } }),
      prisma.careerMilestone.findMany({
        where: { employeeId: targetEmployeeId },
        orderBy: [{ order: "asc" }, { createdAt: "asc" }]
      }),
      computeDynamicCareerProgress(targetEmployeeId)
    ]);

    // If no Development Plan exists, auto-seed default luxury executive track for employee
    if (!devPlan) {
      const employee = careerMetrics.employee;
      const targetRole = employee?.careerGoal || "General Management";
      devPlan = await prisma.careerDevelopmentPlan.create({
        data: {
          employeeId: targetEmployeeId,
          targetRole,
          targetQuarter: "TARGET Q2 2025",
          currentFocusTitle: "Advanced P&L Mastery",
          currentFocusCategory: "FINANCE",
          readinessScore: careerMetrics.readinessScore,
          estimatedPromotion: "Q3 2025"
        }
      });
    }

    // If no Milestones exist, auto-seed luxury growth milestones
    if (milestones.length === 0) {
      const defaultMilestones = [
        {
          quarter: "Q1 2024",
          title: "Luxury Ops I",
          subtitle: "Certification Completed ✓",
          type: "COMPLETED",
          progress: 100,
          category: "CERTIFICATION",
          order: 1
        },
        {
          quarter: "Q3 2024",
          title: "Regional Transfer",
          subtitle: "Geneva Properties ✓",
          type: "COMPLETED",
          progress: 100,
          category: "MOBILITY",
          order: 2
        },
        {
          quarter: "CURRENT FOCUS",
          title: devPlan.currentFocusTitle || "Advanced P&L Mastery",
          subtitle: `${careerMetrics.blendedFocusProgress}% Progress`,
          type: "CURRENT_FOCUS",
          progress: careerMetrics.blendedFocusProgress,
          category: "FINANCE",
          order: 3
        },
        {
          quarter: devPlan.targetQuarter || "TARGET Q2 2025",
          title: devPlan.targetRole || "General Management",
          subtitle: careerMetrics.readinessScore >= 80 ? "Promotion Candidate ✓" : "Pending Pre-reqs",
          type: "TARGET",
          progress: careerMetrics.readinessScore,
          category: "MANAGEMENT",
          order: 4
        }
      ];

      for (const m of defaultMilestones) {
        await prisma.careerMilestone.create({
          data: {
            employeeId: targetEmployeeId,
            ...m,
            createdById: user.id
          }
        });
      }

      milestones = await prisma.careerMilestone.findMany({
        where: { employeeId: targetEmployeeId },
        orderBy: [{ order: "asc" }, { createdAt: "asc" }]
      });
    }

    // Format milestones and dynamically update the CURRENT_FOCUS card progress
    const formattedMilestones = milestones.map((m) => {
      if (m.type === "CURRENT_FOCUS") {
        return {
          ...m,
          progress: careerMetrics.blendedFocusProgress,
          subtitle: `${careerMetrics.blendedFocusProgress}% Progress`
        };
      }
      if (m.type === "TARGET") {
        return {
          ...m,
          title: devPlan?.targetRole || m.title,
          quarter: devPlan?.targetQuarter || m.quarter,
          subtitle: careerMetrics.readinessScore >= 80 ? "Promotion Candidate ✓" : "Pending Pre-reqs",
          progress: careerMetrics.readinessScore
        };
      }
      return m;
    });

    const completedCount = formattedMilestones.filter((m) => m.type === "COMPLETED" || m.progress === 100).length;
    const upcomingCount = formattedMilestones.filter((m) => m.type === "UPCOMING" || m.type === "TARGET").length;

    res.json({
      data: {
        plan: {
          id: devPlan.id,
          employeeId: devPlan.employeeId,
          targetRole: devPlan.targetRole,
          targetQuarter: devPlan.targetQuarter,
          currentFocusTitle: devPlan.currentFocusTitle,
          currentFocusProgress: careerMetrics.blendedFocusProgress,
          readinessScore: careerMetrics.readinessScore,
          estimatedPromotion: devPlan.estimatedPromotion || "Q3 2025",
          managerNotes: devPlan.managerNotes,
          hrNotes: devPlan.hrNotes
        },
        milestones: formattedMilestones,
        analytics: {
          completedMilestones: completedCount,
          upcomingMilestones: upcomingCount,
          totalMilestones: formattedMilestones.length,
          careerReadinessScore: careerMetrics.readinessScore,
          estimatedPromotionDate: devPlan.estimatedPromotion || "Q3 2025",
          dynamicFactors: {
            goalProgressAvg: careerMetrics.avgGoalProgress,
            trainingCompletionAvg: careerMetrics.avgTrainingProgress,
            reviewScoreAvg: careerMetrics.avgReviewScore,
            completedGoals: careerMetrics.completedGoals,
            totalGoals: careerMetrics.totalGoals,
            completedTrainings: careerMetrics.completedTrainings
          }
        }
      }
    });
  } catch (err) {
    next(err);
  }
};

export const createCareerMilestone: RequestHandler = async (req, res, next) => {
  try {
    const user = getUser(req);
    const body = milestoneInputSchema.parse(req.body);

    const requestedId = body.employeeId || user.id;
    const targetEmployeeId = await checkEmployeeScope(user, requestedId);

    const milestone = await prisma.careerMilestone.create({
      data: {
        employeeId: targetEmployeeId,
        quarter: body.quarter,
        title: body.title,
        subtitle: body.subtitle,
        type: body.type,
        progress: body.progress,
        category: body.category,
        order: body.order,
        createdById: user.id
      }
    });

    await writeAuditLog(user.id, "CREATE", "CAREER_MILESTONE", `${milestone.id}:${milestone.title}`);

    res.status(201).json({ data: milestone });
  } catch (err) {
    next(err);
  }
};

export const updateCareerMilestone: RequestHandler = async (req, res, next) => {
  try {
    const user = getUser(req);
    const id = req.params.id as string;
    const body = milestoneUpdateSchema.parse(req.body);

    const existing = await prisma.careerMilestone.findUnique({ where: { id } });
    if (!existing) throw new ApiError(404, "Career milestone not found");

    await checkEmployeeScope(user, existing.employeeId);

    const updated = await prisma.careerMilestone.update({
      where: { id },
      data: {
        quarter: body.quarter !== undefined ? body.quarter : existing.quarter,
        title: body.title !== undefined ? body.title : existing.title,
        subtitle: body.subtitle !== undefined ? body.subtitle : existing.subtitle,
        type: body.type !== undefined ? body.type : existing.type,
        progress: body.progress !== undefined ? body.progress : existing.progress,
        category: body.category !== undefined ? body.category : existing.category,
        order: body.order !== undefined ? body.order : existing.order,
        completedAt: body.type === "COMPLETED" || body.progress === 100 ? new Date() : existing.completedAt
      }
    });

    await writeAuditLog(user.id, "UPDATE", "CAREER_MILESTONE", `${id}:${updated.title}`);

    res.json({ data: updated });
  } catch (err) {
    next(err);
  }
};

export const getCareerDevelopmentPlan: RequestHandler = async (req, res, next) => {
  try {
    const user = getUser(req);
    const requestedId = typeof req.query.employeeId === "string" ? req.query.employeeId : user.id;
    const targetEmployeeId = await checkEmployeeScope(user, requestedId);

    let plan = await prisma.careerDevelopmentPlan.findUnique({
      where: { employeeId: targetEmployeeId },
      include: { employee: { include: { department: true } } }
    });

    const metrics = await computeDynamicCareerProgress(targetEmployeeId);

    if (!plan) {
      plan = await prisma.careerDevelopmentPlan.create({
        data: {
          employeeId: targetEmployeeId,
          targetRole: metrics.employee?.careerGoal || "General Management",
          targetQuarter: "TARGET Q2 2025",
          currentFocusTitle: "Advanced P&L Mastery",
          currentFocusCategory: "FINANCE",
          readinessScore: metrics.readinessScore,
          estimatedPromotion: "Q3 2025"
        },
        include: { employee: { include: { department: true } } }
      });
    }

    res.json({
      data: {
        ...plan,
        currentFocusProgress: metrics.blendedFocusProgress,
        readinessScore: metrics.readinessScore,
        metrics
      }
    });
  } catch (err) {
    next(err);
  }
};

export const updateCareerDevelopmentPlan: RequestHandler = async (req, res, next) => {
  try {
    const user = getUser(req);
    const body = developmentPlanSchema.parse(req.body);
    const requestedId = body.employeeId || user.id;
    const targetEmployeeId = await checkEmployeeScope(user, requestedId);

    const metrics = await computeDynamicCareerProgress(targetEmployeeId);

    const updated = await prisma.careerDevelopmentPlan.upsert({
      where: { employeeId: targetEmployeeId },
      create: {
        employeeId: targetEmployeeId,
        targetRole: body.targetRole,
        targetQuarter: body.targetQuarter,
        currentFocusTitle: body.currentFocusTitle,
        currentFocusCategory: body.currentFocusCategory,
        readinessScore: metrics.readinessScore,
        estimatedPromotion: body.estimatedPromotion || "Q3 2025",
        managerNotes: body.managerNotes || null,
        hrNotes: body.hrNotes || null
      },
      update: {
        targetRole: body.targetRole,
        targetQuarter: body.targetQuarter,
        currentFocusTitle: body.currentFocusTitle,
        currentFocusCategory: body.currentFocusCategory,
        readinessScore: metrics.readinessScore,
        estimatedPromotion: body.estimatedPromotion !== undefined ? body.estimatedPromotion : undefined,
        managerNotes: body.managerNotes !== undefined ? body.managerNotes : undefined,
        hrNotes: body.hrNotes !== undefined ? body.hrNotes : undefined
      }
    });

    await writeAuditLog(user.id, "UPDATE", "CAREER_DEVELOPMENT_PLAN", `${updated.id}:${updated.targetRole}`);

    res.json({ data: updated });
  } catch (err) {
    next(err);
  }
};

// ── Mentorship Engine Controllers ────────────────────────────────

/**
 * Calculate dynamic matching score between a mentee and mentor
 */
function calculateMentorMatch(
  mentee: {
    department: string;
    careerGoal?: string | null;
    skills: string[];
    performanceScore: number;
  },
  mentor: {
    department: string;
    expertise: string[];
    yearsExperience: number;
    title: string;
  }
): { matchScore: number; matchReasons: string[] } {
  let score = 50;
  const matchReasons: string[] = [];

  // Department alignment
  if (mentee.department === mentor.department) {
    score += 20;
    matchReasons.push(`Same Department (${mentor.department})`);
  } else {
    score += 10;
    matchReasons.push("Cross-Functional Operations Exposure");
  }

  // Seniority & Experience
  if (mentor.yearsExperience >= 10) {
    score += 15;
    matchReasons.push(`${mentor.yearsExperience}+ Years Executive Experience`);
  }

  // Skills and Expertise Overlap
  const lowerMenteeSkills = mentee.skills.map((s) => s.toLowerCase());
  const matchedExpertise = mentor.expertise.filter((exp) =>
    lowerMenteeSkills.some((s) => exp.toLowerCase().includes(s) || s.includes(exp.toLowerCase()))
  );

  if (matchedExpertise.length > 0) {
    score += 15;
    matchReasons.push(`Matched Expertise: ${matchedExpertise[0]}`);
  } else if (mentor.expertise.length > 0) {
    matchReasons.push(`Executive Focus: ${mentor.expertise[0]}`);
  }

  const finalScore = Math.min(99, Math.max(65, score));
  return { matchScore: finalScore, matchReasons };
}

export const listMentors: RequestHandler = async (req, res, next) => {
  try {
    const user = getUser(req);

    // Fetch authenticated mentee profile and skills
    const [mentee, menteeSkills, devPlan, allEmployees, activeProfiles] = await Promise.all([
      prisma.employee.findUnique({
        where: { id: user.id },
        include: { department: true }
      }),
      prisma.employeeSkill.findMany({ where: { employeeId: user.id } }),
      prisma.careerDevelopmentPlan.findUnique({ where: { employeeId: user.id } }),
      prisma.employee.findMany({
        where: {
          status: "Active"
        },
        include: { department: true, mentorProfile: true }
      }),
      prisma.mentorProfile.findMany({
        where: { active: true },
        include: {
          employee: {
            include: { department: true }
          }
        }
      })
    ]);

    // If no mentor profiles exist, seed default flagship executive mentors
    if (activeProfiles.length === 0) {
      // Find leadership employees or use first 3
      const candidates = allEmployees.slice(0, 3);
      const defaults = [
        {
          bio: "VP of Operations Europe specializing in luxury property expansions and guest excellence.",
          expertiseAreas: JSON.stringify(["Strategic Expansion", "Luxury Asset Management", "Operational P&L"]),
          yearsExperience: 14,
          availability: "Available",
          maxMentees: 3
        },
        {
          bio: "Director of Asset Management overseeing capital deployment and high-yield hospitality portfolios.",
          expertiseAreas: JSON.stringify(["Luxury Real Estate", "Capital Deployment", "Financial Modeling"]),
          yearsExperience: 12,
          availability: "Available",
          maxMentees: 3
        },
        {
          bio: "Head of Concierge Excellence focused on VIP guest psychology and bespoke member loyalty.",
          expertiseAreas: JSON.stringify(["Guest Psychology", "Concierge Mastery", "VIP Protocol"]),
          yearsExperience: 11,
          availability: "Available",
          maxMentees: 4
        }
      ];

      for (let i = 0; i < candidates.length && i < defaults.length; i++) {
        const emp = candidates[i];
        const def = defaults[i];
        if (!emp || !def) continue;
        await prisma.mentorProfile.upsert({
          where: { employeeId: emp.id },
          create: {
            employeeId: emp.id,
            bio: def.bio,
            expertiseAreas: def.expertiseAreas,
            department: emp.department.name,
            yearsExperience: def.yearsExperience,
            availability: def.availability,
            maxMentees: def.maxMentees,
            active: true
          },
          update: {}
        });
      }
    }

    const mentorProfiles = await prisma.mentorProfile.findMany({
      where: { active: true },
      include: {
        employee: {
          include: { department: true }
        }
      }
    });

    const menteeSkillNames = menteeSkills.map((s) => s.skillName);

    // Fetch existing active requests by this user
    const userRequests = await prisma.mentorshipRequest.findMany({
      where: { employeeId: user.id }
    });
    const requestMap = new Map(userRequests.map((r) => [r.mentorId, r]));

    const formatted = mentorProfiles.map((mp) => {
      let parsedExpertise: string[] = [];
      try {
        parsedExpertise = JSON.parse(mp.expertiseAreas || "[]");
      } catch {
        parsedExpertise = (mp.expertiseAreas || "").split(",").map((s) => s.trim()).filter(Boolean);
      }

      const { matchScore, matchReasons } = calculateMentorMatch(
        {
          department: mentee?.department.name || "Operations",
          careerGoal: devPlan?.targetRole || mentee?.careerGoal,
          skills: menteeSkillNames,
          performanceScore: 85
        },
        {
          department: mp.department,
          expertise: parsedExpertise,
          yearsExperience: mp.yearsExperience,
          title: mp.employee.title
        }
      );

      const reqRecord = requestMap.get(mp.employee.id);

      return {
        id: mp.id,
        mentorId: mp.employee.id,
        name: mp.employee.name,
        title: mp.employee.title,
        role: mp.employee.title,
        department: mp.department,
        bio: mp.bio,
        expertise: parsedExpertise,
        focus: parsedExpertise.length > 0 ? `Focus: ${parsedExpertise[0]}` : `Focus: ${mp.department}`,
        yearsExperience: mp.yearsExperience,
        availability: mp.availability,
        maxMentees: mp.maxMentees,
        avatar: mp.employee.avatar || `https://i.pravatar.cc/120?u=${mp.employee.id}`,
        img: mp.employee.avatar || `https://i.pravatar.cc/120?u=${mp.employee.id}`,
        matchScore,
        matchReasons,
        hasActiveRequest: !!reqRecord,
        requestStatus: reqRecord?.status || null,
        requestId: reqRecord?.id || null
      };
    });

    res.json({ data: formatted });
  } catch (err) {
    next(err);
  }
};

export const getMentorById: RequestHandler = async (req, res, next) => {
  try {
    getUser(req);
    const id = req.params.id as string;

    const mentor = await prisma.mentorProfile.findFirst({
      where: {
        OR: [{ id }, { employeeId: id }]
      },
      include: {
        employee: {
          include: { department: true }
        }
      }
    });

    if (!mentor) throw new ApiError(404, "Mentor profile not found");

    let parsedExpertise: string[] = [];
    try {
      parsedExpertise = JSON.parse(mentor.expertiseAreas || "[]");
    } catch {
      parsedExpertise = (mentor.expertiseAreas || "").split(",").map((s) => s.trim()).filter(Boolean);
    }

    res.json({
      data: {
        id: mentor.id,
        mentorId: mentor.employee.id,
        name: mentor.employee.name,
        email: mentor.employee.email,
        title: mentor.employee.title,
        department: mentor.department,
        bio: mentor.bio,
        expertise: parsedExpertise,
        yearsExperience: mentor.yearsExperience,
        availability: mentor.availability,
        maxMentees: mentor.maxMentees,
        avatar: mentor.employee.avatar
      }
    });
  } catch (err) {
    next(err);
  }
};

export const createMentorshipRequest: RequestHandler = async (req, res, next) => {
  try {
    const user = getUser(req);
    const body = mentorshipRequestSchema.parse(req.body);

    if (body.mentorId === user.id) {
      throw new ApiError(400, "You cannot request mentorship with yourself");
    }

    const mentor = await prisma.employee.findUnique({
      where: { id: body.mentorId },
      include: { mentorProfile: true }
    });
    if (!mentor) throw new ApiError(404, "Mentor not found");

    // Check existing pending request
    const existing = await prisma.mentorshipRequest.findFirst({
      where: {
        employeeId: user.id,
        mentorId: body.mentorId,
        status: { in: ["PENDING", "APPROVED"] }
      }
    });

    if (existing) {
      throw new ApiError(409, `You already have a ${existing.status.toLowerCase()} mentorship connection with this executive`);
    }

    const request = await prisma.mentorshipRequest.create({
      data: {
        employeeId: user.id,
        mentorId: body.mentorId,
        message: body.message || `Executive mentorship request from ${user.email}`,
        status: "PENDING"
      },
      include: {
        mentor: true,
        employee: true
      }
    });

    // Notify mentor
    const mentorUser = await prisma.user.findUnique({ where: { employeeId: mentor.id } });
    if (mentorUser) {
      await prisma.notification.create({
        data: {
          userId: mentorUser.id,
          type: "Mentorship",
          title: "New Mentorship Request",
          body: `${request.employee.name} has requested executive mentorship with you.`,
          link: "/app/career"
        }
      });
    }

    await writeAuditLog(user.id, "CREATE", "MENTORSHIP_REQUEST", `${request.id}:${mentor.name}`);

    res.status(201).json({ data: request });
  } catch (err) {
    next(err);
  }
};

export const listMentorshipRequests: RequestHandler = async (req, res, next) => {
  try {
    const user = getUser(req);

    const [sent, received] = await Promise.all([
      prisma.mentorshipRequest.findMany({
        where: { employeeId: user.id },
        include: {
          mentor: { include: { department: true } }
        },
        orderBy: { createdAt: "desc" }
      }),
      prisma.mentorshipRequest.findMany({
        where: { mentorId: user.id },
        include: {
          employee: { include: { department: true } }
        },
        orderBy: { createdAt: "desc" }
      })
    ]);

    res.json({
      data: {
        sent,
        received
      }
    });
  } catch (err) {
    next(err);
  }
};

export const updateMentorshipRequest: RequestHandler = async (req, res, next) => {
  try {
    const user = getUser(req);
    const id = req.params.id as string;
    const body = mentorshipRequestUpdateSchema.parse(req.body);

    const existing = await prisma.mentorshipRequest.findUnique({
      where: { id },
      include: { mentor: true, employee: { include: { department: true } } }
    });

    if (!existing) throw new ApiError(404, "Mentorship request not found");

    if (existing.mentorId !== user.id && existing.employeeId !== user.id && !managerRoles.includes(user.role as any)) {
      throw new ApiError(403, "Permission denied to update this request");
    }
    if (user.role === "DEPARTMENT_MANAGER" && existing.mentorId !== user.id && existing.employeeId !== user.id) {
      await assertMentorshipDepartmentScope(user, existing.employeeId);
    }

    const updated = await prisma.mentorshipRequest.update({
      where: { id },
      data: { status: body.status }
    });

    // If approved, create initial kick-off session automatically
    if (body.status === "APPROVED" && existing.status !== "APPROVED") {
      const scheduledDate = new Date();
      scheduledDate.setDate(scheduledDate.getDate() + 7);
      scheduledDate.setHours(10, 0, 0, 0);

      await prisma.mentorshipSession.create({
        data: {
          mentorId: existing.mentorId,
          employeeId: existing.employeeId,
          scheduledAt: scheduledDate,
          duration: 45,
          notes: "Initial Executive Alignment & Career Roadmap Kickoff",
          status: "SCHEDULED"
        }
      });
    }

    await writeAuditLog(user.id, body.status, "MENTORSHIP_REQUEST", `${id}:${body.status}`);

    res.json({ data: updated });
  } catch (err) {
    next(err);
  }
};

export const listMentorshipSessions: RequestHandler = async (req, res, next) => {
  try {
    const user = getUser(req);

    const sessions = await prisma.mentorshipSession.findMany({
      where: {
        OR: [{ mentorId: user.id }, { employeeId: user.id }]
      },
      include: {
        mentor: { include: { department: true } },
        employee: { include: { department: true } },
        goals: true,
        feedback: true
      },
      orderBy: { scheduledAt: "desc" }
    });

    res.json({ data: sessions });
  } catch (err) {
    next(err);
  }
};

export const createMentorshipSession: RequestHandler = async (req, res, next) => {
  try {
    const user = getUser(req);
    const body = mentorshipSessionSchema.parse(req.body);

    const targetMenteeId = body.employeeId || user.id;

    // Authorization: the caller must be the mentor OR the mentee, or have elevated role
    if (body.mentorId !== user.id && targetMenteeId !== user.id && !managerRoles.includes(user.role as any)) {
      throw new ApiError(403, "You can only create mentorship sessions you are part of as mentor or mentee");
    }
    if (user.role === "DEPARTMENT_MANAGER" && body.mentorId !== user.id && targetMenteeId !== user.id) {
      await assertMentorshipDepartmentScope(user, targetMenteeId);
    }

    const session = await prisma.mentorshipSession.create({
      data: {
        mentorId: body.mentorId,
        employeeId: targetMenteeId,
        scheduledAt: new Date(body.scheduledAt),
        duration: body.duration,
        notes: body.notes || "Executive Mentorship Advisory Session",
        status: "SCHEDULED",
        goals: body.goals && body.goals.length > 0
          ? {
              create: body.goals.map((g) => ({
                title: g,
                progress: 0
              }))
            }
          : undefined
      },
      include: {
        goals: true,
        mentor: true,
        employee: true
      }
    });

    await writeAuditLog(user.id, "CREATE", "MENTORSHIP_SESSION", session.id);

    res.status(201).json({ data: session });
  } catch (err) {
    next(err);
  }
};

export const updateMentorshipSession: RequestHandler = async (req, res, next) => {
  try {
    const user = getUser(req);
    const id = req.params.id as string;
    const body = mentorshipSessionUpdateSchema.parse(req.body);

    const existing = await prisma.mentorshipSession.findUnique({
      where: { id },
      include: { mentor: true, employee: { include: { department: true } } }
    });

    if (!existing) throw new ApiError(404, "Mentorship session not found");

    if (existing.mentorId !== user.id && existing.employeeId !== user.id && !managerRoles.includes(user.role as any)) {
      throw new ApiError(403, "Permission denied to update this session");
    }
    if (user.role === "DEPARTMENT_MANAGER" && existing.mentorId !== user.id && existing.employeeId !== user.id) {
      await assertMentorshipDepartmentScope(user, existing.employeeId);
    }

    const updated = await prisma.mentorshipSession.update({
      where: { id },
      data: {
        scheduledAt: body.scheduledAt ? new Date(body.scheduledAt) : undefined,
        duration: body.duration !== undefined ? body.duration : undefined,
        notes: body.notes !== undefined ? body.notes : undefined,
        status: body.status !== undefined ? body.status : undefined
      }
    });

    if (body.rating || body.feedback) {
      await prisma.mentorshipFeedback.create({
        data: {
          mentorshipSessionId: id,
          rating: body.rating || 5,
          feedback: body.feedback || "Excellent executive mentorship session."
        }
      });
    }

    await writeAuditLog(user.id, body.status || "UPDATE", "MENTORSHIP_SESSION", id);

    res.json({ data: updated });
  } catch (err) {
    next(err);
  }
};

export const createMentorshipGoal: RequestHandler = async (req, res, next) => {
  try {
    const user = getUser(req);
    const body = mentorshipGoalSchema.parse(req.body);

    const session = await prisma.mentorshipSession.findUnique({
      where: { id: body.mentorshipSessionId },
      include: { employee: { include: { department: true } } }
    });

    if (!session) throw new ApiError(404, "Mentorship session not found");

    if (session.mentorId !== user.id && session.employeeId !== user.id && !managerRoles.includes(user.role as any)) {
      throw new ApiError(403, "You can only add goals to your own mentorship sessions");
    }
    if (user.role === "DEPARTMENT_MANAGER" && session.mentorId !== user.id && session.employeeId !== user.id) {
      await assertMentorshipDepartmentScope(user, session.employeeId);
    }

    const goal = await prisma.mentorshipGoal.create({
      data: {
        mentorshipSessionId: body.mentorshipSessionId,
        title: body.title,
        progress: body.progress,
        targetDate: body.targetDate ? new Date(body.targetDate) : undefined
      }
    });

    await writeAuditLog(user.id, "CREATE", "MENTORSHIP_GOAL", goal.id);

    res.status(201).json({ data: goal });
  } catch (err) {
    next(err);
  }
};

export const updateMentorshipGoal: RequestHandler = async (req, res, next) => {
  try {
    const user = getUser(req);
    const id = req.params.id as string;
    const body = mentorshipGoalUpdateSchema.parse(req.body);

    // IDOR: verify the goal belongs to a session the caller is part of
    const existingGoal = await prisma.mentorshipGoal.findUnique({
      where: { id },
      include: { mentorshipSession: { include: { employee: { include: { department: true } } } } }
    });

    if (!existingGoal) throw new ApiError(404, "Mentorship goal not found");

    const session = existingGoal.mentorshipSession;
    if (session.mentorId !== user.id && session.employeeId !== user.id && !managerRoles.includes(user.role as any)) {
      throw new ApiError(403, "You can only update goals in your own mentorship sessions");
    }
    if (user.role === "DEPARTMENT_MANAGER" && session.mentorId !== user.id && session.employeeId !== user.id) {
      await assertMentorshipDepartmentScope(user, session.employeeId);
    }

    const updated = await prisma.mentorshipGoal.update({
      where: { id },
      data: {
        title: body.title !== undefined ? body.title : undefined,
        progress: body.completed ? 100 : body.progress !== undefined ? body.progress : undefined,
        completedAt: body.completed || body.progress === 100 ? new Date() : undefined,
        targetDate: body.targetDate ? new Date(body.targetDate) : undefined
      }
    });

    await writeAuditLog(user.id, "UPDATE", "MENTORSHIP_GOAL", id);

    res.json({ data: updated });
  } catch (err) {
    next(err);
  }
};

export const getMentorshipAnalytics: RequestHandler = async (req, res, next) => {
  try {
    getUser(req);

    const [mentorsCount, totalRequests, activeSessions, feedbackList] = await Promise.all([
      prisma.mentorProfile.count({ where: { active: true } }),
      prisma.mentorshipRequest.count(),
      prisma.mentorshipSession.count({ where: { status: "SCHEDULED" } }),
      prisma.mentorshipFeedback.findMany()
    ]);

    const completedSessions = await prisma.mentorshipSession.count({ where: { status: "COMPLETED" } });
    const avgRating = feedbackList.length > 0
      ? Math.round((feedbackList.reduce((acc, f) => acc + f.rating, 0) / feedbackList.length) * 10) / 10
      : null;

    res.json({
      data: {
        activeMentors: mentorsCount,
        totalRequests,
        activeSessions,
        completedSessions,
        averageSatisfactionRating: avgRating,
        totalFeedbackCount: feedbackList.length
      }
    });
  } catch (err) {
    next(err);
  }
};

export const createMentorshipFeedback: RequestHandler = async (req, res, next) => {
  try {
    const user = getUser(req);
    const sessionId = req.params.id as string;
    const body = mentorshipFeedbackSchema.parse(req.body);

    const session = await prisma.mentorshipSession.findUnique({
      where: { id: sessionId },
      include: { mentor: true, employee: { include: { department: true } } }
    });

    if (!session) throw new ApiError(404, "Mentorship session not found");

    if (session.employeeId !== user.id && session.mentorId !== user.id && !managerRoles.includes(user.role as any)) {
      throw new ApiError(403, "Permission denied to submit feedback for this session");
    }
    if (user.role === "DEPARTMENT_MANAGER" && session.employeeId !== user.id && session.mentorId !== user.id) {
      await assertMentorshipDepartmentScope(user, session.employeeId);
    }

    const created = await prisma.mentorshipFeedback.create({
      data: {
        mentorshipSessionId: sessionId,
        rating: body.rating,
        feedback: body.feedback
      }
    });

    await writeAuditLog(user.id, "CREATE", "MENTORSHIP_FEEDBACK", created.id);

    res.status(201).json({ data: created });
  } catch (err) {
    next(err);
  }
};

export const listMentorshipFeedback: RequestHandler = async (req, res, next) => {
  try {
    const user = getUser(req);
    const sessionId = req.params.id as string;
    const session = await prisma.mentorshipSession.findUnique({
      where: { id: sessionId },
      select: { mentorId: true, employeeId: true, employee: { select: { department: { select: { name: true } } } } }
    });
    if (!session) throw new ApiError(404, "Mentorship session not found");
    if (session.employeeId !== user.id && session.mentorId !== user.id && !managerRoles.includes(user.role as any)) {
      throw new ApiError(403, "Permission denied to view feedback for this session");
    }
    if (user.role === "DEPARTMENT_MANAGER" && session.employeeId !== user.id && session.mentorId !== user.id && session.employee.department.name !== user.department) {
      throw new ApiError(403, "Department managers can only view mentorship feedback for their own department");
    }

    const feedback = await prisma.mentorshipFeedback.findMany({
      where: { mentorshipSessionId: sessionId },
      orderBy: { createdAt: "desc" }
    });

    res.json({ data: feedback });
  } catch (err) {
    next(err);
  }
};
