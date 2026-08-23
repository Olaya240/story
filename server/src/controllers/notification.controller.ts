import { Request, Response } from "express";
import { prisma } from "../database/prismaClient.js";

async function resolveAuthUser(req: Request) {
  const employeeId = req.user?.id;
  if (!employeeId) return null;
  return await prisma.user.findFirst({
    where: { OR: [{ employeeId }, { id: employeeId }] }
  });
}

export const listNotifications = async (req: Request, res: Response) => {
  const user = await resolveAuthUser(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });

  try {
    const notifications = await prisma.notification.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 100
    });
    return res.json({ data: notifications });
  } catch (err) {
    return res.status(500).json({ error: "Failed to fetch notifications" });
  }
};

export const markNotificationRead = async (req: Request, res: Response) => {
  const user = await resolveAuthUser(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });
  const id = req.params["id"] as string;

  try {
    const existing = await prisma.notification.findFirst({
      where: { id, userId: user.id }
    });
    if (!existing) {
      return res.status(404).json({ error: "Notification not found" });
    }

    const updated = await prisma.notification.update({
      where: { id },
      data: { read: true }
    });
    return res.json({ data: updated });
  } catch (err) {
    return res.status(500).json({ error: "Failed to mark notification as read" });
  }
};

export const markAllNotificationsRead = async (req: Request, res: Response) => {
  const user = await resolveAuthUser(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });

  try {
    await prisma.notification.updateMany({
      where: { userId: user.id, read: false },
      data: { read: true }
    });
    const notifications = await prisma.notification.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" }
    });
    return res.json({ data: notifications });
  } catch (err) {
    return res.status(500).json({ error: "Failed to mark all notifications as read" });
  }
};

export const deleteNotification = async (req: Request, res: Response) => {
  const user = await resolveAuthUser(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });
  const id = req.params["id"] as string;

  try {
    const existing = await prisma.notification.findFirst({
      where: { id, userId: user.id }
    });
    if (!existing) {
      return res.status(404).json({ error: "Notification not found" });
    }

    await prisma.notification.delete({ where: { id } });
    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ error: "Failed to delete notification" });
  }
};

export const clearAllNotifications = async (req: Request, res: Response) => {
  const user = await resolveAuthUser(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });

  try {
    await prisma.notification.deleteMany({ where: { userId: user.id } });
    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ error: "Failed to clear notifications" });
  }
};

export const getUnreadCount = async (req: Request, res: Response) => {
  const user = await resolveAuthUser(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });

  try {
    const count = await prisma.notification.count({ where: { userId: user.id, read: false } });
    return res.json({ count });
  } catch (err) {
    return res.status(500).json({ error: "Failed to fetch unread count" });
  }
};

export const createNotificationForUser = async (
  userIdOrEmployeeId: string,
  title: string,
  type: string,
  body?: string,
  link?: string
) => {
  const user = await prisma.user.findFirst({
    where: { OR: [{ id: userIdOrEmployeeId }, { employeeId: userIdOrEmployeeId }] }
  });
  const targetUserId = user?.id || userIdOrEmployeeId;

  return await prisma.notification.create({
    data: { userId: targetUserId, title, type, body, link }
  });
};

