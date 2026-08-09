import { v2 as cloudinary } from "cloudinary";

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
          format: result.format
        });
      }
    );
    stream.end(buffer);
  });
};

export const processFileUpload = async (
  file: { originalname: string; mimetype: string; buffer?: Buffer; size?: number }
): Promise<UploadResult> => {
  const hasCloudinary =
    process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET;

  const fileType = detectFileType(file.mimetype);

  if (hasCloudinary && file.buffer) {
    return uploadToCloudinary(file.buffer, file.originalname, file.mimetype);
  }

  // Demo fallback
  const DEMO_URLS: Record<string, string> = {
    Image: "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80",
    PDF: "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf",
    Video: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
    Document: "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf"
  };

  return {
    fileUrl: DEMO_URLS[fileType] ?? DEMO_URLS["Document"]!,
    publicId: `demo/${Date.now()}`,
    fileName: file.originalname,
    fileType,
    size: file.size || 1024 * 150
  };
};
