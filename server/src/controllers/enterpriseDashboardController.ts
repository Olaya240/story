import type { RequestHandler } from "express";
import { prisma } from "../database/prismaClient.js";
import { ApiError } from "../middlewares/error.js";

const round = (value: number | null) => (value === null ? null : Math.round(value));

export const getAdminDashboard: RequestHandler = async (req, res, next) => {
  try {
    if (!req.user || req.user.role !== "ADMINISTRATOR") {
      throw new ApiError(403, "Administrator access required");
    }

    const [
      totalUsers,
      totalEmployees,
      activeEmployees,
      totalDepartments,
      totalCourses,
      activeEnrollments,
      completedEnrollments,
      certificatesIssued,
      totalRecognitions,
      pointsSum,
      totalSurveys,
      totalSurveyResponses,
      activeGoals,
      pendingReviews,
      promotionsCount,
      aiSettings,
      loggedRequests,
      totalConversations,
      totalMessages,
      aiLatency,
      auditLogs
    ] = await Promise.all([
      prisma.user.count(),
      prisma.employee.count(),
      prisma.employee.count({ where: { status: "Active" } }),
      prisma.department.count(),
      prisma.course.count(),
      prisma.enrollment.count({ where: { completed: false } }),
      prisma.enrollment.count({ where: { completed: true } }),
      prisma.certificate.count(),
      prisma.recognition.count(),
      prisma.employeePointTransaction.aggregate({ _sum: { points: true } }),
      prisma.survey.count(),
      prisma.surveyResponse.count(),
      prisma.goal.count({ where: { status: { in: ["NOT_STARTED", "IN_PROGRESS", "ON_HOLD"] } } }),
      prisma.performanceReview.count({ where: { status: { in: ["PENDING_SELF", "PENDING_MANAGER"] } } }),
      prisma.promotion.count(),
      prisma.aiSettings.findUnique({ where: { id: "default" } }),
      prisma.aiAnalyticsLog.count(),
      prisma.conversation.count(),
      prisma.chatMessage.count(),
      prisma.aiAnalyticsLog.aggregate({ _avg: { responseTimeMs: true } }),
      prisma.auditLog.findMany({
        take: 5,
        orderBy: { createdAt: "desc" },
        include: { user: { include: { employee: true } } }
      })
    ]);

    res.json({
      summary: {
        totalUsers,
        totalEmployees,
        activeEmployees,
        totalDepartments
      },
      learning: {
        totalCourses,
        activeEnrollments,
        completedEnrollments,
        certificatesIssued
      },
      recognition: {
        totalRecognitions,
        totalPointsAwarded: pointsSum._sum.points ?? 0
      },
      surveys: {
        totalSurveys,
        totalResponses: totalSurveyResponses
      },
      performance: {
        activeGoals,
        pendingReviews,
        promotionsCount
      },
      ai: {
        model: aiSettings?.model || "Mistral-7B-Instruct",
        loggedRequests,
        totalConversations,
        totalMessages,
        averageResponseTimeMs: round(aiLatency._avg.responseTimeMs)
      },
      auditLogs: auditLogs.map((log) => ({
        id: log.id,
        action: log.action,
        resource: log.resource,
        details: log.details,
        actor: log.user?.employee?.name ?? log.userId ?? null,
        createdAt: log.createdAt.toISOString()
      }))
    });
  } catch (error) {
    next(error);
  }
};

export const getHrDashboard: RequestHandler = async (req, res, next) => {
  try {
    if (!req.user || !["ADMINISTRATOR", "HR_MANAGER"].includes(req.user.role)) {
      throw new ApiError(403, "HR dashboard access required");
    }

    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);

    const [
      totalEmployees,
      activeEmployees,
      newHiresThisMonth,
      satisfaction,
      totalCourses,
      activeEnrollments,
      completedEnrollments,
      totalEnrollments,
      certificatesIssued,
      trainingProgress,
      featuredCourses,
      totalSurveys,
      activeSurveys,
      totalResponses,
      latestSurvey,
      totalRecognitions,
      recentRecognitions,
      pendingReviews,
      activeGoals,
      promotionsPending
    ] = await Promise.all([
      prisma.employee.count(),
      prisma.employee.count({ where: { status: "Active" } }),
      prisma.employee.count({ where: { startDate: { gte: monthStart } } }),
      prisma.employee.aggregate({ _avg: { satisfaction: true } }),
      prisma.course.count(),
      prisma.enrollment.count({ where: { completed: false } }),
      prisma.enrollment.count({ where: { completed: true } }),
      prisma.enrollment.count(),
      prisma.certificate.count(),
      prisma.enrollment.aggregate({ _avg: { progress: true } }),
      prisma.course.findMany({
        take: 3,
        orderBy: { createdAt: "desc" },
        include: { _count: { select: { enrollments: true } } }
      }),
      prisma.survey.count(),
      prisma.survey.count({ where: { status: "PUBLISHED" } }),
      prisma.surveyResponse.count(),
      prisma.survey.findFirst({
        where: { status: "PUBLISHED" },
        orderBy: { createdAt: "desc" },
        include: { _count: { select: { responses: true } } }
      }),
      prisma.recognition.count(),
      prisma.recognition.findMany({
        take: 5,
        orderBy: { createdAt: "desc" },
        include: {
          from: { select: { name: true } },
          to: { select: { name: true } },
          pointTransaction: { select: { points: true } }
        }
      }),
      prisma.performanceReview.count({ where: { status: { in: ["PENDING_SELF", "PENDING_MANAGER"] } } }),
      prisma.goal.count({ where: { status: { in: ["NOT_STARTED", "IN_PROGRESS", "ON_HOLD"] } } }),
      prisma.promotion.count({ where: { status: { in: ["NOMINATED", "UNDER_REVIEW"] } } })
    ]);

    const avgSatisfactionVal = satisfaction._avg.satisfaction;
    const completionRate = totalEnrollments > 0 ? Math.round((completedEnrollments / totalEnrollments) * 100) : 0;

    res.json({
      workforce: {
        totalEmployees,
        activeEmployees,
        newHiresThisMonth,
        averageSatisfaction: round(avgSatisfactionVal),
        averageSatisfactionOutOfFive: avgSatisfactionVal ? Number((avgSatisfactionVal / 20).toFixed(1)) : null
      },
      learning: {
        totalCourses,
        activeEnrollments,
        completedEnrollments,
        totalEnrollments,
        certificatesIssued,
        averageProgress: round(trainingProgress._avg.progress),
        completionRate,
        featuredCourses: featuredCourses.map((c) => ({
          id: c.id,
          title: c.title,
          category: c.category,
          duration: c.duration,
          enrolledCount: c._count.enrollments
        }))
      },
      survey: {
        totalSurveys,
        activeSurveys,
        totalResponses,
        latestSurvey: latestSurvey
          ? {
              id: latestSurvey.id,
              title: latestSurvey.title,
              responseCount: latestSurvey._count.responses,
              participationRate:
                totalEmployees > 0 ? Math.round((latestSurvey._count.responses / totalEmployees) * 100) : null
            }
          : null
      },
      recognition: {
        totalRecognitions,
        recentRecognitions: recentRecognitions.map((r) => ({
          id: r.id,
          badge: r.badge,
          category: r.category,
          message: r.message,
          points: r.pointTransaction?.points ?? null,
          sender: r.from.name,
          recipient: r.to.name,
          createdAt: r.createdAt.toISOString()
        }))
      },
      performance: {
        pendingReviews,
        activeGoals,
        promotionsPending
      }
    });
  } catch (error) {
    next(error);
  }
};
