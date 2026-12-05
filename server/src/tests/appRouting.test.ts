import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createServer } from "node:http";
import { once } from "node:events";
import { after, test } from "node:test";
import type { RequestHandler } from "express";

const originalCwd = process.cwd();
const isolatedEnvKeys = [
  "NODE_ENV", "JWT_SECRET", "CLIENT_ORIGIN",
  "UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN", "SMTP_HOST", "SMTP_PORT",
  "SMTP_SECURE", "SMTP_FROM", "SMTP_USER", "SMTP_PASSWORD"
];
const originalEnv = new Map(isolatedEnvKeys.map((key) => [key, {
  present: Object.prototype.hasOwnProperty.call(process.env, key),
  value: process.env[key]
}]));
let isolatedCwd: string | undefined;
let cleanupFinished = false;
const closeServerCallbacks = new Set<() => Promise<void>>();

const restoreProcessState = () => {
  if (process.cwd() !== originalCwd) process.chdir(originalCwd);
  for (const [key, snapshot] of originalEnv) {
    if (snapshot.present) process.env[key] = snapshot.value;
    else delete process.env[key];
  }
};

const cleanup = async () => {
  if (cleanupFinished) return;
  cleanupFinished = true;
  const failures: unknown[] = [];
  for (const closeServer of [...closeServerCallbacks]) {
    try { await closeServer(); } catch (error) { failures.push(error); }
  }
  restoreProcessState();
  if (isolatedCwd) {
    try { await rm(isolatedCwd, { recursive: true, force: true }); }
    catch (error) { failures.push(error); }
    isolatedCwd = undefined;
  }
  if (failures.length) throw new AggregateError(failures, "Routing test cleanup failed");
};

after(cleanup);

let createApp: typeof import("../app.js")["createApp"];
let createPrismaReadinessChecks: typeof import("../app.js")["createPrismaReadinessChecks"];
let env: typeof import("../config/env.js")["env"];
try {
  isolatedCwd = await mkdtemp(join(tmpdir(), "story-app-routing-"));
  process.chdir(isolatedCwd);
  process.env.NODE_ENV = "test";
  process.env.JWT_SECRET = "isolated-routing-test-secret-value";
  process.env.CLIENT_ORIGIN = "http://localhost:5173";
  for (const key of isolatedEnvKeys.slice(3)) delete process.env[key];

  const appModule = await import("../app.js");
  createApp = appModule.createApp;
  createPrismaReadinessChecks = appModule.createPrismaReadinessChecks;
  ({ env } = await import("../config/env.js"));
} catch (error) {
  restoreProcessState();
  await cleanup();
  throw error;
} finally {
  restoreProcessState();
}

const startServer = async (app: ReturnType<typeof createApp>) => {
  const server = createServer(app);
  const close = () => new Promise<void>((resolve, reject) => {
    if (!server.listening) { closeServerCallbacks.delete(close); resolve(); return; }
    server.close((err) => {
      closeServerCallbacks.delete(close);
      if (err) reject(err); else resolve();
    });
  });
  closeServerCallbacks.add(close);
  server.listen(0, "127.0.0.1");
  try {
    await once(server, "listening");
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("Could not start isolated app server");
    return { url: `http://127.0.0.1:${address.port}`, close };
  } catch (error) {
    await close();
    throw error;
  }
};

const successfulChecks = () => ({
  queryDatabase: async () => undefined,
  countUsers: async () => 7,
  findEmployee: async () => ({ id: "synthetic-employee" })
});

test("readiness aliases return ready when all injected database checks pass", async () => {
  const srv = await startServer(createApp({ readinessChecks: successfulChecks() }));
  try {
    for (const path of ["/health/ready", "/api/health/ready"]) {
      const response = await fetch(`${srv.url}${path}`);
      const body = await response.json() as Record<string, unknown>;
      assert.equal(response.status, 200);
      assert.equal(body.status, "ready");
      assert.equal(body.database, "connected");
      assert.equal(body.users, 7);
    }
  } finally { await srv.close(); }
});

test("default Prisma readiness adapter issues all three expected checks", async () => {
  const calls: string[] = [];
  let query = "";
  let employeeArgs: unknown;
  const checks = createPrismaReadinessChecks({
    $queryRaw: async (parts) => { calls.push("query"); query = parts.join(""); return [{ result: 1 }]; },
    user: { count: async () => { calls.push("count"); return 3; } },
    employee: { findFirst: async (args) => { calls.push("employee"); employeeArgs = args; return { id: "synthetic" }; } }
  });

  await checks.queryDatabase();
  assert.equal(await checks.countUsers(), 3);
  await checks.findEmployee();
  assert.deepEqual(calls, ["query", "count", "employee"]);
  assert.equal(query, "SELECT 1");
  assert.deepEqual(employeeArgs, { select: { id: true } });
});

test("production construction rejects readiness and authenticator overrides", () => {
  const originalNodeEnv = env.NODE_ENV;
  env.NODE_ENV = "production";
  try {
    assert.throws(
      () => createApp({ readinessChecks: successfulChecks() }),
      /Test-only app dependencies cannot be configured in production/
    );
    assert.throws(
      () => createApp({ testAuthenticator: (_req, _res, next) => next() }),
      /Test-only app dependencies cannot be configured in production/
    );
  } finally {
    env.NODE_ENV = originalNodeEnv;
  }
});

test("each readiness dependency failure returns generic 503 without error details", async () => {
  const failingChecks = [
    { ...successfulChecks(), queryDatabase: async () => { throw new Error("synthetic query detail"); } },
    { ...successfulChecks(), countUsers: async () => { throw new Error("synthetic user detail"); } },
    { ...successfulChecks(), findEmployee: async () => { throw new Error("synthetic employee detail"); } }
  ];
  for (const checks of failingChecks) {
    const srv = await startServer(createApp({ readinessChecks: checks }));
    try {
      const response = await fetch(`${srv.url}/health/ready`);
      const raw = await response.text();
      const body = JSON.parse(raw) as Record<string, unknown>;
      assert.equal(response.status, 503);
      assert.equal(body.status, "unhealthy");
      assert.equal(body.database, "disconnected");
      assert.ok(!raw.includes("synthetic"));
    } finally { await srv.close(); }
  }
});

test("liveness aliases do not invoke injected readiness operations", async () => {
  let calls = 0;
  const checks = {
    queryDatabase: async () => { calls++; },
    countUsers: async () => { calls++; return 0; },
    findEmployee: async () => { calls++; return null; }
  };
  const srv = await startServer(createApp({ readinessChecks: checks }));
  try {
    for (const path of ["/health", "/api/health"]) {
      assert.equal((await fetch(`${srv.url}${path}`)).status, 200);
    }
    assert.equal(calls, 0);
  } finally { await srv.close(); }
});

test("empty login bodies are rejected by validation through both mounted aliases", async () => {
  const srv = await startServer(createApp({ readinessChecks: successfulChecks() }));
  try {
    for (const path of ["/api/auth/login", "/auth/login"]) {
      const response = await fetch(`${srv.url}${path}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{}"
      });
      const body = await response.json() as { message?: string };
      assert.equal(response.status, 422);
      assert.equal(body.message, "Validation failed");
    }
  } finally { await srv.close(); }
});

test("test authenticator reaches the real Express 404 for an unknown API path", async () => {
  let authenticationPasses = 0;
  const testAuthenticator: RequestHandler = (req, _res, next) => {
    authenticationPasses++;
    req.user = {
      id: "synthetic-employee",
      name: "Synthetic User",
      email: "routing@example.test",
      role: "EMPLOYEE",
      department: "Testing" as never,
      title: "Test",
      avatar: ""
    };
    next();
  };
  const srv = await startServer(createApp({ testAuthenticator }));
  try {
    const response = await fetch(`${srv.url}/api/__routing_test_missing__`);
    const body = await response.json() as { message?: string };
    assert.equal(response.status, 404);
    assert.equal(body.message, "Route not found");
    assert.equal(authenticationPasses, 2);
  } finally { await srv.close(); }
});
