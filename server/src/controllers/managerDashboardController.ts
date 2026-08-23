import type { RequestHandler } from "express";
import { prisma } from "../database/prismaClient.js";
import { ApiError } from "../middlewares/error.js";

const toInitials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

// ── GET /api/manager/dashboard ──────────────────────────────────────────────
// Strictly department-scoped:
// If DEPARTMENT_MANAGER: strictly uses req.user.id to resolve manager's assigned department.
// Query parameters for department scoping from DEPARTMENT_MANAGER are completely ignored.

export const getManagerDashboard: RequestHandler = async (req, res, next) => {
  try {
    if (!req.user) {
      throw new ApiError(401, "Authentication required");
    }

    const { id: userId, role: userRole } = req.user;

    if (userRole === "EMPLOYEE") {
      throw new ApiError(403, "Access restricted to department managers and administrators");
    }

    // 1. Resolve manager's actual employee record and department from database
    const managerEmp = await prisma.employee.findUnique({
      where: { id: userId },
      include: { department: true },
    });

    if (!managerEmp) {
      throw new ApiError(404, "Manager profile record not found");
    }

    // Determine target department:
    // For DEPARTMENT_MANAGER, strictly enforce manager's assigned department from DB.
    // For HR_MANAGER / ADMINISTRATOR, allow optional ?department= query parameter for multi-dept inspection.
    let targetDepartmentId = managerEmp.departmentId;
    let targetDepartmentName = managerEmp.department.name;

    if ((userRole === "ADMINISTRATOR" || userRole === "HR_MANAGER") && typeof req.query.department === "string" && req.query.department.trim()) {
      const queriedDept = await prisma.department.findFirst({
        where: { name: req.query.department.trim() },
      });
      if (!queriedDept) throw new ApiError(404, "Department not found");
      targetDepartmentId = queriedDept.id;
      targetDepartmentName = queriedDept.name;
    }

    // 2. Fetch only data that the authenticated manager can act on or view.
    // Department managers never receive a client-selected department; targetDepartmentId
    // above was resolved from their persisted employee record.
    const [
      teamMembers,
      teamAggregates,
      trainingAggregates,
      activeCoursesCount,
      pendingReviews,
      departmentRecognitions,
    ] = await Promise.all([
      prisma.employee.findMany({
        where: { departmentId: targetDepartmentId },
        include: {
          department: true,
          enrollments: {
            select: { progress: true, completed: true },
          },
        },
        orderBy: { name: "asc" },
      }),
      prisma.employee.aggregate({
        where: { departmentId: targetDepartmentId },
        _avg: {
          satisfaction: true,
        },
        _count: {
          id: true,
        },
      }),
      prisma.enrollment.aggregate({
        where: { employee: { departmentId: targetDepartmentId } },
        _avg: { progress: true },
      }),
      prisma.enrollment.count({
        where: {
          employee: { departmentId: targetDepartmentId },
          completed: false,
        },
      }),
      prisma.performanceReview.findMany({
        where: {
          employee: { departmentId: targetDepartmentId },
          reviewerId: managerEmp.id,
          status: "PENDING_MANAGER",
        },
        include: {
          employee: { select: { id: true, name: true, title: true, avatar: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 5,
      }),
      prisma.recognition.findMany({
        where: {
          OR: [
            { from: { departmentId: targetDepartmentId } },
            { to: { departmentId: targetDepartmentId } },
          ],
        },
        include: {
          from: { select: { id: true, name: true, avatar: true } },
          to: { select: { id: true, name: true, avatar: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 5,
      }),
    ]);

    // 3. Calculate deterministic KPIs
    const teamMembersCount = teamAggregates._count.id;
    const avgSatisfaction = teamAggregates._avg.satisfaction === null
      ? null
      : Math.round(teamAggregates._avg.satisfaction);
    const avgSatisfactionOutOfFive = avgSatisfaction === null
      ? null
      : Number(((avgSatisfaction / 100) * 5).toFixed(1));
    // Enrollment.progress is maintained by the LMS endpoints and is the single
    // source of truth for this dashboard's training metric.
    const avgTrainingCompletion = trainingAggregates._avg.progress === null
      ? null
      : Math.round(trainingAggregates._avg.progress);
    const activeMembersCount = teamMembers.filter((member) => member.status === "Active").length;
    const pendingApprovalsCount = pendingReviews.length;

    // 4. Construct unified actionable pending tasks list
    const pendingTasks = [
      ...pendingReviews.map((r) => ({
        id: `review-${r.id}`,
        type: "PERFORMANCE_REVIEW" as const,
        title: `Performance Review: ${r.cycleName}`,
        candidateName: r.employee.name,
        candidateTitle: r.employee.title,
        candidateAvatar: r.employee.avatar,
        status: r.status,
        link: "/app/performance",
        createdAt: r.createdAt.toISOString(),
      })),
    ];

    res.json({
      department: {
        id: targetDepartmentId,
        name: targetDepartmentName,
        property: managerEmp.location,
      },
      manager: {
        id: managerEmp.id,
        name: managerEmp.name,
        title: managerEmp.title,
        email: managerEmp.email,
        avatar: managerEmp.avatar,
        role: userRole,
      },
      kpis: {
        teamMembersCount,
        activeMembersCount,
        avgSatisfactionScore: avgSatisfaction,
        avgSatisfactionOutOfFive,
        avgTrainingCompletion,
        activeCoursesInProgress: activeCoursesCount,
        pendingApprovalsCount,
        departmentRecognitionsCount: departmentRecognitions.length,
      },
      teamMembers: teamMembers.map((emp) => ({
        id: emp.id,
        name: emp.name,
        title: emp.title,
        email: emp.email,
        avatar: emp.avatar,
        initials: toInitials(emp.name),
        status: emp.status,
        satisfaction: emp.satisfaction,
        trainingCompletion: emp.enrollments.length
          ? Math.round(emp.enrollments.reduce((total, enrollment) => total + enrollment.progress, 0) / emp.enrollments.length)
          : null,
        activeCoursesCount: emp.enrollments.filter((enrollment) => !enrollment.completed).length,
        department: emp.department.name,
        startDate: emp.startDate.toISOString().split("T")[0],
      })),
      pendingTasks,
      briefings: [], // Truthful empty state since no Schedule/Briefing entity exists in schema
      recentRecognitions: departmentRecognitions.map((r) => ({
        id: r.id,
        badge: r.badge,
        category: r.category,
        message: r.message,
        reactions: r.reactions,
        from: {
          id: r.from.id,
          name: r.from.name,
          avatar: r.from.avatar,
          initials: toInitials(r.from.name),
        },
        to: {
          id: r.to.id,
          name: r.to.name,
          avatar: r.to.avatar,
          initials: toInitials(r.to.name),
        },
        createdAt: r.createdAt.toISOString(),
      })),
    });
  } catch (err) {
    next(err);
  }
};
