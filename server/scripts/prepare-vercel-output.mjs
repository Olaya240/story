import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
const clientDist = path.resolve(rootDir, "..", "client", "dist");
const publicDir = path.resolve(rootDir, "dist", "public");

fs.rmSync(publicDir, { recursive: true, force: true });
fs.cpSync(clientDist, publicDir, { recursive: true });
