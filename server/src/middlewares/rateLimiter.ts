import type { Request, Response, NextFunction } from "express";
import { createHmac } from "node:crypto";
import { Redis } from "@upstash/redis";
import { env } from "../config/env.js";
import { ApiError } from "./error.js";

const createLimiter = (maxRequests = 1000, windowMs = 15 * 60 * 1000, message = "Too many requests, please try again later.") => {
  const requestCounts = new Map<string, { count: number; resetTime: number }>();

  return (req: Request, res: Response, next: NextFunction) => {
    const ip = req.ip || req.socket.remoteAddress || "127.0.0.1";
    const now = Date.now();
    const record = requestCounts.get(ip);

    if (!record || now > record.resetTime) {
      requestCounts.set(ip, { count: 1, resetTime: now + windowMs });
      return next();
    }

    if (record.count >= maxRequests) {
      return res.status(429).json({ message });
    }

    record.count += 1;
    next();
  };
};

export const rateLimiter = (maxRequests = 1000, windowMs = 15 * 60 * 1000) =>
  createLimiter(maxRequests, windowMs, "Too many requests from this IP, please try again after 15 minutes.");

export const authRateLimiter = createLimiter(
  30,
  15 * 60 * 1000,
  "Too many authentication attempts from this IP, please try again after 15 minutes."
);

const PASSWORD_RESET_WINDOW_MS = 15 * 60 * 1000;
const PASSWORD_RESET_REQUEST_LIMIT = 30;
const PASSWORD_RESET_ATTEMPT_LIMIT = 10;
const passwordResetMessage = "Too many password reset attempts from this IP, please try again after 15 minutes.";

export const sharedRateLimitIncrementScript = `
local count = redis.call("INCR", KEYS[1])
local ttl = redis.call("PTTL", KEYS[1])
if count == 1 or ttl < 0 then
  redis.call("PEXPIRE", KEYS[1], ARGV[1])
end
return count
`;

export type SharedRateLimitStore = {
  increment(key: string, windowMs: number): Promise<number>;
};

let redisClient: Redis | undefined;

const getRedisClient = (): Redis => {
  if (!env.UPSTASH_REDIS_REST_URL || !env.UPSTASH_REDIS_REST_TOKEN) {
    throw new Error("Shared rate-limit store is not configured");
  }

  redisClient ??= new Redis({
    url: env.UPSTASH_REDIS_REST_URL,
    token: env.UPSTASH_REDIS_REST_TOKEN
  });
  return redisClient;
};

const upstashStore: SharedRateLimitStore = {
  async increment(key, windowMs) {
    const value = await getRedisClient().eval<[number], number>(sharedRateLimitIncrementScript, [key], [windowMs]);
    if (!Number.isSafeInteger(value) || value < 1) {
      throw new Error("Shared rate-limit store returned an invalid counter");
    }
    return value;
  }
};

export const createSharedRateLimiter = (
  scope: string,
  maxRequests: number,
  windowMs: number,
  store: SharedRateLimitStore = upstashStore
) => async (req: Request, res: Response, next: NextFunction) => {
  try {
    const ip = req.ip || req.socket.remoteAddress;
    if (!ip) throw new Error("Request source IP is unavailable");

    // Hash the source IP so Redis keys do not store raw network identifiers.
    // req.ip retains Express's existing trusted-proxy behavior for this app.
    const sourceId = createHmac("sha256", env.JWT_SECRET).update(ip).digest("hex");
    const key = `story-connect:rate-limit:password-reset:${scope}:${sourceId}`;
    const count = await store.increment(key, windowMs);

    if (count > maxRequests) {
      res.status(429).json({ message: passwordResetMessage });
      return;
    }

    next();
  } catch (err) {
    console.error("RATE_LIMITER_ERROR", err);
    // Never expose provider errors or fall back to per-process state.
    next(new ApiError(503, "Password reset is temporarily unavailable."));
  }
};

// Keep reset requests and verification guesses as separate shared controls.
export const passwordResetRequestRateLimiter = createSharedRateLimiter(
  "request",
  PASSWORD_RESET_REQUEST_LIMIT,
  PASSWORD_RESET_WINDOW_MS
);

export const passwordResetRateLimiter = createSharedRateLimiter(
  "verification",
  PASSWORD_RESET_ATTEMPT_LIMIT,
  PASSWORD_RESET_WINDOW_MS
);

