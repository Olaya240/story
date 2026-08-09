import { Request, Response } from "express";
import { prisma } from "../database/prismaClient.js";

// Use any cast for new models (Conversation, ChatMessage) until `prisma generate` runs
const db = prisma as any;

interface MemoryMessage {
  id: string;
  conversationId: string;
  role: string;
  content: string;
  agent?: string | null;
  intent?: string | null;
  confidence?: number | null;
  responseTimeMs?: number | null;
  sources?: any;
  createdAt: string;
}

interface MemoryConversation {
  id: string;
  title: string;
  userId: string;
  createdAt: string;
  updatedAt: string;
  messages: MemoryMessage[];
}

let memoryConversations: MemoryConversation[] = [
  {
    id: "convo-001",
    title: "HR Policy Inquiry",
    userId: "emp-001",
    createdAt: new Date(Date.now() - 3600 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 1800 * 1000).toISOString(),
    messages: [
      { id: "m-1", conversationId: "convo-001", role: "user", content: "What is the annual leave rollover policy?", createdAt: new Date(Date.now() - 3600 * 1000).toISOString() },
      { id: "m-2", conversationId: "convo-001", role: "ai", content: "Employees may carry forward up to **5 unused paid leave days** per calendar year with manager approval.", agent: "HRPolicyAgent", intent: "HR_POLICY", confidence: 0.96, responseTimeMs: 380, createdAt: new Date(Date.now() - 3500 * 1000).toISOString() }
    ]
  }
];

export const getConversations = async (req: Request, res: Response) => {
  const userId = req.user?.id || "emp-001";
  try {
    const conversations = await db.conversation.findMany({
      where: { userId },
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        title: true,
        updatedAt: true,
        _count: { select: { messages: true } }
      }
    });
    return res.json(conversations);
  } catch {
    // Fallback to in-memory conversations
    const userConvos = memoryConversations
      .filter(c => c.userId === userId || userId === "emp-001")
      .map(c => ({
        id: c.id,
        title: c.title,
        updatedAt: c.updatedAt,
        _count: { messages: c.messages.length }
      }));
    return res.json(userConvos);
  }
};

export const createConversation = async (req: Request, res: Response) => {
  const userId = req.user?.id || "emp-001";
  const { title } = req.body as { title?: string };
  const newTitle = title || "New Conversation";

  try {
    const conversation = await db.conversation.create({
      data: { title: newTitle, userId }
    });
    return res.status(201).json(conversation);
  } catch {
    // Fallback to memory
    const newConvo: MemoryConversation = {
      id: `convo-${Date.now()}`,
      title: newTitle,
      userId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      messages: []
    };
    memoryConversations.unshift(newConvo);
    return res.status(201).json(newConvo);
  }
};

export const getConversationById = async (req: Request, res: Response) => {
  const userId = req.user?.id || "emp-001";
  const id = req.params["id"] as string;

  try {
    const conversation = await db.conversation.findUnique({
      where: { id },
      include: { messages: { orderBy: { createdAt: "asc" } } }
    });
    if (conversation) return res.json(conversation);
  } catch {
    // Fallthrough to memory
  }

  const memoryConvo = memoryConversations.find(c => c.id === id);
  if (memoryConvo) return res.json(memoryConvo);

  return res.status(404).json({ error: "Conversation not found" });
};

export const updateConversation = async (req: Request, res: Response) => {
  const id = req.params["id"] as string;
  const { title } = req.body as { title: string };

  try {
    const updated = await db.conversation.update({ where: { id }, data: { title } });
    return res.json(updated);
  } catch {
    // Fallback
    const target = memoryConversations.find(c => c.id === id);
    if (target) {
      target.title = title;
      target.updatedAt = new Date().toISOString();
      return res.json(target);
    }
    return res.json({ id, title, updatedAt: new Date().toISOString() });
  }
};

export const deleteConversation = async (req: Request, res: Response) => {
  const id = req.params["id"] as string;

  try {
    await db.conversation.delete({ where: { id } });
    return res.json({ success: true });
  } catch {
    // Fallback
    memoryConversations = memoryConversations.filter(c => c.id !== id);
    return res.json({ success: true });
  }
};

export const addMessage = async (req: Request, res: Response) => {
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

  const newMsg: MemoryMessage = {
    id: `msg-${Date.now()}`,
    conversationId: id,
    role,
    content,
    agent: agent ?? null,
    intent: intent ?? null,
    confidence: confidence ?? null,
    responseTimeMs: responseTimeMs ?? null,
    sources: sources ?? undefined,
    createdAt: new Date().toISOString()
  };

  // Always append to memory fallback
  const target = memoryConversations.find(c => c.id === id);
  if (target) {
    target.messages.push(newMsg);
    target.updatedAt = new Date().toISOString();
  }

  try {
    const message = await db.chatMessage.create({
      data: {
        conversationId: id,
        role,
        content,
        agent: agent ?? null,
        intent: intent ?? null,
        confidence: confidence ?? null,
        responseTimeMs: responseTimeMs ?? null,
        sources: sources ?? undefined
      }
    });
    await db.conversation.update({ where: { id }, data: { updatedAt: new Date() } });
    return res.status(201).json(message);
  } catch {
    return res.status(201).json(newMsg);
  }
};
