import type { RequestHandler } from "express";
import { z } from "zod";
import { demoPassword, employees } from "@story/shared";
import { signToken, toAuthUser } from "../middlewares/auth.js";
import { ApiError } from "../middlewares/error.js";

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8)
});

export const forgotPasswordSchema = z.object({
  email: z.string().email()
});

export const resetPasswordSchema = z.object({
  token: z.string().min(8),
  password: z.string().min(12)
});

export const login: RequestHandler = (req, res, next) => {
  const { email, password } = req.body as z.infer<typeof loginSchema>;
  const employee = employees.find((item) => item.email.toLowerCase() === email.toLowerCase());

  if (!employee || password !== demoPassword) {
    next(new ApiError(401, "Invalid email or password"));
    return;
  }

  const user = toAuthUser(employee.id);
  res.json({ user, token: signToken(user) });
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

