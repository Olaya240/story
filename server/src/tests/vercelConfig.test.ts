import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

test("Vercel routing contract keeps function rewrites before the SPA fallback", async () => {
  const configPath = fileURLToPath(new URL("../../../vercel.json", import.meta.url));
  const config = JSON.parse(await readFile(configPath, "utf8")) as {
    rewrites: Array<{ source: string; destination: string }>;
    functions: Record<string, unknown>;
  };

  assert.ok(config.functions["api/index.ts"]);
  assert.deepEqual(config.rewrites, [
    { source: "/api/(.*)", destination: "/api/$1" },
    { source: "/health", destination: "/api/health" },
    { source: "/health/", destination: "/api/health" },
    { source: "/health/ready", destination: "/api/health/ready" },
    { source: "/health/ready/", destination: "/api/health/ready" },
    { source: "/((?!api/|health|assets/|images/|videos/|favicon\\.ico).*)", destination: "/index.html" }
  ]);
  assert.equal(config.rewrites.at(-1)?.destination, "/index.html");
});
