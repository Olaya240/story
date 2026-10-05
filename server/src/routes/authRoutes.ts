import { Router } from "express";
import { authenticate } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import { authRateLimiter, passwordResetRateLimiter, passwordResetRequestRateLimiter } from "../middlewares/rateLimiter.js";
import { forgotPassword, forgotPasswordSchema, login, loginSchema, logout, me, register, registerSchema, resetPassword, resetPasswordSchema } from "../controllers/authController.js";

export const authRoutes = Router();

authRoutes.post("/register", authRateLimiter, validate({ body: registerSchema }), register);
authRoutes.post("/login", authRateLimiter, validate({ body: loginSchema }), login);
authRoutes.post("/logout", authenticate, logout);
authRoutes.get("/me", authenticate, me);
authRoutes.post("/forgot-password", validate({ body: forgotPasswordSchema }), passwordResetRequestRateLimiter, forgotPassword);
authRoutes.post("/reset-password", validate({ body: resetPasswordSchema }), passwordResetRateLimiter, resetPassword);
authRoutes.get("/me", authenticate, me);


