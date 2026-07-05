import { Router } from "express";
import { z } from "zod";
import { authorize } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import {
  createEntity,
  deleteEntity,
  getAnalytics,
  getDashboard,
  getEmployee,
  idParams,
  listCourses,
  listEmployees,
  listNews,
  listNotifications,
  listRecognitions,
  listSurveys,
  updateEntity
} from "../controllers/moduleController.js";

export const moduleRoutes = Router();

const entityBody = z.record(z.unknown()).refine((value) => Object.keys(value).length > 0, "Request body cannot be empty");
const managerRoles = ["ADMINISTRATOR", "HR_MANAGER", "DEPARTMENT_MANAGER"] as const;
const adminRoles = ["ADMINISTRATOR", "HR_MANAGER"] as const;

moduleRoutes.get("/dashboard", getDashboard);
moduleRoutes.get("/employees", listEmployees);
moduleRoutes.get("/employees/:id", validate({ params: idParams }), getEmployee);
moduleRoutes.post("/employees", authorize(...adminRoles), validate({ body: entityBody }), createEntity);
moduleRoutes.patch("/employees/:id", authorize(...adminRoles), validate({ params: idParams, body: entityBody }), updateEntity);
moduleRoutes.delete("/employees/:id", authorize(...adminRoles), validate({ params: idParams }), deleteEntity);

moduleRoutes.get("/news", listNews);
moduleRoutes.post("/news", authorize(...managerRoles), validate({ body: entityBody }), createEntity);
moduleRoutes.patch("/news/:id", authorize(...managerRoles), validate({ params: idParams, body: entityBody }), updateEntity);
moduleRoutes.delete("/news/:id", authorize(...managerRoles), validate({ params: idParams }), deleteEntity);

moduleRoutes.get("/recognitions", listRecognitions);
moduleRoutes.post("/recognitions", authorize(...managerRoles), validate({ body: entityBody }), createEntity);

moduleRoutes.get("/courses", listCourses);
moduleRoutes.post("/courses", authorize(...adminRoles), validate({ body: entityBody }), createEntity);
moduleRoutes.patch("/courses/:id", authorize(...adminRoles), validate({ params: idParams, body: entityBody }), updateEntity);

moduleRoutes.get("/surveys", listSurveys);
moduleRoutes.post("/surveys", authorize(...adminRoles), validate({ body: entityBody }), createEntity);
moduleRoutes.get("/analytics", authorize(...managerRoles), getAnalytics);
moduleRoutes.get("/notifications", listNotifications);

