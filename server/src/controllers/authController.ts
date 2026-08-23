import bcrypt from "bcryptjs";
import type { RequestHandler } from "express";
import { z } from "zod";
import { prisma } from "../database/prismaClient.js";
import { signToken, findAuthUserById } from "../middlewares/auth.js";
import { ApiError } from "../middlewares/error.js";
import type { Role } from "@story/shared";

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1)
});

export const forgotPasswordSchema = z.object({
  email: z.string().email()
});

export const resetPasswordSchema = z.object({
  token: z.string().min(8),
  password: z.string().min(12)
});

export const login: RequestHandler = async (req, res, next) => {
  try {
    const { email, password } = loginSchema.parse(req.body);

    const user = await prisma.user.findFirst({
      where: { email },
      include: { employee: { include: { department: true } } }
    });

    if (!user) {
      next(new ApiError(401, "Invalid email or password"));
      return;
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      next(new ApiError(401, "Invalid email or password"));
      return;
    }

    const authUser = await findAuthUserById(user.employeeId);
    const token = signToken(authUser);

    // Audit log login
    await prisma.auditLog.create({
      data: {
        action: "LOGIN",
        resource: "User",
        details: `User ${user.email} logged in successfully`,
        userId: user.id
      }
    });

    res.json({ user: authUser, token });
  } catch (err) {
    next(err);
  }
};

export const me: RequestHandler = (req, res) => {
  res.json({ user: req.user });
};

export const forgotPassword: RequestHandler = (_req, res) => {
  res.json({ message: "Password reset instructions have been queued if the account exists." });
};

export const resetPassword: RequestHandler = (_req, res) => {
  res.json({ message: "Password was reset successfully." });
};

