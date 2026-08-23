import { Request, Response } from "express";
import { prisma } from "../database/prismaClient.js";

export const getAnalyticsOverview = async (_req: Request, res: Response) => {
  try {
    const totalRequests = await prisma.chatMessage.count({ where: { role: "ai" } });
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const requestsToday = await prisma.chatMessage.count({
      where: { role: "ai", createdAt: { gte: today } }
    });

    const activeUsers = await prisma.conversation.groupBy({ by: ["userId"] });
    const aggregations = await prisma.chatMessage.aggregate({
      where: { role: "ai" },
      _avg: { confidence: true, responseTimeMs: true }
    });

    return res.json({
      totalRequests,
      requestsToday,
      activeUsersCount: activeUsers.length,
      averageConfidence: aggregations._avg.confidence ?? null,
      averageResponseTimeMs: aggregations._avg.responseTimeMs ? Math.round(aggregations._avg.responseTimeMs) : null,
    });
  } catch (err) {
    return res.status(500).json({ error: "Failed to fetch AI analytics overview" });
  }
};

export const getAgentUsage = async (_req: Request, res: Response) => {
  try {
    const agentUsage = await prisma.chatMessage.groupBy({
      by: ["agent"],
      where: { role: "ai", agent: { not: null } },
      _count: { _all: true },
      orderBy: { _count: { agent: "desc" } }
    });

    return res.json(agentUsage.map((au: any) => ({ agent: au.agent, count: au._count._all })));
  } catch (err) {
    return res.status(500).json({ error: "Failed to fetch agent usage" });
  }
};

export const getIntentDistribution = async (_req: Request, res: Response) => {
  try {
    const intentDistribution = await prisma.chatMessage.groupBy({
      by: ["intent"],
      where: { role: "ai", intent: { not: null } },
      _count: { _all: true },
      orderBy: { _count: { intent: "desc" } }
    });

    return res.json(intentDistribution.map((id: any) => ({ intent: id.intent, count: id._count._all })));
  } catch (err) {
    return res.status(500).json({ error: "Failed to fetch intent distribution" });
  }
};

export const getRecentRequests = async (_req: Request, res: Response) => {
  try {
    const recentMessages = await prisma.chatMessage.findMany({
      where: { role: "ai" },
      orderBy: { createdAt: "desc" },
      take: 50,
      include: {
        conversation: {
          include: {
            user: { include: { employee: true } }
          }
        }
      }
    });

    const requests = recentMessages.map((msg: any) => ({
      id: msg.id,
      createdAt: msg.createdAt,
      agent: msg.agent,
      intent: msg.intent,
      confidence: msg.confidence,
      responseTimeMs: msg.responseTimeMs,
      sources: msg.sources,
      user: msg.conversation?.user?.employee?.name || msg.conversation?.user?.email || "System",
      role: msg.conversation?.user?.role || "EMPLOYEE",
    }));

    return res.json(requests);
  } catch (err) {
    return res.status(500).json({ error: "Failed to fetch recent requests" });
  }
};

