import cors from "cors";
import express from "express";
import helmet from "helmet";
import morgan from "morgan";
import { env } from "./config/env.js";
import { authenticate } from "./middlewares/auth.js";
import { errorHandler, notFound } from "./middlewares/error.js";
import { rateLimiter } from "./middlewares/rateLimiter.js";
import { authRoutes } from "./routes/authRoutes.js";
import { moduleRoutes } from "./routes/moduleRoutes.js";
import { aiRoutes } from "./routes/aiRoutes.js";
import { aiAnalyticsRoutes } from "./routes/aiAnalytics.routes.js";
import { featureRoutes } from "./routes/feature.routes.js";

import { profileRoutes } from "./routes/profileRoutes.js";

import { prisma } from "./database/prismaClient.js";

type CreateAppOptions = {
  configureStatic?: (app: express.Express) => void;
};

export const createApp = ({ configureStatic }: CreateAppOptions = {}) => {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: env.CLIENT_ORIGIN || "*", credentials: true }));
  app.use(express.json({ limit: "5mb" }));
  app.use(morgan(env.NODE_ENV === "production" ? "combined" : "dev"));
  app.use(rateLimiter(1000, 15 * 60 * 1000));

  app.get("/health", (_req, res) => {
    res.json({ status: "ok", service: "story-connect-api", timestamp: new Date().toISOString() });
  });

  app.get("/health/ready", async (_req, res) => {
    try {
      await prisma.user.findFirst({ select: { id: true } });
      res.json({ status: "ready", service: "story-connect-api", database: "connected", timestamp: new Date().toISOString() });
    } catch {
      res.status(503).json({ status: "unhealthy", service: "story-connect-api", database: "disconnected", timestamp: new Date().toISOString() });
    }
  });

  app.use("/api/auth", authRoutes);
  app.use("/api/profile", profileRoutes);
  app.use("/api/ai/conversations", aiRoutes);
  app.use("/api/admin/ai/analytics", aiAnalyticsRoutes);
  app.use("/api", featureRoutes);
  app.use("/api", authenticate, moduleRoutes);

  configureStatic?.(app);

  app.use(notFound);
  app.use(errorHandler);

  return app;
};

export const app = createApp();
