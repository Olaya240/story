import { Request, Response } from "express";
import { prisma } from "../database/prismaClient.js";

// In-memory fallback state if PostgreSQL is offline or unseeded
let memoryNotifications: Array<{
  id: string;
  userId: string;
  type: string;
  title: string;
  body?: string;
  link?: string;
  read: boolean;
  createdAt: string;
}> = [
  { id: "note-001", userId: "emp-001", type: "Recognition", title: "Rehab recognized Youssef", body: "Service Star badge awarded for Guest Delight.", read: false, createdAt: new Date(Date.now() - 12 * 60000).toISOString() },
  { id: "note-002", userId: "emp-001", type: "Training", title: "Luxury Service Recovery due Friday", body: "Please complete your mandatory course module.", read: false, createdAt: new Date(Date.now() - 3600 * 1000).toISOString() },
  { id: "note-003", userId: "emp-001", type: "Survey", title: "June Employee Pulse closes soon", body: "Your feedback matters. Takes 3 minutes.", read: true, createdAt: new Date(Date.now() - 86400 * 1000).toISOString() },
  { id: "note-004", userId: "emp-001", type: "Promotion", title: "Career Promotion review approved", body: "Bassma Elmekkaoui was nominated for Rooms Lead.", read: true, createdAt: new Date(Date.now() - 172800 * 1000).toISOString() }
];

const db = prisma as any;

export const listNotifications = async (req: Request, res: Response) => {
  const userId = req.user?.id || "emp-001";
  try {
    const notifications = await db.notification.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 100
    });
    return res.json({ data: notifications });
  } catch {
    const userNotes = memoryNotifications.filter(n => n.userId === userId || userId === "emp-001");
    return res.json({ data: userNotes });
  }
};

export const markNotificationRead = async (req: Request, res: Response) => {
  const userId = req.user?.id || "emp-001";
  const id = req.params["id"] as string;
  try {
    const updated = await db.notification.update({
      where: { id },
      data: { read: true }
    });
    return res.json({ data: updated });
  } catch {
    memoryNotifications = memoryNotifications.map(n => n.id === id ? { ...n, read: true } : n);
    const item = memoryNotifications.find(n => n.id === id);
    return res.json({ data: item || { id, read: true } });
  }
};

export const markAllNotificationsRead = async (req: Request, res: Response) => {
  const userId = req.user?.id || "emp-001";
  try {
    await db.notification.updateMany({
      where: { userId, read: false },
      data: { read: true }
    });
    const notifications = await db.notification.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" }
    });
    return res.json({ data: notifications });
  } catch {
    memoryNotifications = memoryNotifications.map(n => ({ ...n, read: true }));
    return res.json({ data: memoryNotifications });
  }
};

export const deleteNotification = async (req: Request, res: Response) => {
  const id = req.params["id"] as string;
  try {
    await db.notification.delete({ where: { id } });
    return res.json({ success: true });
  } catch {
    memoryNotifications = memoryNotifications.filter(n => n.id !== id);
    return res.json({ success: true });
  }
};

export const clearAllNotifications = async (req: Request, res: Response) => {
  const userId = req.user?.id || "emp-001";
  try {
    await db.notification.deleteMany({ where: { userId } });
    return res.json({ success: true });
  } catch {
    memoryNotifications = [];
    return res.json({ success: true });
  }
};

export const getUnreadCount = async (req: Request, res: Response) => {
  const userId = req.user?.id || "emp-001";
  try {
    const count = await db.notification.count({ where: { userId, read: false } });
    return res.json({ count });
  } catch {
    const count = memoryNotifications.filter(n => !n.read).length;
    return res.json({ count });
  }
};

export const createNotificationForUser = async (
  userId: string,
  title: string,
  type: string,
  body?: string,
  link?: string
) => {
  const newNote = {
    id: `note-${Date.now()}`,
    userId,
    title,
    type,
    body,
    link,
    read: false,
    createdAt: new Date().toISOString()
  };
  memoryNotifications.unshift(newNote);

  try {
    return await db.notification.create({
      data: { userId, title, type, body, link }
    });
  } catch {
    return newNote;
  }
};
