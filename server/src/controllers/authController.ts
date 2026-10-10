import { createHmac, randomInt } from "node:crypto";
import bcrypt from "bcryptjs";
import nodemailer from "nodemailer";
import type { RequestHandler } from "express";
import { z } from "zod";
import { prisma } from "../database/prismaClient.js";
import { env } from "../config/env.js";
import { signToken, findAuthUserById } from "../middlewares/auth.js";
import { ApiError } from "../middlewares/error.js";

export const loginSchema = z.object({ email: z.string().email(), password: z.string().min(1) });
export const registerSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Valid email required"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  departmentName: z.string().optional(), title: z.string().optional()
});
export const forgotPasswordSchema = z.object({ email: z.string().email() });
export const resetPasswordSchema = z.object({
  token: z.string().min(6, "Reset code must be at least 6 characters"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  email: z.string().email("Valid email required")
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

const GENERIC_RESET_MESSAGE = "If an account exists for that email, password reset instructions will be sent.";
const resetCodeHash = (code: string) => createHmac("sha256", env.JWT_SECRET).update(code).digest("hex");
const mailReady = () => Boolean(env.SMTP_HOST && env.SMTP_PORT && env.SMTP_FROM);

export const forgotPassword: RequestHandler = async (req, res, next) => {
  try {
    const { email } = forgotPasswordSchema.parse(req.body);
    // Do not return success when delivery is not configured. Keep the same generic
    // response for known and unknown addresses so account existence is not exposed.
    if (!mailReady()) { res.status(503).json({ message: GENERIC_RESET_MESSAGE }); return; }
    const user = await prisma.user.findFirst({ where: { email } });
    if (user) {
      const code = randomInt(100_000, 1_000_000).toString();
      const tokenHash = resetCodeHash(code);
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000);
      await prisma.passwordResetToken.deleteMany({ where: { userId: user.id, usedAt: null } });
      const token = await prisma.passwordResetToken.create({ data: { tokenHash, userId: user.id, expiresAt } });
      try {
        const transport = nodemailer.createTransport({
          host: env.SMTP_HOST!, port: env.SMTP_PORT!, secure: env.SMTP_SECURE,
          ...(env.SMTP_USER && env.SMTP_PASSWORD ? { auth: { user: env.SMTP_USER, pass: env.SMTP_PASSWORD } } : {})
        });
        await transport.sendMail({
          from: env.SMTP_FROM!, to: email, subject: "Password reset code",
          text: `Your password reset code is ${code}. It expires in 15 minutes.`,
          html: `<p>Your password reset code is <strong>${code}</strong>.</p><p>It expires in 15 minutes.</p>`
        });
      } catch (mailError) {
        await prisma.passwordResetToken.delete({ where: { id: token.id } });
        const err = mailError as any;
        console.error("SMTP_DELIVERY_ERROR", {
          code: err?.code,
          responseCode: err?.responseCode,
          command: err?.command,
          response: err?.response
        });
        res.status(503).json({ message: GENERIC_RESET_MESSAGE });
        return;
      }
    }
    res.status(200).json({ message: GENERIC_RESET_MESSAGE });
  } catch (err) { next(err); }
};

export const resetPassword: RequestHandler = async (req, res, next) => {
  try {
    const { token, password } = resetPasswordSchema.parse(req.body);
    const tokenHash = resetCodeHash(token);
    const record = await prisma.passwordResetToken.findUnique({ where: { tokenHash } });
    if (!record || record.usedAt || record.expiresAt <= new Date()) {
      next(new ApiError(400, "Invalid or expired verification code. Please request a new code.")); return;
    }
    const passwordHash = await bcrypt.hash(password, 10);
    const result = await prisma.$transaction(async (tx) => {
      const claimed = await tx.$executeRaw`UPDATE "PasswordResetToken" SET "usedAt" = CURRENT_TIMESTAMP WHERE "id" = ${record.id} AND "usedAt" IS NULL AND "expiresAt" > CURRENT_TIMESTAMP`;
      if (claimed !== 1) return false;
      await tx.user.update({ where: { id: record.userId }, data: { passwordHash, tokenVersion: { increment: 1 } } });
      await tx.auditLog.create({ data: { action: "PASSWORD_RESET", resource: "User", details: "User reset password successfully", userId: record.userId } });
      return true;
    });
    if (!result) { next(new ApiError(400, "Invalid or expired verification code. Please request a new code.")); return; }
    res.json({ message: "Password updated successfully. You can now sign in with your new credentials." });
  } catch (err) { next(err); }
};
