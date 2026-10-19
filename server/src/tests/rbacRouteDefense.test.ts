import assert from "node:assert/strict";
import express from "express";
import { createServer } from "node:http";
import { once } from "node:events";
import { moduleRoutes } from "../routes/moduleRoutes.js";
import { ApiError } from "../middlewares/error.js";

// Helper to start an ephemeral in-process test server mounting moduleRoutes
async function startRbacTestServer() {
  const app = express();
  app.use(express.json());

  // Test authentication middleware: reads X-Test-Role and populates req.user
  app.use((req, _res, next) => {
    const role = req.headers["x-test-role"] as string | undefined;
    if (role) {
      req.user = {
        id: "test-emp-123",
        email: "test@example.com",
        name: "Test User",
        role: role as any,
        department: "Rooms",
        title: "Test Specialist",
        avatar: "https://example.com/avatar.png"
      };
    }
    next();
  });

  // Mount moduleRoutes
  app.use("/api", moduleRoutes);

  // Global error handler matching application error pattern
  app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    if (err instanceof ApiError) {
      res.status(err.statusCode).json({ error: err.message });
      return;
    }
    res.status(500).json({ error: (err as any)?.message || "Internal error" });
  });

  const server = createServer(app);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address() as { port: number };
  const baseUrl = `http://127.0.0.1:${address.port}/api`;

  return {
    baseUrl,
    close: () => server.close()
  };
}

type Check = { name: string; run: () => Promise<void> };
const checks: Check[] = [];
const testCase = (name: string, run: Check["run"]) => checks.push({ name, run });

// Target route definitions under audit
const adminOnlyRoutes = [
  { method: "POST", path: "/courses" },
  { method: "PATCH", path: "/courses/test-id" },
  { method: "DELETE", path: "/courses/test-id" },
  { method: "POST", path: "/courses/test-id/lessons" },
  { method: "PATCH", path: "/courses/test-id/lessons/lesson-id" },
  { method: "DELETE", path: "/courses/test-id/lessons/lesson-id" },
];

const managerOnlyRoutes = [
  { method: "POST", path: "/surveys" },
  { method: "PATCH", path: "/surveys/test-id" },
  { method: "DELETE", path: "/surveys/test-id" },
  { method: "GET", path: "/surveys/test-id/analytics" },
  { method: "GET", path: "/surveys/test-id/export/csv" },
  { method: "POST", path: "/performance/reviews/test-id/manager" },
  { method: "PATCH", path: "/career/jobs/test-id" },
  { method: "PATCH", path: "/career/applications/test-id" },
];

async function run() {
  const { baseUrl, close } = await startRbacTestServer();

  try {
    for (const route of adminOnlyRoutes) {
      testCase(`[RBAC] ${route.method} ${route.path} blocks EMPLOYEE with 403 Insufficient permissions`, async () => {
        const res = await fetch(`${baseUrl}${route.path}`, {
          method: route.method,
          headers: { "Content-Type": "application/json", "X-Test-Role": "EMPLOYEE" },
          body: route.method !== "GET" && route.method !== "DELETE" ? JSON.stringify({}) : undefined
        });
        assert.equal(res.status, 403, `Expected 403 for EMPLOYEE on ${route.method} ${route.path}, got ${res.status}`);
        const data = await res.json() as { error?: string };
        assert.equal(data.error, "You do not have permission to perform this action");
      });

      testCase(`[RBAC] ${route.method} ${route.path} blocks DEPARTMENT_MANAGER with 403 Insufficient permissions`, async () => {
        const res = await fetch(`${baseUrl}${route.path}`, {
          method: route.method,
          headers: { "Content-Type": "application/json", "X-Test-Role": "DEPARTMENT_MANAGER" },
          body: route.method !== "GET" && route.method !== "DELETE" ? JSON.stringify({}) : undefined
        });
        assert.equal(res.status, 403, `Expected 403 for DEPARTMENT_MANAGER on ${route.method} ${route.path}, got ${res.status}`);
        const data = await res.json() as { error?: string };
        assert.equal(data.error, "You do not have permission to perform this action");
      });

      testCase(`[RBAC] ${route.method} ${route.path} allows HR_MANAGER past route authorization`, async () => {
        const res = await fetch(`${baseUrl}${route.path}`, {
          method: route.method,
          headers: { "Content-Type": "application/json", "X-Test-Role": "HR_MANAGER" },
          body: route.method !== "GET" && route.method !== "DELETE" ? JSON.stringify({}) : undefined
        });
        const data = await res.json() as { error?: string };
        assert.notEqual(data.error, "Insufficient permissions", `HR_MANAGER should not be blocked by authorize on ${route.method} ${route.path}`);
      });

      testCase(`[RBAC] ${route.method} ${route.path} allows ADMINISTRATOR past route authorization`, async () => {
        const res = await fetch(`${baseUrl}${route.path}`, {
          method: route.method,
          headers: { "Content-Type": "application/json", "X-Test-Role": "ADMINISTRATOR" },
          body: route.method !== "GET" && route.method !== "DELETE" ? JSON.stringify({}) : undefined
        });
        const data = await res.json() as { error?: string };
        assert.notEqual(data.error, "Insufficient permissions", `ADMINISTRATOR should not be blocked by authorize on ${route.method} ${route.path}`);
      });
    }

    for (const route of managerOnlyRoutes) {
      testCase(`[RBAC] ${route.method} ${route.path} blocks EMPLOYEE with 403 Insufficient permissions`, async () => {
        const res = await fetch(`${baseUrl}${route.path}`, {
          method: route.method,
          headers: { "Content-Type": "application/json", "X-Test-Role": "EMPLOYEE" },
          body: route.method !== "GET" && route.method !== "DELETE" ? JSON.stringify({}) : undefined
        });
        assert.equal(res.status, 403, `Expected 403 for EMPLOYEE on ${route.method} ${route.path}, got ${res.status}`);
        const data = await res.json() as { error?: string };
        assert.equal(data.error, "You do not have permission to perform this action");
      });

      testCase(`[RBAC] ${route.method} ${route.path} allows DEPARTMENT_MANAGER past route authorization`, async () => {
        const res = await fetch(`${baseUrl}${route.path}`, {
          method: route.method,
          headers: { "Content-Type": "application/json", "X-Test-Role": "DEPARTMENT_MANAGER" },
          body: route.method !== "GET" && route.method !== "DELETE" ? JSON.stringify({}) : undefined
        });
        const data = await res.json() as { error?: string };
        assert.notEqual(data.error, "Insufficient permissions", `DEPARTMENT_MANAGER should not be blocked by authorize on ${route.method} ${route.path}`);
      });

      testCase(`[RBAC] ${route.method} ${route.path} allows HR_MANAGER past route authorization`, async () => {
        const res = await fetch(`${baseUrl}${route.path}`, {
          method: route.method,
          headers: { "Content-Type": "application/json", "X-Test-Role": "HR_MANAGER" },
          body: route.method !== "GET" && route.method !== "DELETE" ? JSON.stringify({}) : undefined
        });
        const data = await res.json() as { error?: string };
        assert.notEqual(data.error, "Insufficient permissions", `HR_MANAGER should not be blocked by authorize on ${route.method} ${route.path}`);
      });

      testCase(`[RBAC] ${route.method} ${route.path} allows ADMINISTRATOR past route authorization`, async () => {
        const res = await fetch(`${baseUrl}${route.path}`, {
          method: route.method,
          headers: { "Content-Type": "application/json", "X-Test-Role": "ADMINISTRATOR" },
          body: route.method !== "GET" && route.method !== "DELETE" ? JSON.stringify({}) : undefined
        });
        const data = await res.json() as { error?: string };
        assert.notEqual(data.error, "Insufficient permissions", `ADMINISTRATOR should not be blocked by authorize on ${route.method} ${route.path}`);
      });
    }

    let passed = 0;
    let failed = 0;
    for (const check of checks) {
      try {
        await check.run();
        passed++;
        process.stdout.write(`PASS ${check.name}\n`);
      } catch (err) {
        failed++;
        process.stdout.write(`FAIL ${check.name}: ${(err as Error).message}\n`);
      }
    }

    process.stdout.write(`\nTotal: ${checks.length}, Passed: ${passed}, Failed: ${failed}\n`);
    if (failed > 0) {
      process.exit(1);
    }
  } finally {
    close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
