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
import { bootstrapProductionDatabase } from "./database/bootstrap.js";

type CreateAppOptions = {
  configureStatic?: (app: express.Express) => void;
};

export const createApp = ({ configureStatic }: CreateAppOptions = {}) => {
  const app = express();

  const allowedOrigins = env.CLIENT_ORIGIN
    ? env.CLIENT_ORIGIN.split(",").map((o) => o.trim())
    : ["http://localhost:5173"];

  app.use(helmet());
  app.use(
    cors({
      origin: (origin, callback) => {
        // Allow requests with no origin (mobile apps, curl, server-to-server, health checks)
        if (!origin) return callback(null, true);
        if (env.NODE_ENV !== "production") {
          return callback(null, true);
        }
        if (
          allowedOrigins.includes(origin) ||
          origin.endsWith(".vercel.app") ||
          origin.includes("localhost")
        ) {
          return callback(null, true);
        }
        return callback(new Error(`CORS policy violation: Origin ${origin} not allowed`));
      },
      credentials: true,
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"]
    })
  );
  app.use(express.json({ limit: "5mb" }));
  app.use(morgan(env.NODE_ENV === "production" ? "combined" : "dev"));
  app.use(rateLimiter(1000, 15 * 60 * 1000));

  app.get(["/health", "/api/health"], (_req, res) => {
    res.json({ status: "ok", service: "story-connect-api", timestamp: new Date().toISOString() });
  });

  app.get(["/health/ready", "/api/health/ready"], async (_req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      try {
        await bootstrapProductionDatabase();
      } catch (bootErr: any) {
        console.error("Bootstrap note:", bootErr?.message);
      }
      const userCount = await prisma.user.count();
      res.json({
        status: "ready",
        service: "story-connect-api",
        database: "connected",
        users: userCount,
        timestamp: new Date().toISOString()
      });
    } catch {
      res.status(503).json({
        status: "unhealthy",
        service: "story-connect-api",
        database: "disconnected",
        timestamp: new Date().toISOString()
      });
    }
  });

  app.use(["/api/auth", "/auth"], authRoutes);
  app.use(["/api/profile", "/profile"], profileRoutes);
  app.use(["/api/ai/conversations", "/ai/conversations"], aiRoutes);
  app.use(["/api/admin/ai/analytics", "/admin/ai/analytics"], aiAnalyticsRoutes);
  app.use(["/api", "/"], featureRoutes);
  app.use(["/api", "/"], authenticate, moduleRoutes);

  configureStatic?.(app);

  app.use(notFound);
  app.use(errorHandler);

  return app;
};

export const app = createApp();
