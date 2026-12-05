import type { RequestHandler } from "express";
import { z } from "zod";
import { prisma } from "../database/prismaClient.js";
import { generateAiResponse } from "../services/aiService.js";
import { ApiError } from "../middlewares/error.js";
import { getAnalyticsOverview } from "./analyticsController.js";

export const idParams = z.object({ id: z.string().min(1) });

export const getDashboard: RequestHandler = async (req, res, next) => {
  try {
    const userRole = req.user?.role || "EMPLOYEE";

    const [totalEmployees, totalCourses, totalSurveys, totalRecognitions, departments, recentActivities] = await Promise.all([
      prisma.employee.count(),
      prisma.course.count(),
      prisma.survey.count(),
      prisma.recognition.count(),
      prisma.department.findMany({ include: { employees: true } }),
      prisma.activity.findMany({ take: 5, orderBy: { createdAt: "desc" }, include: { employee: true } })
    ]);

    let metrics = [
      { label: "Total Employees", value: `${totalEmployees}`, delta: "+12% this year", tone: "gold" },
      { label: "Active Courses", value: `${totalCourses}`, delta: "+3 this month", tone: "green" },
      { label: "Surveys Conducted", value: `${totalSurveys}`, delta: "+2 active", tone: "blue" },
      { label: "Recognitions Shared", value: `${totalRecognitions}`, delta: "High engagement", tone: "rose" }
    ];

    if (userRole === "HR_MANAGER" || userRole === "ADMINISTRATOR") {
      const avgSatisfaction = await prisma.employee.aggregate({ _avg: { satisfaction: true } });
      const avgCompletion = await prisma.employee.aggregate({ _avg: { trainingCompletion: true } });
      metrics = [
        { label: "Employee Satisfaction", value: `${Math.round(avgSatisfaction._avg.satisfaction || 83)}%`, delta: "+2.8%", tone: "gold" },
        { label: "Training Completion", value: `${Math.round(avgCompletion._avg.trainingCompletion || 77)}%`, delta: "+5.4%", tone: "green" },
        { label: "Total Headcount", value: `${totalEmployees}`, delta: "Across properties", tone: "blue" },
        { label: "Recognitions Issued", value: `${totalRecognitions}`, delta: "+15 this week", tone: "rose" }
      ];
    }

    // Compute real historical monthly metrics from persisted database records
    const now = new Date();
    const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);

    const [monthlyRecognitions, monthlyCertificates, monthlySurveys, avgSatisfaction, avgCompletion] = await Promise.all([
      prisma.recognition.findMany({
        where: { createdAt: { gte: sixMonthsAgo } },
        select: { createdAt: true }
      }),
      prisma.certificate.findMany({
        where: { issuedAt: { gte: sixMonthsAgo } },
        select: { issuedAt: true }
      }),
      prisma.surveyResponse.findMany({
        where: { createdAt: { gte: sixMonthsAgo } },
        select: { createdAt: true }
      }),
      prisma.employee.aggregate({ _avg: { satisfaction: true } }),
      prisma.employee.aggregate({ _avg: { trainingCompletion: true } })
    ]);

    const baseSatisfaction = Math.round(avgSatisfaction._avg.satisfaction || 80);
    const baseCompletion = Math.round(avgCompletion._avg.trainingCompletion || 75);

    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const analyticsSeries = Array.from({ length: 6 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1);
      const mIdx = d.getMonth();
      const yr = d.getFullYear();

      const recCount = monthlyRecognitions.filter(r => {
        const rd = new Date(r.createdAt);
        return rd.getMonth() === mIdx && rd.getFullYear() === yr;
      }).length;

      const certCount = monthlyCertificates.filter(c => {
        const cd = new Date(c.issuedAt);
        return cd.getMonth() === mIdx && cd.getFullYear() === yr;
      }).length;

      const surveyCount = monthlySurveys.filter(s => {
        const sd = new Date(s.createdAt);
        return sd.getMonth() === mIdx && sd.getFullYear() === yr;
      }).length;

      return {
        month: monthNames[mIdx],
        satisfaction: baseSatisfaction,
        training: Math.min(100, baseCompletion + certCount * 2),
        recognition: recCount * 5 + surveyCount * 3
      };
    });

    res.json({
      metrics,
      analyticsSeries,
      departmentPerformance: departments.map((d) => ({
        department: d.name,
        employees: d.employees.length,
        score: Math.round(d.employees.reduce((acc, curr) => acc + curr.satisfaction, 0) / (d.employees.length || 1))
      })),
      recentActivities: recentActivities.map((a) => ({
        id: a.id,
        actor: a.employee?.name || "System User",
        action: a.action,
        module: a.module,
        createdAt: a.createdAt.toISOString()
      }))
    });
  } catch (err) {
    next(err);
  }
};

export const listEmployees: RequestHandler = async (req, res, next) => {
  try {
    const departmentName = typeof req.query.department === "string" ? req.query.department : undefined;
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";

    const where: any = {};
    if (req.user?.role === "DEPARTMENT_MANAGER") {
      where.department = { name: req.user.department };
    } else if (departmentName) {
      where.department = { name: departmentName };
    }
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { email: { contains: search } },
        { title: { contains: search } }
      ];
    }

    const employees = await prisma.employee.findMany({
      where,
      include: { department: true, skills: true, user: true },
      orderBy: { name: "asc" }
    });

    const data = employees.map((emp) => ({
      id: emp.id,
      departmentId: emp.departmentId,
      name: emp.name,
      email: emp.email,
      role: emp.user?.role || "EMPLOYEE",
      department: emp.department.name,
      title: emp.title,
      location: emp.location,
      avatar: emp.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&q=80",
      phone: emp.phone,
      biography: emp.biography,
      status: emp.status,
      satisfaction: emp.satisfaction,
      trainingCompletion: emp.trainingCompletion,
      recognitionScore: emp.recognitionScore,
      skills: emp.skills.map((s) => s.name),
      careerGoal: emp.careerGoal || "Professional Growth",
      managerId: emp.managerId,
      startDate: emp.startDate.toISOString().split("T")[0],
      risk: emp.risk
    }));

    res.json({ data });
  } catch (err) {
    next(err);
  }
};

export const getEmployee: RequestHandler = async (req, res, next) => {
  try {
    const { id } = idParams.parse(req.params);
    const emp = await prisma.employee.findUnique({
      where: { id },
      include: {
        department: true,
        skills: true,
        user: true,
        recognitionsWon: { include: { from: true } },
        recognitionsGiven: { include: { to: true } }
      }
    });

    if (!emp) {
      next(new ApiError(404, "Employee not found"));
      return;
    }

    const isOwn = req.user?.id === emp.id;
    if (req.user?.role === "ADMINISTRATOR" || req.user?.role === "HR_MANAGER") {
      // Full access
    } else if (req.user?.role === "DEPARTMENT_MANAGER") {
      if (!isOwn && emp.department.name !== req.user.department) {
        next(new ApiError(403, "You do not have authorization to view employee data outside your department"));
        return;
      }
    } else {
      if (!isOwn) {
        next(new ApiError(403, "Employees are not authorized to access another employee's private profile"));
        return;
      }
    }

    const employee = {
      id: emp.id,
      name: emp.name,
      email: emp.email,
      role: emp.user?.role || "EMPLOYEE",
      department: emp.department.name,
      title: emp.title,
      location: emp.location,
      avatar: emp.avatar,
      phone: emp.phone,
      biography: emp.biography,
      satisfaction: emp.satisfaction,
      trainingCompletion: emp.trainingCompletion,
      recognitionScore: emp.recognitionScore,
      skills: emp.skills.map((s) => s.name),
      careerGoal: emp.careerGoal,
      startDate: emp.startDate.toISOString().split("T")[0],
      risk: emp.risk
    };

    const recognitions = [
      ...emp.recognitionsWon.map((r) => ({
        id: r.id,
        from: r.from.name,
        to: emp.name,
        badge: r.badge,
        category: r.category,
        message: r.message,
        reactions: r.reactions,
        comments: 0,
        createdAt: r.createdAt.toISOString().split("T")[0]
      })),
      ...emp.recognitionsGiven.map((r) => ({
        id: r.id,
        from: emp.name,
        to: r.to.name,
        badge: r.badge,
        category: r.category,
        message: r.message,
        reactions: r.reactions,
        comments: 0,
        createdAt: r.createdAt.toISOString().split("T")[0]
      }))
    ];

    const recommendedCourses = await prisma.course.findMany({
      take: 4,
      where: {
        departments: {
          some: { departmentId: emp.departmentId }
        }
      }
    });

    res.json({ employee, recognitions, recommendedCourses });
  } catch (err) {
    next(err);
  }
};

const employeeCreateInput = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(255),
  title: z.string().trim().min(2).max(120),
  departmentId: z.string().min(1),
  status: z.enum(["Active", "On Leave"]).default("Active"),
  location: z.string().trim().min(2).max(160).optional(),
  avatar: z.string().url().optional().nullable(),
  phone: z.string().trim().max(40).optional().nullable(),
  biography: z.string().trim().max(2000).optional().nullable(),
  careerGoal: z.string().trim().max(500).optional().nullable(),
  skills: z.array(z.string().trim().min(1).max(80)).max(20).optional(),
  // Employee roles are represented by the optional User relation. This endpoint
  // creates directory records only and never provisions privileged accounts.
  role: z.literal("EMPLOYEE").optional(),
});

export const createEmployee: RequestHandler = async (req, res, next) => {
  try {
    const parsedInput = employeeCreateInput.safeParse(req.body);
    if (!parsedInput.success) {
      throw new ApiError(400, "Invalid employee data", parsedInput.error.flatten());
    }
    const input = parsedInput.data;
    const department = await prisma.department.findUnique({ where: { id: input.departmentId }, select: { id: true } });
    if (!department) throw new ApiError(404, "Department not found");

    const newEmp = await prisma.employee.create({
      data: {
        name: input.name,
        email: input.email,
        title: input.title,
        departmentId: department.id,
        status: input.status,
        ...(input.location !== undefined ? { location: input.location } : {}),
        ...(input.avatar !== undefined ? { avatar: input.avatar } : {}),
        ...(input.phone !== undefined ? { phone: input.phone } : {}),
        ...(input.biography !== undefined ? { biography: input.biography } : {}),
        ...(input.careerGoal !== undefined ? { careerGoal: input.careerGoal } : {}),
        ...(input.skills?.length ? { skills: { create: input.skills.map((name) => ({ name })) } } : {}),
      },
      include: { department: true, skills: true },
    });

    res.status(201).json({
      employee: {
        id: newEmp.id,
        name: newEmp.name,
        email: newEmp.email,
        role: "EMPLOYEE",
        department: newEmp.department.name,
        departmentId: newEmp.departmentId,
        title: newEmp.title,
        location: newEmp.location,
        avatar: newEmp.avatar,
        phone: newEmp.phone,
        biography: newEmp.biography,
        status: newEmp.status,
        careerGoal: newEmp.careerGoal,
        startDate: newEmp.startDate.toISOString(),
        createdAt: newEmp.createdAt.toISOString(),
        skills: newEmp.skills.map((s) => s.name)
      }
    });
  } catch (err) {
    if (typeof err === "object" && err !== null && "code" in err && err.code === "P2002") {
      next(new ApiError(409, "An employee with this email already exists"));
      return;
    }
    next(err);
  }
};

export const updateEmployee: RequestHandler = async (req, res, next) => {
  try {
    const { id } = idParams.parse(req.params);
    const updated = await prisma.employee.update({
      where: { id },
      data: {
        name: req.body.name,
        title: req.body.title,
        location: req.body.location,
        phone: req.body.phone,
        biography: req.body.biography,
        satisfaction: req.body.satisfaction,
        trainingCompletion: req.body.trainingCompletion,
        recognitionScore: req.body.recognitionScore,
        careerGoal: req.body.careerGoal
      },
      include: { department: true, skills: true }
    });

    res.json({
      employee: {
        ...updated,
        department: updated.department.name,
        skills: updated.skills.map((s) => s.name)
      }
    });
  } catch (err) {
    next(err);
  }
};

export const deleteEmployee: RequestHandler = async (req, res, next) => {
  try {
    const { id } = idParams.parse(req.params);
    await prisma.employee.delete({ where: { id } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
};

export const listNews: RequestHandler = async (_req, res, next) => {
  try {
    const newsList = await prisma.news.findMany({
      include: {
        author: true,
        comments: { include: { author: true } },
        newsLikes: true
      },
      orderBy: [{ pinned: "desc" }, { createdAt: "desc" }]
    });

    const data = newsList.map((item) => ({
      id: item.id,
      title: item.title,
      category: item.category,
      excerpt: item.excerpt,
      body: item.body,
      image: item.image || "https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?auto=format&fit=crop&w=1200&q=80",
      author: item.author.name,
      pinned: item.pinned,
      likes: item.likes || item.newsLikes.length,
      comments: item.comments.length,
      publishedAt: item.createdAt.toISOString().split("T")[0]
    }));

    res.json({ data });
  } catch (err) {
    next(err);
  }
};

export const createNews: RequestHandler = async (req, res, next) => {
  try {
    const authorId = req.user?.id || (await prisma.employee.findFirst())?.id;
    if (!authorId) {
      throw new ApiError(400, "Author not found");
    }

    const messageContent = req.body.body || req.body.content || "Detailed announcement content...";
    const messageExcerpt = req.body.excerpt || (req.body.content ? req.body.content.slice(0, 120) : "Updates for luxury hospitality team members.");

    const news = await prisma.news.create({
      data: {
        title: req.body.title || "New Hotel Announcement",
        category: req.body.category || "Announcement",
        excerpt: messageExcerpt,
        body: messageContent,
        image: req.body.image || "https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?auto=format&fit=crop&w=1200&q=80",
        pinned: Boolean(req.body.pinned),
        authorId
      },
      include: { author: true }
    });

    res.status(201).json({
      item: {
        id: news.id,
        title: news.title,
        category: news.category,
        excerpt: news.excerpt,
        body: news.body,
        image: news.image,
        author: news.author.name,
        pinned: news.pinned,
        likes: 0,
        comments: 0,
        publishedAt: news.createdAt.toISOString().split("T")[0]
      }
    });
  } catch (err) {
    next(err);
  }
};

export const likeNews: RequestHandler = async (req, res, next) => {
  try {
    const { id } = idParams.parse(req.params);
    const employeeId = req.user?.id;

    if (employeeId) {
      const existingLike = await prisma.newsLike.findUnique({
        where: { newsId_employeeId: { newsId: id, employeeId } }
      });

      if (existingLike) {
        await prisma.newsLike.delete({
          where: { newsId_employeeId: { newsId: id, employeeId } }
        });
        await prisma.news.update({
          where: { id },
          data: { likes: { decrement: 1 } }
        });
      } else {
        await prisma.newsLike.create({
          data: { newsId: id, employeeId }
        });
        await prisma.news.update({
          where: { id },
          data: { likes: { increment: 1 } }
        });
      }
    } else {
      await prisma.news.update({
        where: { id },
        data: { likes: { increment: 1 } }
      });
    }

    const updated = await prisma.news.findUnique({
      where: { id },
      include: { author: true, comments: true }
    });

    res.json({ item: updated });
  } catch (err) {
    next(err);
  }
};

export const listRecognitions: RequestHandler = async (_req, res, next) => {
  try {
    const recs = await prisma.recognition.findMany({
      include: { from: true, to: true, comments: true },
      orderBy: { createdAt: "desc" }
    });

    const data = recs.map((item) => ({
      id: item.id,
      from: item.from.name,
      to: item.to.name,
      badge: item.badge,
      category: item.category,
      message: item.message,
      reactions: item.reactions,
      comments: item.comments.length,
      createdAt: item.createdAt.toISOString().split("T")[0]
    }));

    res.json({ data });
  } catch (err) {
    next(err);
  }
};

export const createRecognition: RequestHandler = async (req, res, next) => {
  try {
    const fromId = req.user?.id || (await prisma.employee.findFirst())?.id;
    let toEmp = await prisma.employee.findFirst({
      where: { name: req.body.to }
    });

    if (!toEmp) {
      toEmp = (await prisma.employee.findFirst({ where: { id: { not: fromId } } })) || (await prisma.employee.findFirst());
    }

    if (!fromId || !toEmp) {
      throw new ApiError(400, "Valid recipient employee required");
    }

    const rec = await prisma.recognition.create({
      data: {
        badge: req.body.badge || "Service Star",
        category: req.body.category || "Guest Delight",
        message: req.body.message || "Thank you for outstanding luxury service!",
        reactions: 1,
        fromId,
        toId: toEmp.id
      },
      include: { from: true, to: true }
    });

    res.status(201).json({
      item: {
        id: rec.id,
        from: rec.from.name,
        to: rec.to.name,
        badge: rec.badge,
        category: rec.category,
        message: rec.message,
        reactions: rec.reactions,
        comments: 0,
        createdAt: rec.createdAt.toISOString().split("T")[0]
      }
    });
  } catch (err) {
    next(err);
  }
};

export const deleteRecognition: RequestHandler = async (req, res, next) => {
  try {
    const { id } = idParams.parse(req.params);
    await prisma.recognition.delete({ where: { id } });
    res.json({ message: "Recognition deleted" });
  } catch (err) {
    next(err);
  }
};

export const listCourses: RequestHandler = async (_req, res, next) => {

  try {
    const courses = await prisma.course.findMany({
      include: { lessons: true, quizQuestions: true, departments: { include: { department: true } } },
      orderBy: { createdAt: "desc" }
    });

    const data = courses.map((c) => ({
      id: c.id,
      title: c.title,
      category: c.category,
      duration: c.duration,
      level: c.level,
      progress: 0,
      image: c.image || "https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=1000&q=80",
      resources: c.lessons.length,
      quizQuestions: c.quizQuestions.length,
      recommendedFor: c.departments.map((d) => d.department.name)
    }));

    res.json({ data });
  } catch (err) {
    next(err);
  }
};

export const createCourse: RequestHandler = async (req, res, next) => {
  try {
    const course = await prisma.course.create({
      data: {
        title: req.body.title || "New Training Course",
        category: req.body.category || "Service Excellence",
        duration: req.body.duration || "1h 30m",
        level: req.body.level || "Foundation",
        image: req.body.image || "https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=1000&q=80",
        description: req.body.description || "Luxury training course content."
      }
    });

    res.status(201).json({
      course: {
        id: course.id,
        title: course.title,
        category: course.category,
        duration: course.duration,
        level: course.level,
        progress: 0,
        image: course.image,
        resources: 0,
        quizQuestions: 0,
        recommendedFor: ["Rooms", "Guest Relations"]
      }
    });
  } catch (err) {
    next(err);
  }
};

export const listSurveys: RequestHandler = async (_req, res, next) => {
  try {
    const surveys = await prisma.survey.findMany({
      include: { questions: true, responses: true },
      orderBy: { createdAt: "desc" }
    });

    const data = surveys.map((s) => ({
      id: s.id,
      title: s.title,
      type: s.type,
      participation: Math.min(100, Math.round((s.responses.length / 10) * 100)),
      score: 85,
      closesAt: s.closesAt.toISOString().split("T")[0],
      responses: s.responses.length
    }));

    res.json({ data });
  } catch (err) {
    next(err);
  }
};

export const createSurvey: RequestHandler = async (req, res, next) => {
  try {
    const survey = await prisma.survey.create({
      data: {
        title: req.body.title || "New Employee Survey",
        type: req.body.type || "Pulse",
        closesAt: req.body.closesAt ? new Date(req.body.closesAt) : new Date(Date.now() + 14 * 86400000)
      }
    });

    res.status(201).json({
      survey: {
        id: survey.id,
        title: survey.title,
        type: survey.type,
        participation: 0,
        score: 85,
        closesAt: survey.closesAt.toISOString().split("T")[0],
        responses: 0
      }
    });
  } catch (err) {
    next(err);
  }
};

// Compatibility alias for callers of the former static endpoint.
// New clients should use /analytics/overview.
export const getAnalytics: RequestHandler = getAnalyticsOverview;

export const listNotifications: RequestHandler = async (req, res, next) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.json({ data: [] });
      return;
    }

    const notifications = await prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" }
    });

    res.json({ data: notifications });
  } catch (err) {
    next(err);
  }
};

export const markNotificationRead: RequestHandler = async (req, res, next) => {
  try {
    const { id } = idParams.parse(req.params);
    const updated = await prisma.notification.update({
      where: { id },
      data: { read: true }
    });

    res.json({ data: updated });
  } catch (err) {
    next(err);
  }
};

export const markAllNotificationsRead: RequestHandler = async (req, res, next) => {
  try {
    const userId = req.user?.id;
    if (userId) {
      await prisma.notification.updateMany({
        where: { userId },
        data: { read: true }
      });
    }

    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};

export const handleAiQuery: RequestHandler = async (req, res, next) => {
  try {
    const { action, prompt, context } = req.body;
    const answer = await generateAiResponse({ action: action || "chat", prompt: prompt || "How can Story AI help?", context });
    res.json({ answer });
  } catch (err) {
    next(err);
  }
};

export const globalSearch: RequestHandler = async (req, res, next) => {
  try {
    const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
    const user = req.user;
    if (!q) {
      res.json({ employees: [], news: [], courses: [] });
      return;
    }

    const canSearchEmployees = user?.role === "DEPARTMENT_MANAGER" || user?.role === "HR_MANAGER" || user?.role === "ADMINISTRATOR";
    const employeeScope = user?.role === "DEPARTMENT_MANAGER"
      ? { department: { name: user.department } }
      : {};
    const courseScope = user?.role === "HR_MANAGER" || user?.role === "ADMINISTRATOR"
      ? {}
      : { status: "PUBLISHED" };

    const [employees, news, courses] = await Promise.all([
      canSearchEmployees ? prisma.employee.findMany({
        take: 5,
        where: {
          ...employeeScope,
          OR: [
            { name: { contains: q } },
            { email: { contains: q } },
            { title: { contains: q } }
          ]
        }
      }) : Promise.resolve([]),
      prisma.news.findMany({
        take: 5,
        where: {
          OR: [
            { title: { contains: q } },
            { body: { contains: q } }
          ]
        }
      }),
      prisma.course.findMany({
        take: 5,
        where: {
          ...courseScope,
          OR: [
            { title: { contains: q } },
            { description: { contains: q } }
          ]
        }
      })
    ]);

    res.json({ employees, news, courses });
  } catch (err) {
    next(err);
  }
};

export const listAuditLogs: RequestHandler = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt((req.query.page as string) || "1", 10));
    const limit = Math.min(200, Math.max(1, parseInt((req.query.limit as string) || "50", 10)));
    const skip = (page - 1) * limit;
    const search = (req.query.search as string | undefined)?.trim() || undefined;
    const action = (req.query.action as string | undefined)?.trim() || undefined;

    const where: any = {};
    if (action) where.action = action;
    if (search) {
      where.OR = [
        { action: { contains: search, mode: "insensitive" } },
        { resource: { contains: search, mode: "insensitive" } },
        { details: { contains: search, mode: "insensitive" } },
        { user: { employee: { name: { contains: search, mode: "insensitive" } } } }
      ];
    }

    const [total, logs] = await prisma.$transaction([
      prisma.auditLog.count({ where }),
      prisma.auditLog.findMany({
        where,
        include: { user: { include: { employee: true } } },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit
      })
    ]);

    const data = logs.map((log) => ({
      id: log.id,
      user: log.user?.employee?.name || log.userId || "System",
      action: log.action,
      resource: log.resource,
      details: log.details || "",
      ipAddress: log.ipAddress || "127.0.0.1",
      createdAt: log.createdAt.toISOString()
    }));

    res.json({
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (err) {
    next(err);
  }
};

export const getAiSettings: RequestHandler = async (_req, res, next) => {
  try {
    let settings = await prisma.aiSettings.findUnique({ where: { id: "default" } });
    if (!settings) {
      settings = await prisma.aiSettings.create({ data: { id: "default" } });
    }
    res.json(settings);
  } catch (err) {
    next(err);
  }
};

export const updateAiSettings: RequestHandler = async (req, res, next) => {
  try {
    const settings = await prisma.aiSettings.upsert({
      where: { id: "default" },
      create: { ...req.body, id: "default" },
      update: req.body
    });
    res.json(settings);
  } catch (err) {
    next(err);
  }
};
