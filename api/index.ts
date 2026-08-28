import { app } from "../server/src/app.js";

export default function handler(req: any, res: any) {
  if (req.url === "/api/health" || req.url === "/health") {
    return res.status(200).json({
      status: "ok",
      service: "story-connect-api",
      timestamp: new Date().toISOString()
    });
  }
  return app(req, res);
}
