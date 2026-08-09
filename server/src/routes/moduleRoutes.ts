import { Router } from "express";
import { z } from "zod";
import { authorize } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import {
  createCourse,
  createEmployee,
  createNews,
  createRecognition,
  createSurvey,
  deleteEmployee,
  getAiSettings,
  getAnalytics,
  getDashboard,
  getEmployee,
  globalSearch,
  handleAiQuery,
  handleFileUpload,
  idParams,
  likeNews,
  listAuditLogs,
  listCourses,
  listEmployees,
  listNews,
  listNotifications,
  listRecognitions,
  listSurveys,
  markAllNotificationsRead,
  markNotificationRead,
  updateAiSettings,
  updateEmployee
} from "../controllers/moduleController.js";

export const moduleRoutes = Router();

const entityBody = z.record(z.unknown()).refine((value) => Object.keys(value).length > 0, "Request body cannot be empty");
const managerRoles = ["ADMINISTRATOR", "HR_MANAGER", "DEPARTMENT_MANAGER"] as const;
const adminRoles = ["ADMINISTRATOR", "HR_MANAGER"] as const;

moduleRoutes.get("/dashboard", getDashboard);

moduleRoutes.get("/employees", listEmployees);
moduleRoutes.get("/employees/:id", validate({ params: idParams }), getEmployee);
moduleRoutes.post("/employees", authorize(...adminRoles), createEmployee);
moduleRoutes.patch("/employees/:id", authorize(...adminRoles), validate({ params: idParams }), updateEmployee);
moduleRoutes.delete("/employees/:id", authorize(...adminRoles), validate({ params: idParams }), deleteEmployee);

moduleRoutes.get("/news", listNews);
moduleRoutes.post("/news", authorize(...managerRoles), createNews);
moduleRoutes.post("/news/:id/like", validate({ params: idParams }), likeNews);

moduleRoutes.get("/recognitions", listRecognitions);
moduleRoutes.post("/recognitions", createRecognition);

moduleRoutes.get("/courses", listCourses);
moduleRoutes.post("/courses", authorize(...adminRoles), createCourse);

moduleRoutes.get("/surveys", listSurveys);
moduleRoutes.post("/surveys", authorize(...adminRoles), createSurvey);

moduleRoutes.get("/analytics", authorize(...managerRoles), getAnalytics);

moduleRoutes.get("/notifications", listNotifications);
moduleRoutes.patch("/notifications/read-all", markAllNotificationsRead);
moduleRoutes.patch("/notifications/:id/read", validate({ params: idParams }), markNotificationRead);

moduleRoutes.post("/ai/query", handleAiQuery);
moduleRoutes.post("/upload", handleFileUpload);
moduleRoutes.get("/search", globalSearch);

moduleRoutes.get("/admin/audit-logs", authorize(...adminRoles), listAuditLogs);
moduleRoutes.get("/admin/ai-settings", authorize(...adminRoles), getAiSettings);
moduleRoutes.patch("/admin/ai-settings", authorize(...adminRoles), updateAiSettings);
