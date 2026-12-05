import { Router, type RequestHandler } from "express";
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

export const createFeatureRoutes = (authenticateMiddleware: RequestHandler = authenticate) => {
  const router = Router();
  router.use(authenticateMiddleware);

// Notifications
  router.get("/notifications", listNotifications);
  router.get("/notifications/unread-count", getUnreadCount);
  router.patch("/notifications/read-all", markAllNotificationsRead);
  router.delete("/notifications/clear-all", clearAllNotifications);
  router.patch("/notifications/:id/read", markNotificationRead);
  router.delete("/notifications/:id", deleteNotification);

// File Uploads
  router.post("/upload", upload.single("file"), handleFileUpload);
  router.get("/uploads", listFileUploads);
  router.delete("/uploads/:id", deleteFileUpload);

  return router;
};

export const featureRoutes = createFeatureRoutes();
