import { v2 as cloudinary } from "cloudinary";
import { ApiError } from "../middlewares/error.js";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true
});

export interface UploadResult {
  fileUrl: string;
  publicId: string;
  fileName: string;
  fileType: "Image" | "PDF" | "Video" | "Document";
  size: number;
  format?: string;
  resourceType?: "image" | "video" | "raw";
}

function detectFileType(mimetype: string): "Image" | "PDF" | "Video" | "Document" {
  if (mimetype.startsWith("image/")) return "Image";
  if (mimetype === "application/pdf") return "PDF";
  if (mimetype.startsWith("video/")) return "Video";
  return "Document";
}

export const uploadToCloudinary = (
  buffer: Buffer,
  originalname: string,
  mimetype: string
): Promise<UploadResult> => {
  const fileType = detectFileType(mimetype);
  const resourceType = fileType === "Video" ? "video" : fileType === "Image" ? "image" : "raw";
  const folder = `story-connect/${fileType.toLowerCase()}s`;

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: resourceType,
        public_id: `${Date.now()}-${originalname.replace(/[^a-zA-Z0-9.-]/g, "_")}`,
        overwrite: false,
        tags: ["story-connect"]
      },
      (error, result) => {
        if (error || !result) return reject(error || new Error("Upload failed"));
        resolve({
          fileUrl: result.secure_url,
          publicId: result.public_id,
          fileName: originalname,
          fileType,
          size: result.bytes,
          format: result.format,
          resourceType
        });
      }
    );
    stream.end(buffer);
  });
};

export const deleteFromCloudinary = async (
  publicId: string,
  resourceType: "image" | "video" | "raw"
): Promise<void> => {
  const configured = process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET;
  if (!configured) throw new ApiError(503, "File storage cleanup is unavailable");
  if (!publicId || !resourceType) throw new ApiError(409, "Provider deletion metadata is unavailable");
  try {
    const result = await cloudinary.uploader.destroy(publicId, {
      resource_type: resourceType,
      invalidate: true
    });
    if (result.result !== "ok" && result.result !== "not found") {
      throw new Error("Provider did not confirm deletion");
    }
  } catch {
    throw new ApiError(503, "File storage cleanup is unavailable");
  }
};

export const processFileUpload = async (
  file: { originalname: string; mimetype: string; buffer?: Buffer; size?: number }
): Promise<UploadResult> => {
  const hasCloudinary =
    process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET;

  if (!hasCloudinary) {
    throw new ApiError(503, "File storage is unavailable");
  }
  if (!file.buffer?.length) throw new ApiError(400, "Uploaded file is empty");
  return uploadToCloudinary(file.buffer, file.originalname, file.mimetype);
};
