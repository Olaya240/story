import express from "express";
import { createServer } from "node:http";
import { createSharedRateLimiter, passwordResetRateLimiter, passwordResetRequestRateLimiter, passwordResetAccountRateLimiter, passwordResetRequestAccountRateLimiter } from "../middlewares/rateLimiter.js";
import { ApiError } from "../middlewares/error.js";
import { authRoutes } from "../routes/authRoutes.js";

const port = Number(process.env.PHASE19_TEST_INSTANCE_PORT);
if (!port) throw new Error("Test instance configuration is incomplete");

const app = express();
app.use(express.json());
app.get("/health", (_req, res) => res.sendStatus(200));
app.get("/test/ip", (req, res) => res.type("text").send(req.ip || req.socket.remoteAddress || ""));
app.post("/verification", passwordResetRateLimiter, (_req, res) => res.sendStatus(200));
app.post("/request", passwordResetRequestRateLimiter, (_req, res) => res.sendStatus(200));
app.post("/short-window", createSharedRateLimiter("short-window", 10, 250), (_req, res) => res.sendStatus(200));
app.post("/concurrent", createSharedRateLimiter("concurrent", 10, 900_000), (_req, res) => res.sendStatus(200));
// Exercise the production middleware with no Redis configuration: it must fail closed.
app.post("/production-missing-store", passwordResetRateLimiter, (_req, res) => res.sendStatus(200));
// Account-level limiter test route: applies the account limiter keyed on req.body.email.
app.post("/account-verification", passwordResetAccountRateLimiter, (_req, res) => res.sendStatus(200));
app.post("/account-request", passwordResetRequestAccountRateLimiter, (_req, res) => res.sendStatus(200));
app.use("/api/auth", authRoutes);
app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (error instanceof ApiError) {
    res.status(error.statusCode).json({ message: error.message });
    return;
  }
  res.status(500).json({ message: "Unexpected server error" });
});

const server = createServer(app);
server.listen(port, "127.0.0.1");
