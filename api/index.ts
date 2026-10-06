let appInstance: any;

export default async function handler(req: any, res: any) {
  const rawUrl = req.url || "";
  const pathname = rawUrl.split("?")[0].replace(/\/+$/, "") || "/";

  if (pathname === "/api/health" || pathname === "/health") {
    return res.status(200).json({
      status: "ok",
      service: "story-connect-api",
      timestamp: new Date().toISOString()
    });
  }

  try {
    if (!appInstance) {
      const mod = await import("../server/src/app.js");
      appInstance = mod.app;
    }
    return appInstance(req, res);
  } catch (err: any) {
    console.error("SERVER_INITIALIZATION_ERROR", err);
    return res.status(500).json({ error: "SERVER_INITIALIZATION_ERROR" });
  }
}
