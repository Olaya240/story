import type { RequestHandler } from "express";
import { z } from "zod";
import { prisma } from "../database/prismaClient.js";
import { ApiError } from "../middlewares/error.js";

const departmentInput = z.object({
  name: z.string().trim().min(2).max(100),
  code: z.string().trim().min(2).max(20).regex(/^[A-Za-z0-9_-]+$/, "Code may contain letters, numbers, underscores, and hyphens only").optional().nullable(),
});

const toDto = (department: { id: string; name: string; code: string | null; createdAt: Date; employees: { satisfaction: number; trainingCompletion: number }[] }) => {
  const employees = department.employees;
  return {
    id: department.id,
    name: department.name,
    code: department.code,
    createdAt: department.createdAt.toISOString(),
    employeeCount: employees.length,
    averageSatisfaction: employees.length ? Math.round(employees.reduce((total, employee) => total + employee.satisfaction, 0) / employees.length) : null,
    averageTrainingCompletion: employees.length ? Math.round(employees.reduce((total, employee) => total + employee.trainingCompletion, 0) / employees.length) : null,
  };
};

const includeMetrics = { employees: { select: { satisfaction: true, trainingCompletion: true } } } as const;

export const listDepartments: RequestHandler = async (_req, res, next) => {
  try {
    const departments = await prisma.department.findMany({ include: includeMetrics, orderBy: { name: "asc" } });
    res.json({ data: departments.map(toDto) });
  } catch (error) { next(error); }
};

export const createDepartment: RequestHandler = async (req, res, next) => {
  try {
    const parsed = departmentInput.safeParse(req.body);
    if (!parsed.success) throw new ApiError(400, "Invalid department data", parsed.error.flatten());
    const department = await prisma.department.create({ data: parsed.data as any, include: includeMetrics });
    res.status(201).json({ department: toDto(department) });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") return next(new ApiError(409, "A department with this name or code already exists"));
    next(error);
  }
};

export const updateDepartment: RequestHandler = async (req, res, next) => {
  try {
    const id = z.string().min(1).parse(req.params.id);
    const parsed = departmentInput.safeParse(req.body);
    if (!parsed.success) throw new ApiError(400, "Invalid department data", parsed.error.flatten());
    const exists = await prisma.department.findUnique({ where: { id }, select: { id: true } });
    if (!exists) throw new ApiError(404, "Department not found");
    const department = await prisma.department.update({ where: { id }, data: parsed.data, include: includeMetrics });
    res.json({ department: toDto(department) });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") return next(new ApiError(409, "A department with this name or code already exists"));
    next(error);
  }
};

export const deleteDepartment: RequestHandler = async (req, res, next) => {
  try {
    const id = z.string().min(1).parse(req.params.id);
    const department = await prisma.department.findUnique({ where: { id }, include: { _count: { select: { employees: true, courses: true } } } });
    if (!department) throw new ApiError(404, "Department not found");
    if (department._count.employees) throw new ApiError(409, "Cannot delete department while employees are assigned to it");
    if (department._count.courses) throw new ApiError(409, "Cannot delete department while courses are assigned to it");
    await prisma.department.delete({ where: { id } });
    res.status(204).send();
  } catch (error) { next(error); }
};
