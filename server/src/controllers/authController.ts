import { randomInt } from "node:crypto";
import bcrypt from "bcryptjs";
import nodemailer from "nodemailer";
import type { RequestHandler } from "express";
import { z } from "zod";
import { prisma } from "../database/prismaClient.js";
import { claimPasswordResetToken } from "../database/passwordResetClaim.js";
import { env } from "../config/env.js";
import { signToken, findAuthUserById } from "../middlewares/auth.js";
import { ApiError } from "../middlewares/error.js";
import { createForgotPasswordHandler, createResetPasswordHandler, type PasswordResetDatabase, type PasswordResetDependencies } from "./passwordResetController.js";
export { forgotPasswordSchema, resetPasswordSchema } from "./passwordResetController.js";

export const loginSchema = z.object({ email: z.string().email(), password: z.string().min(1) });
export const registerSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Valid email required"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  departmentName: z.string().optional(), title: z.string().optional()
});
export const register: RequestHandler = async (req, res, next) => {
  try {
    const { name, email, password, departmentName, title } = registerSchema.parse(req.body);
    const existingUser = await prisma.user.findFirst({ where: { email } });
    if (existingUser) { next(new ApiError(409, "An account with this email address already exists.")); return; }
    let dept = await prisma.department.findFirst({ where: departmentName ? { name: departmentName } : undefined });
    if (!dept) dept = await prisma.department.findFirst();
    if (!dept) dept = await prisma.department.create({ data: { name: "General Operations", code: "GEN" } });
    const passwordHash = await bcrypt.hash(password, 10);
    const result = await prisma.$transaction(async (tx) => {
      const employee = await tx.employee.create({ data: {
        name, email, title: title || "Hospitality Associate", departmentId: dept!.id,
        location: "Hotel Story Flagship", avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&q=80",
        status: "Active", satisfaction: 85, trainingCompletion: 0, recognitionScore: 100
      }});
      const user = await tx.user.create({ data: { email, passwordHash, role: "EMPLOYEE", employeeId: employee.id } });
      await tx.auditLog.create({ data: { action: "REGISTER", resource: "User", details: `User ${email} registered self-service account`, userId: user.id } });
      return { employee, user };
    });
    const authUser = await findAuthUserById(result.employee.id);
    res.status(201).json({ user: authUser, token: await signToken(authUser) });
  } catch (err) { next(err); }
};

export const login: RequestHandler = async (req, res, next) => {
  try {
    const { email, password } = loginSchema.parse(req.body);
    const user = await prisma.user.findFirst({ where: { email }, include: { employee: { include: { department: true } } } });
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) { next(new ApiError(401, "Invalid email or password")); return; }
    const authUser = await findAuthUserById(user.employeeId);
    const token = await signToken(authUser);
    await prisma.auditLog.create({ data: { action: "LOGIN", resource: "User", details: `User ${user.email} logged in successfully`, userId: user.id } });
    res.json({ user: authUser, token });
  } catch (err) { next(err); }
};

export const me: RequestHandler = (req, res) => { res.json({ user: req.user }); };
export const logout: RequestHandler = async (req, res, next) => {
  try {
    if (!req.user) throw new ApiError(401, "Authentication token is required");
    await prisma.$executeRaw`UPDATE "User" SET "tokenVersion" = "tokenVersion" + 1 WHERE "employeeId" = ${req.user.id}`;
    res.status(204).end();
  } catch (err) { next(err); }
};

const passwordResetDatabase: PasswordResetDatabase = {
  findUserByEmail: async (email) => {
    const user = await prisma.user.findFirst({ where: { email }, select: { id: true } });
    return user ? { id: user.id } : null;
  },
  deleteUnusedTokens: async (userId) => {
    await prisma.passwordResetToken.deleteMany({ where: { userId, usedAt: null } });
  },
  createToken: async (data) => {
    const token = await prisma.passwordResetToken.create({ data, select: { id: true } });
    return { id: token.id };
  },
  deleteToken: async (id) => {
    await prisma.passwordResetToken.delete({ where: { id } });
  },
  findTokenByHash: async (tokenHash) => {
    const token = await prisma.passwordResetToken.findUnique({
      where: { tokenHash },
      select: { id: true, userId: true, usedAt: true, expiresAt: true }
    });
    return token;
  },
  transaction: (callback) => prisma.$transaction((tx) => callback({
    claimToken: (tokenId) => claimPasswordResetToken(tx, tokenId),
    updatePassword: async (userId, passwordHash) => {
      await tx.user.update({ where: { id: userId }, data: { passwordHash, tokenVersion: { increment: 1 } } });
    },
    writeAuditLog: async (userId) => {
      await tx.auditLog.create({ data: { action: "PASSWORD_RESET", resource: "User", details: "User reset password successfully", userId } });
    }
  }))
};

const productionPasswordResetDependencies: PasswordResetDependencies = {
  database: passwordResetDatabase,
  env,
  randomInt,
  createTransport: (options) => nodemailer.createTransport(options),
  hashPassword: (password, rounds) => bcrypt.hash(password, rounds)
};

export const forgotPassword = createForgotPasswordHandler(productionPasswordResetDependencies);
export const resetPassword = createResetPasswordHandler(productionPasswordResetDependencies);
