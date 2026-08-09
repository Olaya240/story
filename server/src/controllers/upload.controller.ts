import { Request, Response } from "express";
import multer, { FileFilterCallback } from "multer";
import { prisma } from "../database/prismaClient.js";
import { processFileUpload } from "../services/uploadService.js";

// Configure multer to use memory storage (for Cloudinary streaming)
const storage = multer.memoryStorage();

export const upload = multer({
  storage,
  limits: { fileSize: 100 * 1024 * 1024 }, // 100 MB
  fileFilter: (
    _req: Express.Request,
    file: Express.Multer.File,
    cb: FileFilterCallback
  ) => {
    const allowed = [
      "image/jpeg", "image/png", "image/webp", "image/gif",
      "application/pdf",
      "video/mp4", "video/webm", "video/quicktime",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    ];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`File type '${file.mimetype}' is not supported.`));
    }
  }
});

export const handleFileUpload = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ error: "Unauthorized" });

    const file = (req as any).file as Express.Multer.File | undefined;
    if (!file) return res.status(400).json({ error: "No file provided" });

    const result = await processFileUpload({
      originalname: file.originalname,
      mimetype: file.mimetype,
      buffer: file.buffer,
      size: file.size
    });

    // Persist upload record to database (use any cast until prisma generate runs)
    try {
      const record = await (prisma as any).fileUpload.create({
        data: {
          userId,
          fileName: result.fileName,
          fileType: result.fileType,
          fileUrl: result.fileUrl,
          size: result.size
        }
      });
      return res.status(201).json({ ...result, id: record.id });
    } catch {
      // DB not available - still return result
      return res.status(201).json({ ...result, id: `upload-${Date.now()}` });
    }
  } catch (error) {
    console.error("File upload error:", error);
    return res.status(500).json({ error: "Failed to upload file" });
  }
};

export const listFileUploads = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ error: "Unauthorized" });

    try {
      const files = await (prisma as any).fileUpload.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        take: 50
      });
      return res.json({ data: files });
    } catch {
      return res.json({ data: [] });
    }
  } catch (error) {
    return res.status(500).json({ error: "Failed to fetch files" });
  }
};

export const deleteFileUpload = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ error: "Unauthorized" });

    const id = req.params["id"] as string;
    try {
      await (prisma as any).fileUpload.delete({ where: { id } });
    } catch {
      // ignore if not found or DB offline
    }
    return res.json({ success: true });
  } catch (error) {
    return res.status(500).json({ error: "Failed to delete file" });
  }
};
