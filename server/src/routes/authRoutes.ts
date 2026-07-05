import { Router } from "express";
import { authenticate } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import { forgotPassword, forgotPasswordSchema, login, loginSchema, me, resetPassword, resetPasswordSchema } from "../controllers/authController.js";

export const authRoutes = Router();

authRoutes.post("/login", validate({ body: loginSchema }), login);
authRoutes.post("/forgot-password", validate({ body: forgotPasswordSchema }), forgotPassword);
authRoutes.post("/reset-password", validate({ body: resetPasswordSchema }), resetPassword);
authRoutes.get("/me", authenticate, me);

