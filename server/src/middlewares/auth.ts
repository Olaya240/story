import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import type { AuthUser, Role } from "@story/shared";
import { employees } from "@story/shared";
import { env } from "../config/env.js";
import { ApiError } from "./error.js";

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export const signToken = (user: AuthUser) =>
  jwt.sign({ sub: user.id, role: user.role }, env.JWT_SECRET, { expiresIn: "12h" });

export const toAuthUser = (employeeId: string): AuthUser => {
  const employee = employees.find((item) => item.id === employeeId);
  if (!employee) {
    throw new ApiError(401, "Authenticated user no longer exists");
  }

  return {
    id: employee.id,
    name: employee.name,
    email: employee.email,
    role: employee.role,
    department: employee.department,
    title: employee.title,
    avatar: employee.avatar
  };
};

export const authenticate = (req: Request, _res: Response, next: NextFunction) => {
  const header = req.headers.authorization;
  const token = header?.startsWith("Bearer ") ? header.slice(7) : undefined;

  if (!token) {
    next(new ApiError(401, "Authentication token is required"));
    return;
  }

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET);
    if (typeof decoded !== "object" || !decoded.sub || typeof decoded.sub !== "string") {
      throw new ApiError(401, "Invalid authentication token");
    }
    req.user = toAuthUser(decoded.sub);
    next();
  } catch {
    next(new ApiError(401, "Invalid or expired authentication token"));
  }
};

export const authorize =
  (...roles: Role[]) =>
  (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      next(new ApiError(401, "Authentication is required"));
      return;
    }

    if (!roles.includes(req.user.role)) {
      next(new ApiError(403, "You do not have permission to perform this action"));
      return;
    }

    next();
  };

