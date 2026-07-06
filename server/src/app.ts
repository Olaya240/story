import cors from "cors";
import express from "express";
import helmet from "helmet";
import morgan from "morgan";
import { env } from "./config/env.js";
import { authenticate } from "./middlewares/auth.js";
import { errorHandler, notFound } from "./middlewares/error.js";
import { authRoutes } from "./routes/authRoutes.js";
import { moduleRoutes } from "./routes/moduleRoutes.js";

type CreateAppOptions = {
  configureStatic?: (app: express.Express) => void;
};

export const createApp = ({ configureStatic }: CreateAppOptions = {}) => {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: env.CLIENT_ORIGIN, credentials: true }));
  app.use(express.json({ limit: "1mb" }));
  app.use(morgan(env.NODE_ENV === "production" ? "combined" : "dev"));

  app.get("/health", (_req, res) => {
    res.json({ status: "ok", service: "story-connect-api" });
  });

  app.use("/api/auth", authRoutes);
  app.use("/api", authenticate, moduleRoutes);
  configureStatic?.(app);
  app.use(notFound);
  app.use(errorHandler);

  return app;
};

export const app = createApp();
