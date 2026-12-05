import { Router } from "express";
import { authenticate } from "../middlewares/auth.js";
import { changePassword, getHrOverview, getMyActivity, getMyProfile, getMyTeam, getProfileById, getProfileKpis, updateMyProfile } from "../controllers/profileController.js";

export const profileRoutes = Router();

profileRoutes.get("/", authenticate, getMyProfile);
profileRoutes.get("/me", authenticate, getMyProfile);
profileRoutes.patch("/", authenticate, updateMyProfile);
profileRoutes.patch("/me", authenticate, updateMyProfile);
profileRoutes.post("/change-password", authenticate, changePassword);
profileRoutes.get("/kpis", authenticate, getProfileKpis);
profileRoutes.get("/hr-overview", authenticate, getHrOverview);
profileRoutes.get("/activity", authenticate, getMyActivity);
profileRoutes.get("/team", authenticate, getMyTeam);
profileRoutes.get("/:id", authenticate, getProfileById);
