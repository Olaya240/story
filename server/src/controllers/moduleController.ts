import type { RequestHandler } from "express";
import { z } from "zod";
import { demoRepository } from "../services/demoRepository.js";
import { ApiError } from "../middlewares/error.js";

export const idParams = z.object({ id: z.string().min(3) });

export const getDashboard: RequestHandler = (_req, res) => {
  res.json(demoRepository.dashboard());
};

export const listEmployees: RequestHandler = (req, res) => {
  const department = typeof req.query.department === "string" ? req.query.department : undefined;
  const search = typeof req.query.search === "string" ? req.query.search.toLowerCase() : "";
  const data = demoRepository
    .employees()
    .filter((employee) => !department || employee.department === department)
    .filter((employee) => !search || `${employee.name} ${employee.title} ${employee.email}`.toLowerCase().includes(search));

  res.json({ data });
};

export const getEmployee: RequestHandler = (req, res, next) => {
  const { id } = idParams.parse(req.params);
  const employee = demoRepository.employee(id);

  if (!employee) {
    next(new ApiError(404, "Employee not found"));
    return;
  }

  res.json({
    employee,
    recognitions: demoRepository.recognitions().filter((item) => item.to === employee.name),
    recommendedCourses: demoRepository.courses().filter((course) => course.recommendedFor.includes(employee.department))
  });
};

export const listNews: RequestHandler = (_req, res) => res.json({ data: demoRepository.news() });
export const listRecognitions: RequestHandler = (_req, res) => res.json({ data: demoRepository.recognitions() });
export const listCourses: RequestHandler = (_req, res) => res.json({ data: demoRepository.courses() });
export const listSurveys: RequestHandler = (_req, res) => res.json({ data: demoRepository.surveys() });
export const getAnalytics: RequestHandler = (_req, res) => res.json(demoRepository.analytics());
export const listNotifications: RequestHandler = (_req, res) => res.json({ data: demoRepository.notifications() });

export const createEntity: RequestHandler = (req, res) => {
  res.status(201).json({
    id: `draft-${Date.now()}`,
    ...req.body,
    status: "created"
  });
};

export const updateEntity: RequestHandler = (req, res) => {
  const { id } = idParams.parse(req.params);

  res.json({
    id,
    ...req.body,
    status: "updated"
  });
};

export const deleteEntity: RequestHandler = (_req, res) => {
  res.status(204).send();
};

