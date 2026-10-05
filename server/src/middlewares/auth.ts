import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { randomUUID } from "node:crypto";
import type { AuthUser, Role } from "@story/shared";
import { env } from "../config/env.js";
import { ApiError } from "./error.js";

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
      authTokenId?: string;
    }
  }
}

import { prisma } from "../database/prismaClient.js";

export const signToken = async (user: AuthUser) => {
  const account = await prisma.$queryRaw<Array<{ tokenVersion: number }>>`SELECT "tokenVersion" FROM "User" WHERE "employeeId" = ${user.id}`;
  if (!account[0]) throw new ApiError(401, "Authenticated user no longer exists");
  return jwt.sign({ sub: user.id, role: user.role, ver: account[0].tokenVersion }, env.JWT_SECRET, { expiresIn: "12h", jwtid: randomUUID() });
};

export const findAuthUserById = async (employeeId: string): Promise<AuthUser> => {
  try {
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

    if (emp) {
      return {
        id: emp.id,
        name: emp.name,
        email: emp.email,
        role: (emp.user?.role || "EMPLOYEE") as Role,
        department: emp.department.name as any,
        title: emp.title,
        avatar: emp.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&q=80"
      };
    }
  } catch {
    // Authentication fails closed when the database cannot resolve the account.
  }

  throw new ApiError(401, "Authenticated user no longer exists");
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
    if (typeof decoded !== "object" || !decoded.sub || typeof decoded.sub !== "string" || !decoded.jti || !decoded.exp || typeof decoded.ver !== "number") {
      throw new ApiError(401, "Invalid authentication token");
    }
    const account = await prisma.$queryRaw<Array<{ tokenVersion: number }>>`SELECT "tokenVersion" FROM "User" WHERE "employeeId" = ${decoded.sub}`;
    if (!account[0] || account[0].tokenVersion !== decoded.ver) throw new ApiError(401, "Authentication token has been revoked");
    req.user = await findAuthUserById(decoded.sub);
    req.authTokenId = decoded.jti;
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

