import type { VercelRequest, VercelResponse } from "@vercel/node";
import { app } from "../server/src/app.js";

export default function handler(req: VercelRequest, res: VercelResponse) {
  try {
    return app(req, res);
  } catch (error: any) {
    console.error("API Gateway Exception:", error);
    return res.status(500).json({
      status: "error",
      message: error?.message || "Internal serverless function error",
      details: String(error)
    });
  }
}
