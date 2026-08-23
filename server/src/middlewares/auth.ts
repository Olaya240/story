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

import { prisma } from "../database/prismaClient.js";

export const signToken = (user: AuthUser) =>
  jwt.sign({ sub: user.id, role: user.role }, env.JWT_SECRET, { expiresIn: "12h" });

export const findAuthUserById = async (employeeId: string): Promise<AuthUser> => {
  const dbUser = await prisma.user.findUnique({
    where: { employeeId },
    include: { employee: { include: { department: true } } }
  });

  if (dbUser && dbUser.employee) {
    return {
      id: dbUser.employee.id,
      name: dbUser.employee.name,
      email: dbUser.employee.email,
      role: dbUser.role as Role,
      department: dbUser.employee.department.name as any,
      title: dbUser.employee.title,
      avatar: dbUser.employee.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&q=80"
    };
  }

  const emp = await prisma.employee.findUnique({
    where: { id: employeeId },
    include: { department: true, user: true }
  });

  if (!emp) {
    throw new ApiError(401, "Authenticated user no longer exists");
  }

  return {
    id: emp.id,
    name: emp.name,
    email: emp.email,
    role: (emp.user?.role || "EMPLOYEE") as Role,
    department: emp.department.name as any,
    title: emp.title,
    avatar: emp.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&q=80"
  };
};

export const authenticate = async (req: Request, _res: Response, next: NextFunction) => {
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
    req.user = await findAuthUserById(decoded.sub);
    next();
  } catch (err) {
    next(err instanceof ApiError ? err : new ApiError(401, "Invalid or expired authentication token"));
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

