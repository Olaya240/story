import { Router } from "express";
import { authenticate } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import { authRateLimiter, passwordResetRateLimiter, passwordResetRequestRateLimiter, passwordResetAccountRateLimiter, passwordResetRequestAccountRateLimiter } from "../middlewares/rateLimiter.js";
import { forgotPassword, forgotPasswordSchema, login, loginSchema, logout, me, register, registerSchema, resetPassword, resetPasswordSchema } from "../controllers/authController.js";


export const authRoutes = Router();

authRoutes.post("/register", authRateLimiter, validate({ body: registerSchema }), register);
authRoutes.post("/login", authRateLimiter, validate({ body: loginSchema }), login);
authRoutes.post("/logout", authenticate, logout);
authRoutes.get("/me", authenticate, me);
// Validation runs first to guarantee valid format and required email;
// IP limiter runs second; account limiter runs third on validated, normalized email.
authRoutes.post(
  "/forgot-password",
  validate({ body: forgotPasswordSchema }),
  passwordResetRequestRateLimiter,
  passwordResetRequestAccountRateLimiter,
  forgotPassword
);
// Validation runs first to guarantee valid format and required email;
// IP limiter runs second; account limiter runs third on validated, normalized email.
authRoutes.post("/reset-password", validate({ body: resetPasswordSchema }), passwordResetRateLimiter, passwordResetAccountRateLimiter, resetPassword);
authRoutes.get("/me", authenticate, me);


