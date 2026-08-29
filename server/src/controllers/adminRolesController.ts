import type { RequestHandler } from "express";
import { prisma } from "../database/prismaClient.js";

type PermissionKey =
  | "manageUsers" | "manageRoles" | "manageDepartments" | "systemSettings" | "aiSettings"
  | "auditLogs" | "employeeCrud" | "trainingCrud" | "surveyCrud" | "publishNews" | "companyAnalytics";

type FixedRole = { role: string; name: string; description: string; permissions: Record<PermissionKey, boolean> };

// These are a read-only representation of the server's fixed role guards.
// Authorization remains enforced by authorize(...) and controller-level checks.
const fixedRoles: FixedRole[] = [
  { role: "ADMINISTRATOR", name: "Platform Administrator", description: "Full system governance, security controls, audit logs, and global configuration.", permissions: { manageUsers: true, manageRoles: true, manageDepartments: true, systemSettings: true, aiSettings: true, auditLogs: true, employeeCrud: true, trainingCrud: true, surveyCrud: true, publishNews: true, companyAnalytics: true } },
  { role: "HR_MANAGER", name: "HR Manager", description: "Company-wide people operations, learning, surveys, and approved administration workflows.", permissions: { manageUsers: true, manageRoles: false, manageDepartments: false, systemSettings: false, aiSettings: false, auditLogs: false, employeeCrud: true, trainingCrud: true, surveyCrud: true, publishNews: true, companyAnalytics: true } },
  { role: "DEPARTMENT_MANAGER", name: "Department Manager", description: "Department-scoped people, survey, communication, and analytics workflows.", permissions: { manageUsers: false, manageRoles: false, manageDepartments: false, systemSettings: false, aiSettings: false, auditLogs: false, employeeCrud: false, trainingCrud: false, surveyCrud: true, publishNews: true, companyAnalytics: true } },
  { role: "EMPLOYEE", name: "Employee", description: "Personal workspace, learning, career roadmap, and self-service workflows.", permissions: { manageUsers: false, manageRoles: false, manageDepartments: false, systemSettings: false, aiSettings: false, auditLogs: false, employeeCrud: false, trainingCrud: false, surveyCrud: false, publishNews: false, companyAnalytics: false } },
];

export const listFixedRoles: RequestHandler = async (_req, res, next) => {
  try {
    const counts = await prisma.user.groupBy({ by: ["role"], _count: { id: true } });
    const userCounts = new Map(counts.map((item) => [item.role, item._count.id]));
    res.json({ data: fixedRoles.map((role) => ({ ...role, usersCount: userCounts.get(role.role) ?? 0, configurable: false })) });
  } catch (error) { next(error); }
};
