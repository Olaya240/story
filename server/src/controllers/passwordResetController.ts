import { createHmac } from "node:crypto";
import type { RequestHandler } from "express";
import { z } from "zod";
import { ApiError } from "../middlewares/error.js";

export const forgotPasswordSchema = z.object({ email: z.string().email() });
export const resetPasswordSchema = z.object({
  token: z.string().min(6, "Reset code must be at least 6 characters"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  email: z.string().email("Valid email required")
});

export type PasswordResetRecord = {
  id: string;
  userId: string;
  usedAt: Date | null;
  expiresAt: Date;
};

export type PasswordResetTransaction = {
  claimToken(tokenId: string): Promise<number>;
  updatePassword(userId: string, passwordHash: string): Promise<void>;
  writeAuditLog(userId: string): Promise<void>;
};

export type PasswordResetDatabase = {
  findUserByEmail(email: string): Promise<{ id: string } | null>;
  deleteUnusedTokens(userId: string): Promise<void>;
  createToken(token: { tokenHash: string; userId: string; expiresAt: Date }): Promise<{ id: string }>;
  deleteToken(tokenId: string): Promise<void>;
  findTokenByHash(tokenHash: string): Promise<PasswordResetRecord | null>;
  transaction<T>(callback: (tx: PasswordResetTransaction) => Promise<T>): Promise<T>;
};

export type PasswordResetMail = {
  from: string;
  to: string;
  subject: string;
  text: string;
  html: string;
};

export type PasswordResetDependencies = {
  database: PasswordResetDatabase;
  env: {
    JWT_SECRET: string;
    SMTP_HOST?: string;
    SMTP_PORT?: number;
    SMTP_SECURE: boolean;
    SMTP_FROM?: string;
    SMTP_USER?: string;
    SMTP_PASSWORD?: string;
  };
  randomInt(min: number, max: number): number;
  createTransport(options: {
    host: string;
    port: number;
    secure: boolean;
    auth?: { user: string; pass: string };
  }): { sendMail(message: PasswordResetMail): Promise<unknown> };
  hashPassword(password: string, rounds: number): Promise<string>;
};

const GENERIC_RESET_MESSAGE = "If an account exists for that email, password reset instructions will be sent.";
const resetCodeHash = (code: string, secret: string) => createHmac("sha256", secret).update(code).digest("hex");

export const createForgotPasswordHandler = (dependencies: PasswordResetDependencies): RequestHandler => async (req, res, next) => {
  try {
    const { email } = forgotPasswordSchema.parse(req.body);
    const { database, env: configuration } = dependencies;
    if (!(configuration.SMTP_HOST && configuration.SMTP_PORT && configuration.SMTP_FROM)) {
      res.status(503).json({ message: GENERIC_RESET_MESSAGE });
      return;
    }
    const user = await database.findUserByEmail(email);
    if (user) {
      const code = dependencies.randomInt(100_000, 1_000_000).toString();
      const tokenHash = resetCodeHash(code, configuration.JWT_SECRET);
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000);
      await database.deleteUnusedTokens(user.id);
      const token = await database.createToken({ tokenHash, userId: user.id, expiresAt });
      try {
        const transport = dependencies.createTransport({
          host: configuration.SMTP_HOST,
          port: configuration.SMTP_PORT,
          secure: configuration.SMTP_SECURE,
          ...(configuration.SMTP_USER && configuration.SMTP_PASSWORD
            ? { auth: { user: configuration.SMTP_USER, pass: configuration.SMTP_PASSWORD } }
            : {})
        });
        await transport.sendMail({
          from: configuration.SMTP_FROM,
          to: email,
          subject: "Password reset code",
          text: `Your password reset code is ${code}. It expires in 15 minutes.`,
          html: `<p>Your password reset code is <strong>${code}</strong>.</p><p>It expires in 15 minutes.</p>`
        });
      } catch (mailError) {
        await database.deleteToken(token.id);
        const err = mailError && typeof mailError === "object" ? mailError : {};
        console.error("SMTP_DELIVERY_ERROR", {
          code: "code" in err ? err.code : undefined,
          responseCode: "responseCode" in err ? err.responseCode : undefined,
          command: "command" in err ? err.command : undefined,
          response: "response" in err ? err.response : undefined
        });
        res.status(503).json({ message: GENERIC_RESET_MESSAGE });
        return;
      }
    }
    res.status(200).json({ message: GENERIC_RESET_MESSAGE });
  } catch (err) {
    next(err);
  }
};

export const createResetPasswordHandler = (dependencies: PasswordResetDependencies): RequestHandler => async (req, res, next) => {
  try {
    const { token, password } = resetPasswordSchema.parse(req.body);
    const { database, env: configuration } = dependencies;
    const tokenHash = resetCodeHash(token, configuration.JWT_SECRET);
    const record = await database.findTokenByHash(tokenHash);
    if (!record || record.usedAt || record.expiresAt <= new Date()) {
      next(new ApiError(400, "Invalid or expired verification code. Please request a new code."));
      return;
    }
    const passwordHash = await dependencies.hashPassword(password, 10);
    const result = await database.transaction(async (tx) => {
      const claimed = await tx.claimToken(record.id);
      if (claimed !== 1) return false;
      await tx.updatePassword(record.userId, passwordHash);
      await tx.writeAuditLog(record.userId);
      return true;
    });
    if (!result) {
      next(new ApiError(400, "Invalid or expired verification code. Please request a new code."));
      return;
    }
    res.json({ message: "Password updated successfully. You can now sign in with your new credentials." });
  } catch (err) {
    next(err);
  }
};
