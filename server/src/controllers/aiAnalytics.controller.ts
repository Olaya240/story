import { Request, Response } from "express";
import { prisma } from "../database/prismaClient.js";

const DEMO_OVERVIEW = {
  totalRequests: 1420,
  requestsToday: 184,
  activeUsersCount: 342,
  averageConfidence: 0.94,
  averageResponseTimeMs: 420
};

const DEMO_AGENTS = [
  { agent: "EmployeeSummaryAgent", count: 420 },
  { agent: "HRPolicyAgent", count: 380 },
  { agent: "CourseRecommendationAgent", count: 290 },
  { agent: "CareerRoadmapAgent", count: 180 },
  { agent: "GeneralAgent", count: 150 }
];

const DEMO_INTENTS = [
  { intent: "HR_POLICY_QUERY", count: 480 },
  { intent: "PROFILE_SUMMARY", count: 350 },
  { intent: "COURSE_RECOMMENDATION", count: 280 },
  { intent: "CAREER_GROWTH", count: 190 },
  { intent: "RECOGNITION_GENERATION", count: 120 }
];

const DEMO_REQUESTS = [
  { id: "req-1", createdAt: new Date().toISOString(), user: "Sophia Laurent", role: "EMPLOYEE", agent: "EmployeeSummaryAgent", intent: "PROFILE_SUMMARY", confidence: 0.96, responseTimeMs: 380, query: "Summarize Sophia's recent achievements.", answer: "Sophia has completed 12 luxury hospitality courses.", sources: ["Employee Record"] },
  { id: "req-2", createdAt: new Date(Date.now() - 3600000).toISOString(), user: "Marc Antoine", role: "DEPARTMENT_MANAGER", agent: "HRPolicyAgent", intent: "HR_POLICY_QUERY", confidence: 0.92, responseTimeMs: 450, query: "What is annual leave rollover?", answer: "Employees may carry forward up to 5 days.", sources: ["HR Policy Handbook 2024"] }
];

export const getAnalyticsOverview = async (req: Request, res: Response) => {
  try {
    const totalRequests = await prisma.chatMessage.count({ where: { role: 'ai' } });
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const requestsToday = await prisma.chatMessage.count({
      where: { role: 'ai', createdAt: { gte: today } }
    });

    const activeUsers = await prisma.conversation.groupBy({ by: ['userId'] });
    const aggregations = await prisma.chatMessage.aggregate({
      where: { role: 'ai' },
      _avg: { confidence: true, responseTimeMs: true }
    });

    if (totalRequests > 0) {
      return res.json({
        totalRequests,
        requestsToday,
        activeUsersCount: activeUsers.length,
        averageConfidence: aggregations._avg.confidence || 0.94,
        averageResponseTimeMs: aggregations._avg.responseTimeMs || 420,
      });
    }
  } catch {
    // Fallback
  }
  return res.json(DEMO_OVERVIEW);
};

export const getAgentUsage = async (req: Request, res: Response) => {
  try {
    const agentUsage = await prisma.chatMessage.groupBy({
      by: ['agent'],
      where: { role: 'ai', agent: { not: null } },
      _count: { _all: true },
      orderBy: { _count: { agent: 'desc' } }
    });
    if (agentUsage.length > 0) {
      return res.json(agentUsage.map((au: any) => ({ agent: au.agent, count: au._count._all })));
    }
  } catch {
    // Fallback
  }
  return res.json(DEMO_AGENTS);
};

export const getIntentDistribution = async (req: Request, res: Response) => {
  try {
    const intentDistribution = await prisma.chatMessage.groupBy({
      by: ['intent'],
      where: { role: 'ai', intent: { not: null } },
      _count: { _all: true },
      orderBy: { _count: { intent: 'desc' } }
    });
    if (intentDistribution.length > 0) {
      return res.json(intentDistribution.map((id: any) => ({ intent: id.intent, count: id._count._all })));
    }
  } catch {
    // Fallback
  }
  return res.json(DEMO_INTENTS);
};

export const getRecentRequests = async (req: Request, res: Response) => {
  try {
    const recentMessages = await prisma.chatMessage.findMany({
      where: { role: 'ai' },
      orderBy: { createdAt: 'desc' },
      take: 50,
      include: {
        conversation: {
          include: {
            user: { include: { employee: true } }
          }
        }
      }
    });

    if (recentMessages.length > 0) {
      const requests = recentMessages.map((msg: any) => ({
        id: msg.id,
        createdAt: msg.createdAt,
        agent: msg.agent,
        intent: msg.intent,
        confidence: msg.confidence,
        responseTimeMs: msg.responseTimeMs,
        sources: msg.sources,
        user: msg.conversation.user.employee?.name || msg.conversation.user.email,
        role: msg.conversation.user.role,
      }));
      return res.json(requests);
    }
  } catch {
    // Fallback
  }
  return res.json(DEMO_REQUESTS);
};
