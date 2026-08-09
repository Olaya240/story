import { Router } from "express";
import { authenticate, authorize } from "../middlewares/auth.js";
import { 
  getAnalyticsOverview,
  getAgentUsage,
  getIntentDistribution,
  getRecentRequests
} from "../controllers/aiAnalytics.controller.js";

export const aiAnalyticsRoutes = Router();

aiAnalyticsRoutes.use(authenticate);
aiAnalyticsRoutes.use(authorize("ADMINISTRATOR", "HR_MANAGER"));

aiAnalyticsRoutes.get("/overview", getAnalyticsOverview);
aiAnalyticsRoutes.get("/agents", getAgentUsage);
aiAnalyticsRoutes.get("/intents", getIntentDistribution);
aiAnalyticsRoutes.get("/requests", getRecentRequests);
