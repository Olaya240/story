type AppHandler = (req: any, res: any) => unknown;
type AppLoader = () => Promise<AppHandler>;

export const createVercelHandler = (loadApp: AppLoader = async () => {
  const mod = await import("../server/src/app.js");
  return mod.app;
}) => {
  let appInstance: AppHandler | undefined;

  return async function handler(req: any, res: any) {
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
      if (!appInstance) appInstance = await loadApp();
      return appInstance(req, res);
    } catch (err: any) {
      console.error("SERVER_INITIALIZATION_ERROR", err);
      return res.status(500).json({ error: "SERVER_INITIALIZATION_ERROR" });
    }
  };
};

export default createVercelHandler();
