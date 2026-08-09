import type { RequestHandler } from "express";
import { z } from "zod";
import { demoRepository } from "../services/demoRepository.js";
import { generateAiResponse } from "../services/aiService.js";
import { processFileUpload } from "../services/uploadService.js";
import { ApiError } from "../middlewares/error.js";

export const idParams = z.object({ id: z.string().min(1) });

export const getDashboard: RequestHandler = (_req, res) => {
  res.json(demoRepository.dashboard());
};

export const listEmployees: RequestHandler = (req, res) => {
  const department = typeof req.query.department === "string" ? req.query.department : undefined;
  const search = typeof req.query.search === "string" ? req.query.search.toLowerCase() : "";
  const data = demoRepository
    .employees()
    .filter((employee) => !department || employee.department === department)
    .filter((employee) => !search || `${employee.name} ${employee.title} ${employee.email}`.toLowerCase().includes(search));

  res.json({ data });
};

export const getEmployee: RequestHandler = (req, res, next) => {
  const { id } = idParams.parse(req.params);
  const employee = demoRepository.employee(id);

  if (!employee) {
    next(new ApiError(404, "Employee not found"));
    return;
  }

  res.json({
    employee,
    recognitions: demoRepository.recognitions().filter((item) => item.to === employee.name || item.from === employee.name),
    recommendedCourses: demoRepository.courses().filter((course) => course.recommendedFor.includes(employee.department as any))
  });
};

export const createEmployee: RequestHandler = (req, res) => {
  const newEmp = {
    id: `emp-${Date.now()}`,
    name: req.body.name || "New Hospitality Staff",
    email: req.body.email || `employee-${Date.now()}@hotels-story.com`,
    role: req.body.role || "EMPLOYEE",
    department: req.body.department || "Rooms",
    title: req.body.title || "Frontline Associate",
    location: req.body.location || "Hotel Story Le Carrousel",
    avatar: req.body.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&q=80",
    satisfaction: 85,
    trainingCompletion: 80,
    recognitionScore: 78,
    skills: req.body.skills || ["Customer Service", "Luxury Etiquette"],
    careerGoal: req.body.careerGoal || "Advance in Department",
    startDate: new Date().toISOString().split("T")[0],
    risk: "Low"
  };
  demoRepository.addEmployee(newEmp);
  res.status(201).json({ employee: newEmp });
};

export const updateEmployee: RequestHandler = (req, res, next) => {
  const { id } = idParams.parse(req.params);
  const updated = demoRepository.updateEmployee(id, req.body);
  if (!updated) {
    next(new ApiError(404, "Employee not found"));
    return;
  }
  res.json({ employee: updated });
};

export const deleteEmployee: RequestHandler = (req, res) => {
  const { id } = idParams.parse(req.params);
  demoRepository.deleteEmployee(id);
  res.status(204).send();
};

export const listNews: RequestHandler = (_req, res) => res.json({ data: demoRepository.news() });
export const createNews: RequestHandler = (req, res) => {
  const item = {
    id: `news-${Date.now()}`,
    title: req.body.title || "New Hotel Announcement",
    category: req.body.category || "Announcement",
    excerpt: req.body.excerpt || "Updates for luxury hospitality team members.",
    body: req.body.body || "Detailed announcement content...",
    image: req.body.image || "https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?auto=format&fit=crop&w=1200&q=80",
    author: req.body.author || "Executive Management",
    pinned: Boolean(req.body.pinned),
    likes: 0,
    comments: 0,
    publishedAt: new Date().toISOString().split("T")[0]
  };
  demoRepository.addNews(item);
  res.status(201).json({ item });
};
export const likeNews: RequestHandler = (req, res) => {
  const { id } = idParams.parse(req.params);
  const item = demoRepository.likeNews(id);
  res.json({ item });
};

export const listRecognitions: RequestHandler = (_req, res) => res.json({ data: demoRepository.recognitions() });
export const createRecognition: RequestHandler = (req, res) => {
  const item = {
    id: `rec-${Date.now()}`,
    from: req.body.from || "Colleague",
    to: req.body.to || "Colleague",
    badge: req.body.badge || "Service Star",
    category: req.body.category || "Guest Delight",
    message: req.body.message || "Thank you for outstanding luxury service!",
    reactions: 1,
    comments: 0,
    createdAt: new Date().toISOString().split("T")[0]
  };
  demoRepository.addRecognition(item);
  res.status(201).json({ item });
};

export const listCourses: RequestHandler = (_req, res) => res.json({ data: demoRepository.courses() });
export const createCourse: RequestHandler = (req, res) => {
  const item = {
    id: `course-${Date.now()}`,
    title: req.body.title || "New Training Course",
    category: req.body.category || "Service Excellence",
    duration: req.body.duration || "1h 30m",
    level: req.body.level || "Foundation",
    progress: 0,
    image: req.body.image || "https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=1000&q=80",
    resources: 4,
    quizQuestions: 8,
    recommendedFor: req.body.recommendedFor || ["Guest Relations", "Rooms"]
  };
  demoRepository.addCourse(item);
  res.status(201).json({ course: item });
};

export const listSurveys: RequestHandler = (_req, res) => res.json({ data: demoRepository.surveys() });
export const createSurvey: RequestHandler = (req, res) => {
  const item = {
    id: `survey-${Date.now()}`,
    title: req.body.title || "New Employee Survey",
    type: req.body.type || "Pulse",
    participation: 0,
    score: 85,
    closesAt: req.body.closesAt || "2026-08-30",
    responses: 0
  };
  demoRepository.addSurvey(item);
  res.status(201).json({ survey: item });
};

export const getAnalytics: RequestHandler = (_req, res) => res.json(demoRepository.analytics());

export const listNotifications: RequestHandler = (_req, res) => res.json({ data: demoRepository.notifications() });
export const markNotificationRead: RequestHandler = (req, res) => {
  const { id } = idParams.parse(req.params);
  const data = demoRepository.markNotificationRead(id);
  res.json({ data });
};
export const markAllNotificationsRead: RequestHandler = (_req, res) => {
  const data = demoRepository.markAllNotificationsRead();
  res.json({ data });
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

export const handleFileUpload: RequestHandler = async (req, res, next) => {
  try {
    const reqAny = req as any;
    const file = reqAny.file || { originalname: req.body.fileName || "document.pdf", mimetype: req.body.fileType || "application/pdf" };
    const result = await processFileUpload(file);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
};

export const globalSearch: RequestHandler = (req, res) => {
  const q = typeof req.query.q === "string" ? req.query.q : "";
  res.json(demoRepository.globalSearch(q));
};

export const listAuditLogs: RequestHandler = (_req, res) => res.json({ data: demoRepository.auditLogs() });
export const getAiSettings: RequestHandler = (_req, res) => res.json(demoRepository.aiSettings());
export const updateAiSettings: RequestHandler = (req, res) => res.json(demoRepository.updateAiSettings(req.body));
