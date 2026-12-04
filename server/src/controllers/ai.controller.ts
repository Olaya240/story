import { Request, Response } from "express";
import { prisma } from "../database/prismaClient.js";

async function resolveAuthUser(req: Request) {
  const employeeId = req.user?.id;
  if (!employeeId) return null;
  return await prisma.user.findFirst({
    where: { OR: [{ employeeId }, { id: employeeId }] }
  });
}

export const getConversations = async (req: Request, res: Response) => {
  const authUser = await resolveAuthUser(req);
  if (!authUser) return res.status(401).json({ error: "Unauthorized" });

  try {
    const conversations = await prisma.conversation.findMany({
      where: { userId: authUser.id },
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        title: true,
        updatedAt: true,
        _count: { select: { messages: true } }
      }
    });

    return res.json(conversations);
  } catch (err) {
    return res.status(500).json({ error: "Failed to fetch conversations" });
  }
};

export const createConversation = async (req: Request, res: Response) => {
  const authUser = await resolveAuthUser(req);
  if (!authUser) return res.status(401).json({ error: "User authentication required" });

  const { title } = req.body as { title?: string };
  const newTitle = title?.trim() || "New Conversation";

  try {
    const conversation = await prisma.conversation.create({
      data: { title: newTitle, userId: authUser.id }
    });

    return res.status(201).json(conversation);
  } catch (err) {
    return res.status(500).json({ error: "Failed to create conversation" });
  }
};

export const getConversationById = async (req: Request, res: Response) => {
  const authUser = await resolveAuthUser(req);
  if (!authUser) return res.status(401).json({ error: "Unauthorized" });
  const id = req.params["id"] as string;

  try {
    const conversation = await prisma.conversation.findFirst({
      where: {
        id,
        ...(authUser.role === "ADMINISTRATOR" ? {} : { userId: authUser.id })
      },
      include: { messages: { orderBy: { createdAt: "asc" } } }
    });

    if (!conversation) {
      return res.status(404).json({ error: "Conversation not found" });
    }

    return res.json(conversation);
  } catch (err) {
    return res.status(500).json({ error: "Failed to fetch conversation" });
  }
};

export const updateConversation = async (req: Request, res: Response) => {
  const authUser = await resolveAuthUser(req);
  if (!authUser) return res.status(401).json({ error: "Unauthorized" });
  const id = req.params["id"] as string;
  const { title } = req.body as { title: string };

  try {
    const existing = await prisma.conversation.findFirst({
      where: {
        id,
        ...(authUser.role === "ADMINISTRATOR" ? {} : { userId: authUser.id })
      }
    });

    if (!existing) {
      return res.status(404).json({ error: "Conversation not found" });
    }

    const updated = await prisma.conversation.update({
      where: { id },
      data: { title: title.trim() }
    });
    return res.json(updated);
  } catch (err) {
    return res.status(500).json({ error: "Failed to update conversation" });
  }
};

export const deleteConversation = async (req: Request, res: Response) => {
  const authUser = await resolveAuthUser(req);
  if (!authUser) return res.status(401).json({ error: "Unauthorized" });
  const id = req.params["id"] as string;

  try {
    const existing = await prisma.conversation.findFirst({
      where: {
        id,
        ...(authUser.role === "ADMINISTRATOR" ? {} : { userId: authUser.id })
      }
    });

    if (!existing) {
      return res.status(404).json({ error: "Conversation not found" });
    }

    await prisma.conversation.delete({ where: { id } });
    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ error: "Failed to delete conversation" });
  }
};

export const addMessage = async (req: Request, res: Response) => {
  const authUser = await resolveAuthUser(req);
  if (!authUser) return res.status(401).json({ error: "Unauthorized" });
  const id = req.params["id"] as string;

  const { role, content, agent, intent, confidence, responseTimeMs, sources } = req.body as {
    role: string;
    content: string;
    agent?: string;
    intent?: string;
    confidence?: number;
    responseTimeMs?: number;
    sources?: object;
  };

  try {
    const existing = await prisma.conversation.findFirst({
      where: {
        id,
        ...(authUser.role === "ADMINISTRATOR" ? {} : { userId: authUser.id })
      }
    });

    if (!existing) {
      return res.status(404).json({ error: "Conversation not found" });
    }

    const message = await prisma.chatMessage.create({
      data: {
        conversationId: id,
        role,
        content,
        agent: agent ?? null,
        intent: intent ?? null,
        confidence: confidence ?? null,
        responseTimeMs: responseTimeMs ?? null,
        sources: sources !== undefined && sources !== null ? (typeof sources === "string" ? sources : JSON.stringify(sources)) : undefined
      }
    });

    await prisma.conversation.update({
      where: { id },
      data: { updatedAt: new Date() }
    });

    return res.status(201).json(message);
  } catch (err) {
    return res.status(500).json({ error: "Failed to append chat message" });
  }
};

