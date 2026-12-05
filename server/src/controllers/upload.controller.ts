import { Request, Response } from "express";
import multer, { FileFilterCallback } from "multer";
import { prisma } from "../database/prismaClient.js";
import { deleteFromCloudinary, processFileUpload } from "../services/uploadService.js";
import { ApiError } from "../middlewares/error.js";

// Configure multer to use memory storage (for Cloudinary streaming)
const storage = multer.memoryStorage();
const MAX_UPLOAD_SIZE = 100 * 1024 * 1024;

export const upload = multer({
  storage,
  // Multer reports LIMIT_FILE_SIZE when size reaches its configured boundary.
  // Permit one sentinel byte so the inclusive 100 MiB application limit can be
  // enforced consistently below.
  limits: { fileSize: MAX_UPLOAD_SIZE + 1 },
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
    const extensionByMime: Record<string, string[]> = {
      "image/jpeg": [".jpg", ".jpeg"], "image/png": [".png"], "image/webp": [".webp"], "image/gif": [".gif"],
      "application/pdf": [".pdf"], "video/mp4": [".mp4"], "video/webm": [".webm"], "video/quicktime": [".mov"],
      "application/msword": [".doc"], "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"]
    };
    const ext = file.originalname.toLowerCase().slice(file.originalname.lastIndexOf("."));
    if (allowed.includes(file.mimetype) && extensionByMime[file.mimetype]?.includes(ext)) {
      cb(null, true);
    } else {
      cb(new ApiError(415, "Unsupported file type"));
    }
  }
});

export const handleFileUpload = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ error: "Unauthorized" });

    const file = (req as any).file as Express.Multer.File | undefined;
    if (!file) return res.status(400).json({ error: "No file provided" });
    if (file.size > MAX_UPLOAD_SIZE) {
      return res.status(413).json({ error: "Uploaded file exceeds the 100 MiB limit" });
    }
    if (!hasValidSignature(file.buffer, file.mimetype)) {
      return res.status(400).json({ error: "File content does not match its declared type" });
    }

    const result = await processFileUpload({
      originalname: file.originalname,
      mimetype: file.mimetype,
      buffer: file.buffer,
      size: file.size
    });

    const user = await prisma.user.findFirst({
      where: { OR: [{ employeeId: userId }, { id: userId }] }
    });
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    if (!result.resourceType) throw new ApiError(500, "Upload provider metadata is incomplete");

    let record;
    try {
      record = await prisma.fileUpload.create({
        data: {
          userId: user.id,
          fileName: result.fileName,
          fileType: result.fileType,
          fileUrl: result.fileUrl,
          size: result.size,
          cloudinaryPublicId: result.publicId,
          cloudinaryResourceType: result.resourceType
        }
      });
    } catch (databaseError) {
      try {
        await deleteFromCloudinary(result.publicId, result.resourceType);
      } catch {
        console.error("Cloudinary compensation failed after upload persistence error");
      }
      throw databaseError;
    }
    return res.status(201).json({ ...result, id: record.id });
  } catch (error) {
    console.error("File upload error:", error);
    const status = typeof error === "object" && error !== null && "statusCode" in error
      ? Number((error as { statusCode: number }).statusCode) : 500;
    return res.status(status).json({ error: status === 503 ? "File storage is unavailable" : "Failed to upload file" });
  }
};

function hasValidSignature(buffer: Buffer, mime: string): boolean {
  if (!buffer.length) return false;
  if (mime === "application/pdf") return buffer.subarray(0, 5).toString("ascii") === "%PDF-";
  if (mime === "image/png") return buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (mime === "image/jpeg") return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  if (mime === "image/gif") return ["GIF87a", "GIF89a"].includes(buffer.subarray(0, 6).toString("ascii"));
  if (mime === "image/webp") return buffer.subarray(0, 4).toString("ascii") === "RIFF" && buffer.subarray(8, 12).toString("ascii") === "WEBP";
  if (mime === "application/msword") return buffer.subarray(0, 8).equals(Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]));
  if (mime === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") return buffer.subarray(0, 2).toString("ascii") === "PK";
  // MP4/MOV are ISO base media files with an `ftyp` box; WebM uses EBML.
  if (["video/mp4", "video/quicktime"].includes(mime)) return buffer.subarray(4, 8).toString("ascii") === "ftyp";
  if (mime === "video/webm") return buffer.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]));
  return false;
}

export const listFileUploads = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ error: "Unauthorized" });

    const user = await prisma.user.findFirst({
      where: { OR: [{ employeeId: userId }, { id: userId }] }
    });

    if (!user) {
      return res.json({ data: [] });
    }

    const files = await prisma.fileUpload.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 50
    });
    return res.json({ data: files });
  } catch (error) {
    return res.status(500).json({ error: "Failed to fetch files" });
  }
};

export const deleteFileUpload = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ error: "Unauthorized" });

    const user = await prisma.user.findFirst({
      where: { OR: [{ employeeId: userId }, { id: userId }] }
    });
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    const id = req.params["id"] as string;

    const file = await prisma.fileUpload.findFirst({
      where: {
        id,
        ...(user.role === "ADMINISTRATOR" ? {} : { userId: user.id })
      }
    });

    if (!file) {
      return res.status(404).json({ error: "File upload not found" });
    }

    if (!file.cloudinaryPublicId || !file.cloudinaryResourceType) {
      return res.status(409).json({ error: "File storage cleanup metadata is unavailable" });
    }

    await deleteFromCloudinary(file.cloudinaryPublicId, file.cloudinaryResourceType as "image" | "video" | "raw");

    await prisma.fileUpload.delete({ where: { id } });
    return res.json({ success: true });
  } catch (error) {
    const status = error instanceof ApiError ? error.statusCode : 500;
    return res.status(status).json({ error: status === 503 ? "File storage cleanup is unavailable" : "Failed to delete file" });
  }
};
