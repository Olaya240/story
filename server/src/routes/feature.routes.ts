import { Router } from "express";
import { authenticate } from "../middlewares/auth.js";
import {
  listNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  deleteNotification,
  clearAllNotifications,
  getUnreadCount
} from "../controllers/notification.controller.js";
import {
  handleFileUpload,
  listFileUploads,
  deleteFileUpload,
  upload
} from "../controllers/upload.controller.js";

export const featureRoutes = Router();
featureRoutes.use(authenticate);

// Notifications
featureRoutes.get("/notifications", listNotifications);
featureRoutes.get("/notifications/unread-count", getUnreadCount);
featureRoutes.patch("/notifications/read-all", markAllNotificationsRead);
featureRoutes.delete("/notifications/clear-all", clearAllNotifications);
featureRoutes.patch("/notifications/:id/read", markNotificationRead);
featureRoutes.delete("/notifications/:id", deleteNotification);

// File Uploads
featureRoutes.post("/upload", upload.single("file"), handleFileUpload);
featureRoutes.get("/uploads", listFileUploads);
featureRoutes.delete("/uploads/:id", deleteFileUpload);
