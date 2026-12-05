import cors from "cors";
import express, { type RequestHandler } from "express";
import helmet from "helmet";
import morgan from "morgan";
import { env, assertProductionEnvironment } from "./config/env.js";
import { authenticate } from "./middlewares/auth.js";
import { ApiError, errorHandler, notFound } from "./middlewares/error.js";
import { rateLimiter } from "./middlewares/rateLimiter.js";
import { authRoutes } from "./routes/authRoutes.js";
import { moduleRoutes } from "./routes/moduleRoutes.js";
import { aiRoutes } from "./routes/aiRoutes.js";
import { aiAnalyticsRoutes } from "./routes/aiAnalytics.routes.js";
import { createFeatureRoutes, featureRoutes } from "./routes/feature.routes.js";

import { profileRoutes } from "./routes/profileRoutes.js";

import { prisma } from "./database/prismaClient.js";

type CreateAppOptions = {
  configureStatic?: (app: express.Express) => void;
  /** Test-only substitutes; rejected when the app environment is production. */
  readinessChecks?: {
    queryDatabase: () => Promise<unknown>;
    countUsers: () => Promise<number>;
    findEmployee: () => Promise<unknown>;
  };
  testAuthenticator?: RequestHandler;
};

type ReadinessDatabase = {
  $queryRaw: (query: TemplateStringsArray, ...values: unknown[]) => Promise<unknown>;
  user: { count: () => Promise<number> };
  employee: { findFirst: (args: { select: { id: true } }) => Promise<unknown> };
};

export const createPrismaReadinessChecks = (database: ReadinessDatabase) => ({
  queryDatabase: () => database.$queryRaw`SELECT 1`,
  countUsers: () => database.user.count(),
  findEmployee: () => database.employee.findFirst({ select: { id: true } })
});

export const createApp = ({ configureStatic, readinessChecks, testAuthenticator }: CreateAppOptions = {}) => {
  if (env.NODE_ENV === "production" && (readinessChecks || testAuthenticator)) {
    throw new Error("Test-only app dependencies cannot be configured in production");
  }

  const app = express();

  // In production, halt startup immediately if mandatory Upstash Redis or SMTP configuration is missing or invalid.
  if (env.NODE_ENV === "production") {
    assertProductionEnvironment();
  }

  // Trust exactly one reverse-proxy hop.
  //
  // Vercel Serverless Functions are always reached through Vercel Edge, which
  // prepends exactly one X-Forwarded-For entry containing the real client IP.
  // Setting trust proxy to 1 tells Express to trust only the rightmost hop in
  // X-Forwarded-For, which is the one injected by Vercel Edge — making req.ip
  // the actual client address rather than the edge node's address.
  //
  // A value of 1 (rather than true) is intentional.  In the Vercel deployment,
  // Vercel Edge overwrites any client-supplied X-Forwarded-For header with the
  // verified TCP connection IP before the Serverless Function receives the
  // request.  Express then uses that single Vercel-written entry as req.ip.
  // IP spoofing prevention therefore depends on both guarantees together:
  //   1. Vercel Edge overwrites (not appends to) the client-supplied XFF; and
  //   2. trust proxy = 1 causes Express to use exactly that one written entry.
  // Using trust proxy = 1 alone, without a trusted upstream proxy that
  // overwrites XFF, would not prevent a client from choosing its own req.ip.
  //
  // When no X-Forwarded-For header is present (local development, Docker
  // Compose) Express falls back to the raw socket address, so this setting
  // does not change behaviour in those environments.  However, any deployment
  // that accepts attacker-controlled HTTP traffic without a trusted upstream
  // proxy overwriting X-Forwarded-For would be vulnerable to IP spoofing with
  // this setting active: a single forged XFF entry would become req.ip.  That
  // risk does not apply to the intended Vercel deployment (see above).
  app.set("trust proxy", 1);

  const configuredOrigins = env.CLIENT_ORIGIN
    ? env.CLIENT_ORIGIN.split(",").map((o) => o.trim())
    : ["http://localhost:5173"];
  if (configuredOrigins.some((origin) => origin === "*" || !/^https?:\/\/[^/]+$/.test(origin))) {
    throw new Error("CLIENT_ORIGIN must contain only explicit HTTP(S) origins; wildcards and URL paths are not allowed.");
  }
  const allowedOrigins = env.NODE_ENV === "production"
    ? configuredOrigins
    : [...configuredOrigins, "http://localhost:5173", "http://localhost:4173", "http://127.0.0.1:5173"];

  app.use(helmet());
  app.use(
    cors({
      origin: (origin, callback) => {
        // Allow requests with no origin (mobile apps, curl, server-to-server, health checks)
        if (!origin) return callback(null, true);
        if (allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new ApiError(403, "Origin is not allowed"));
      },
      credentials: true,
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"]
    })
  );
  app.use(express.json({ limit: "5mb" }));
  app.use(morgan(env.NODE_ENV === "production" ? "combined" : "dev"));
  app.use(rateLimiter(1000, 15 * 60 * 1000));
  const readiness = readinessChecks ?? createPrismaReadinessChecks(prisma);

  app.get(["/health", "/api/health"], (_req, res) => {
    res.json({ status: "ok", service: "story-connect-api", timestamp: new Date().toISOString() });
  });

  app.get(["/health/ready", "/api/health/ready"], async (_req, res) => {
    try {
      await readiness.queryDatabase();
      const userCount = await readiness.countUsers();
      // User queries can succeed on a partially provisioned database. Employee
      // is the minimum additional table required by the app's identity model.
      await readiness.findEmployee();
      res.json({
        status: "ready",
        service: "story-connect-api",
        database: "connected",
        users: userCount,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      // Keep client responses free of connection strings and provider details,
      // but log the safe failure message so deployment logs identify the cause.
      console.error("READINESS_DATABASE_ERROR", error instanceof Error ? error.message : error);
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
  app.use(["/api", "/"], testAuthenticator ? createFeatureRoutes(testAuthenticator) : featureRoutes);
  app.use(["/api", "/"], testAuthenticator ?? authenticate, moduleRoutes);

  configureStatic?.(app);

  app.use(notFound);
  app.use(errorHandler);

  return app;
};

export const app = createApp();
