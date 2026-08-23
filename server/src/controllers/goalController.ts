import type { RequestHandler } from "express";
import type { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "../database/prismaClient.js";
import { ApiError } from "../middlewares/error.js";

const statusSchema = z.enum(["NOT_STARTED", "IN_PROGRESS", "COMPLETED", "ON_HOLD"]);
const createGoalSchema = z.object({
  title: z.string().trim().min(2, "A goal title is required").max(140),
  description: z.string().trim().max(1_000).optional().nullable(),
  dueDate: z.coerce.date(),
  progress: z.number().int().min(0).max(100).optional(),
  status: statusSchema.optional(),
  employeeId: z.string().min(1).optional()
});
const updateGoalSchema = createGoalSchema.omit({ employeeId: true }).partial().refine(
  (value) => Object.keys(value).length > 0,
  "At least one change is required"
);

const includeEmployee = { employee: { include: { department: true } } } as const;
type GoalWithEmployee = Prisma.GoalGetPayload<{ include: typeof includeEmployee }>;

function serialiseGoal(goal: GoalWithEmployee) {
  return {
    id: goal.id,
    title: goal.title,
    description: goal.description,
    dueDate: goal.dueDate.toISOString(),
    progress: goal.progress,
    status: goal.status,
    employee: {
      id: goal.employee.id,
      name: goal.employee.name,
      department: goal.employee.department.name
    },
    createdAt: goal.createdAt.toISOString(),
    updatedAt: goal.updatedAt.toISOString()
  };
}

function canManageGoal(user: NonNullable<Express.Request["user"]>, department: string, employeeId: string) {
  return user.role === "ADMINISTRATOR" || user.role === "HR_MANAGER" || user.id === employeeId ||
    (user.role === "DEPARTMENT_MANAGER" && user.department === department);
}

export const listGoals: RequestHandler = async (req, res, next) => {
  try {
    if (!req.user) throw new ApiError(401, "Authentication required");

    const where = req.user.role === "ADMINISTRATOR" || req.user.role === "HR_MANAGER"
      ? {}
      : req.user.role === "DEPARTMENT_MANAGER"
        ? { employee: { department: { name: req.user.department } } }
        : { employeeId: req.user.id };

    const goals = await prisma.goal.findMany({ where, include: includeEmployee, orderBy: [{ dueDate: "asc" }, { createdAt: "desc" }] });
    res.json({ data: goals.map(serialiseGoal) });
  } catch (error) {
    next(error);
  }
};

export const createGoal: RequestHandler = async (req, res, next) => {
  try {
    if (!req.user) throw new ApiError(401, "Authentication required");
    const input = createGoalSchema.parse(req.body);
    const employeeId = input.employeeId ?? req.user.id;

    const employee = await prisma.employee.findUnique({ where: { id: employeeId }, include: { department: true } });
    if (!employee) throw new ApiError(404, "Employee not found");
    if (!canManageGoal(req.user, employee.department.name, employee.id)) {
      throw new ApiError(403, "You do not have permission to create a goal for this employee");
    }

    const goal = await prisma.goal.create({
      data: {
        title: input.title,
        description: input.description ?? null,
        dueDate: input.dueDate,
        progress: input.progress ?? 0,
        status: input.status ?? "NOT_STARTED",
        employeeId: employee.id
      },
      include: includeEmployee
    });
    res.status(201).json({ goal: serialiseGoal(goal) });
  } catch (error) {
    next(error);
  }
};

export const updateGoal: RequestHandler = async (req, res, next) => {
  try {
    if (!req.user) throw new ApiError(401, "Authentication required");
    const id = z.string().min(1).parse(req.params.id);
    const input = updateGoalSchema.parse(req.body);
    const existing = await prisma.goal.findUnique({ where: { id }, include: includeEmployee });
    if (!existing) throw new ApiError(404, "Goal not found");
    if (!canManageGoal(req.user, existing.employee.department.name, existing.employeeId)) {
      throw new ApiError(403, "You do not have permission to update this goal");
    }

    const goal = await prisma.goal.update({ where: { id }, data: input, include: includeEmployee });
    res.json({ goal: serialiseGoal(goal) });
  } catch (error) {
    next(error);
  }
};

export const deleteGoal: RequestHandler = async (req, res, next) => {
  try {
    if (!req.user) throw new ApiError(401, "Authentication required");
    const id = z.string().min(1).parse(req.params.id);
    const existing = await prisma.goal.findUnique({ where: { id }, include: includeEmployee });
    if (!existing) throw new ApiError(404, "Goal not found");
    if (!canManageGoal(req.user, existing.employee.department.name, existing.employeeId)) {
      throw new ApiError(403, "You do not have permission to delete this goal");
    }

    await prisma.goal.delete({ where: { id } });
    res.status(204).send();
  } catch (error) {
    next(error);
  }
};
