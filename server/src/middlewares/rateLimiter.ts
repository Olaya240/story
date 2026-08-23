import type { Request, Response, NextFunction } from "express";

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

