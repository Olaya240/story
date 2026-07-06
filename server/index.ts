import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createApp } from "./src/app.js";

const dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.join(dirname, "public");
const indexHtml = path.join(publicDir, "index.html");

const app = createApp({
  configureStatic(server) {
    server.use(express.static(publicDir));
    server.get("*", (req, res, next) => {
      if (req.path.startsWith("/api") || req.path === "/health") {
        next();
        return;
      }

      res.sendFile(indexHtml);
    });
  },
});

export default app;
