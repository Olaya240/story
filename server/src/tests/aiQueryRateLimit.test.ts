/**
 * aiQueryRateLimit.test.ts
 *
 * Focused integration tests for the SEC-04 fix: per-user rate limiting on
 * POST /api/ai/query.
 *
 * Test isolation strategy
 * ───────────────────────
 * - An ephemeral in-process Express server is spun up per test scenario.
 *   It never contacts the production database, Redis, or the OpenAI API.
 * - The authenticate middleware is replaced by a lightweight test stub that
 *   reads X-Test-User-Id (trusted user identity in tests) and X-Test-Role.
 *   This mirrors the rbacRouteDefense.test.ts pattern already established
 *   in this codebase.
 * - The SharedRateLimitStore injected into createUserRateLimiter is a plain
 *   in-memory Map mock — no Upstash credentials or network calls.
 * - The executeAiQuery controller is never invoked for blocked requests
 *   (the rate limiter middleware returns before reaching it).  For allowed
 *   requests the controller will attempt DB calls; those fail gracefully
 *   inside the controller's own try/catch, so the response is still ≥ 200
 *   and the test only asserts the rate-limiter's behavior, not the AI answer.
 *
 * Production safety
 * ─────────────────
 * - No production data is read or written.
 * - No secrets or tokens are printed in output.
 * - The test stub for X-Test-User-Id cannot influence production — the
 *   production authenticate middleware reads only the Authorization: Bearer JWT.
 *
 * Running: npx tsx server/src/tests/aiQueryRateLimit.test.ts
 */

import assert from "node:assert/strict";
import express from "express";
import { createServer } from "node:http";
import { once } from "node:events";
import type { SharedRateLimitStore } from "../middlewares/rateLimiter.js";
import { createUserRateLimiter, resolveUserRateLimitStore } from "../middlewares/rateLimiter.js";
import { moduleRoutes } from "../routes/moduleRoutes.js";
import { ApiError } from "../middlewares/error.js";

// ── Mock store factory ────────────────────────────────────────────────────────
// Returns an injectable store backed by a plain Map; the `shouldFail` flag
// simulates a Redis outage.

function makeMockStore(shouldFail = false): SharedRateLimitStore & {
  counters: Map<string, number>;
} {
  const counters = new Map<string, number>();
  return {
    counters,
    async increment(key: string): Promise<number> {
      if (shouldFail) throw new Error("Simulated Redis failure");
      const next = (counters.get(key) ?? 0) + 1;
      counters.set(key, next);
      return next;
    },
  };
}

// ── Test server factory ───────────────────────────────────────────────────────
// Accepts a custom store and rate-limit ceiling so each test scenario can be
// fully independent.

async function startTestServer(opts: {
  store: SharedRateLimitStore;
  maxRequests?: number;
  windowMs?: number;
}) {
  const { store, maxRequests = 20, windowMs = 15 * 60 * 1000 } = opts;

  // Instantiate a fresh limiter wired to the provided mock store.
  const limiter = createUserRateLimiter("ai-query-test", maxRequests, windowMs, store);

  const app = express();
  app.use(express.json());

  // Test authentication stub: populates req.user from request headers.
  // X-Test-User-Id  → the user's employee ID (trusted in tests only).
  // X-Test-Role     → the user's role (trusted in tests only).
  // Neither header has any effect in production; the production authenticate
  // middleware reads only Authorization: Bearer <JWT>.
  app.use((req, _res, next) => {
    const userId = req.headers["x-test-user-id"] as string | undefined;
    const role = req.headers["x-test-role"] as string | undefined;
    if (userId && role) {
      req.user = {
        id: userId,
        email: `${userId}@example.com`,
        name: "Test User",
        role: role as any,
        department: "Rooms",
        title: "Test Specialist",
        avatar: "https://example.com/avatar.png",
      };
    }
    next();
  });

  // Apply the test limiter only to POST /api/ai/query.
  app.post("/api/ai/query", limiter, (req, res) => {
    // Stub controller: return 200 so tests can verify the limiter passed through.
    // In the real route the controller follows; here we only test limiter behavior.
    res.json({ answer: "stub response", agent: "TestAgent" });
  });

  // Mount full moduleRoutes so we can verify unrelated routes are unaffected.
  // The production-wired aiQueryRateLimiter uses Upstash; the route /api/ai/query
  // is overridden above in this test app (first matching route wins in Express)
  // so we only reach moduleRoutes for non-AI routes.
  app.use("/api", moduleRoutes);

  // Error handler matching existing application convention.
  app.use(
    (err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
      if (err instanceof ApiError) {
        res.status(err.statusCode).json({ message: err.message });
        return;
      }
      res.status(500).json({ message: (err as any)?.message || "Internal error" });
    }
  );

  const server = createServer(app);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const { port } = server.address() as { port: number };
  const baseUrl = `http://127.0.0.1:${port}`;

  return {
    baseUrl,
    close: () =>
      new Promise<void>((resolve, reject) =>
        server.close((err) => (err ? reject(err) : resolve()))
      ),
  };
}

// ── Test runner ───────────────────────────────────────────────────────────────

type Check = { name: string; run: () => Promise<void> };
const checks: Check[] = [];
const testCase = (name: string, run: Check["run"]) => checks.push({ name, run });

// ── Test 1: Unauthenticated requests are rejected before the limiter ──────────
testCase("[SEC-04] Unauthenticated request returns 401 and does not consume a slot", async () => {
  const store = makeMockStore();
  const { baseUrl, close } = await startTestServer({ store, maxRequests: 1 });
  try {
    const res = await fetch(`${baseUrl}/api/ai/query`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      // No X-Test-User-Id or X-Test-Role → req.user will be undefined
      body: JSON.stringify({ prompt: "hello" }),
    });
    // The authenticate stub leaves req.user undefined; the limiter returns 401.
    assert.equal(res.status, 401, `Expected 401 for unauthenticated request, got ${res.status}`);
    // The counter must NOT have been incremented (limiter returned before incrementing).
    assert.equal(store.counters.size, 0, "Unauthenticated request should not consume a rate-limit slot");
  } finally {
    await close();
  }
});

// ── Test 2: Authenticated user below limit receives 200 ───────────────────────
testCase("[SEC-04] Authenticated user below limit receives 200", async () => {
  const store = makeMockStore();
  const { baseUrl, close } = await startTestServer({ store, maxRequests: 5 });
  try {
    // Send 5 requests — all should succeed (limit is 5, not exceeded until 6th).
    for (let i = 1; i <= 5; i++) {
      const res = await fetch(`${baseUrl}/api/ai/query`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Test-User-Id": "user-alpha",
          "X-Test-Role": "EMPLOYEE",
        },
        body: JSON.stringify({ prompt: "hello" }),
      });
      assert.equal(res.status, 200, `Request ${i}/5: expected 200, got ${res.status}`);
    }
  } finally {
    await close();
  }
});

// ── Test 3: Requests beyond the limit return 429 ──────────────────────────────
testCase("[SEC-04] Request beyond limit returns 429", async () => {
  const store = makeMockStore();
  const { baseUrl, close } = await startTestServer({ store, maxRequests: 3 });
  try {
    // Consume the 3 allowed slots.
    for (let i = 0; i < 3; i++) {
      const res = await fetch(`${baseUrl}/api/ai/query`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Test-User-Id": "user-beta",
          "X-Test-Role": "EMPLOYEE",
        },
        body: JSON.stringify({ prompt: "query" }),
      });
      assert.equal(res.status, 200, `Slot ${i + 1}: expected 200, got ${res.status}`);
    }
    // The 4th request must be rejected.
    const rejected = await fetch(`${baseUrl}/api/ai/query`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Test-User-Id": "user-beta",
        "X-Test-Role": "EMPLOYEE",
      },
      body: JSON.stringify({ prompt: "query" }),
    });
    assert.equal(rejected.status, 429, `Expected 429 on 4th request, got ${rejected.status}`);
  } finally {
    await close();
  }
});

// ── Test 4: 429 response includes Retry-After header and correct JSON body ────
testCase("[SEC-04] 429 response includes Retry-After header and correct JSON body", async () => {
  const store = makeMockStore();
  const windowMs = 15 * 60 * 1000; // 15 minutes
  const { baseUrl, close } = await startTestServer({ store, maxRequests: 1, windowMs });
  try {
    // Use the 1 allowed slot.
    await fetch(`${baseUrl}/api/ai/query`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Test-User-Id": "user-gamma",
        "X-Test-Role": "EMPLOYEE",
      },
      body: JSON.stringify({ prompt: "first" }),
    });
    // Second request must be limited.
    const limited = await fetch(`${baseUrl}/api/ai/query`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Test-User-Id": "user-gamma",
        "X-Test-Role": "EMPLOYEE",
      },
      body: JSON.stringify({ prompt: "second" }),
    });
    assert.equal(limited.status, 429, `Expected 429, got ${limited.status}`);

    // Retry-After must be set and be a positive integer (≈ windowMs/1000).
    const retryAfter = limited.headers.get("Retry-After");
    assert.ok(retryAfter !== null, "Expected Retry-After header to be present");
    const retrySeconds = Number(retryAfter);
    assert.ok(Number.isInteger(retrySeconds) && retrySeconds > 0, `Retry-After should be a positive integer, got "${retryAfter}"`);

    // JSON body must contain a `message` field with the expected text.
    const body = (await limited.json()) as { message?: string };
    assert.ok(
      typeof body.message === "string" && body.message.length > 0,
      "Expected JSON body with a non-empty `message` field"
    );
    assert.ok(
      body.message.toLowerCase().includes("rate limit") || body.message.toLowerCase().includes("wait"),
      `Expected rate-limit message, got: "${body.message}"`
    );
  } finally {
    await close();
  }
});

// ── Test 5: Different users have independent counters ─────────────────────────
testCase("[SEC-04] Different authenticated users have independent rate-limit buckets", async () => {
  const store = makeMockStore();
  const { baseUrl, close } = await startTestServer({ store, maxRequests: 2 });
  try {
    // user-delta uses both their slots.
    for (let i = 0; i < 2; i++) {
      const res = await fetch(`${baseUrl}/api/ai/query`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Test-User-Id": "user-delta",
          "X-Test-Role": "EMPLOYEE",
        },
        body: JSON.stringify({ prompt: "delta" }),
      });
      assert.equal(res.status, 200, `Delta slot ${i + 1}: expected 200`);
    }

    // user-delta is now limited.
    const deltaLimited = await fetch(`${baseUrl}/api/ai/query`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Test-User-Id": "user-delta",
        "X-Test-Role": "EMPLOYEE",
      },
      body: JSON.stringify({ prompt: "delta overflow" }),
    });
    assert.equal(deltaLimited.status, 429, `Expected 429 for user-delta on 3rd request`);

    // user-epsilon still has their own fresh 2-slot budget.
    const epsilonRes = await fetch(`${baseUrl}/api/ai/query`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Test-User-Id": "user-epsilon",
        "X-Test-Role": "EMPLOYEE",
      },
      body: JSON.stringify({ prompt: "epsilon" }),
    });
    assert.equal(
      epsilonRes.status,
      200,
      `user-epsilon should have an independent bucket and not be limited, got ${epsilonRes.status}`
    );
  } finally {
    await close();
  }
});

// ── Test 6: Spoofing a different User-Id header does not evade another user's limit ──
// The limiter keys on req.user.id (set by the auth stub from X-Test-User-Id).
// A client that changes X-Test-User-Id starts counting against a different
// bucket — this is expected and desirable: each authenticated identity gets
// its own quota.  In production X-Test-User-Id has no effect; the user ID
// comes from the verified JWT.  This test verifies that a client sending a
// *different* X-Test-User-Id is treated as a separate identity and cannot
// "evade" by masquerading as another user — a different bucket simply starts
// fresh, which is the correct behavior (the actual evasion prevention in
// production is that req.user.id comes from the JWT, not a client header).
testCase("[SEC-04] Each X-Test-User-Id identity has its own independent bucket (header isolation)", async () => {
  const store = makeMockStore();
  const { baseUrl, close } = await startTestServer({ store, maxRequests: 1 });
  try {
    // user-zeta uses their 1 slot.
    await fetch(`${baseUrl}/api/ai/query`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Test-User-Id": "user-zeta",
        "X-Test-Role": "EMPLOYEE",
      },
      body: JSON.stringify({ prompt: "zeta" }),
    });

    // user-zeta is now limited.
    const zetaLimited = await fetch(`${baseUrl}/api/ai/query`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Test-User-Id": "user-zeta",
        "X-Test-Role": "EMPLOYEE",
      },
      body: JSON.stringify({ prompt: "zeta overflow" }),
    });
    assert.equal(zetaLimited.status, 429, "user-zeta should be limited");

    // user-eta is a different identity; they get their own fresh bucket.
    const etaRes = await fetch(`${baseUrl}/api/ai/query`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Test-User-Id": "user-eta",
        "X-Test-Role": "EMPLOYEE",
      },
      body: JSON.stringify({ prompt: "eta" }),
    });
    // user-eta should NOT be blocked; they have their own bucket.
    assert.equal(etaRes.status, 200, "user-eta should have a fresh independent bucket");

    // Confirm distinct buckets exist in the store.
    const keys = [...store.counters.keys()];
    assert.equal(keys.length, 2, `Expected 2 distinct rate-limit keys (one per user), got ${keys.length}`);
  } finally {
    await close();
  }
});

// ── Test 7: Store failure returns 503 (fail-closed) ──────────────────────────
testCase("[SEC-04] Store failure returns 503 (fail-closed — cost protection preserved)", async () => {
  const failingStore = makeMockStore(/* shouldFail */ true);
  const { baseUrl, close } = await startTestServer({ store: failingStore, maxRequests: 20 });
  try {
    const res = await fetch(`${baseUrl}/api/ai/query`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Test-User-Id": "user-theta",
        "X-Test-Role": "EMPLOYEE",
      },
      body: JSON.stringify({ prompt: "theta" }),
    });
    assert.equal(
      res.status,
      503,
      `Expected 503 on store failure (fail-closed policy), got ${res.status}`
    );
    const body = (await res.json()) as { message?: string };
    assert.ok(
      typeof body.message === "string" && body.message.length > 0,
      "Expected JSON body with a non-empty `message` field on 503"
    );
  } finally {
    await close();
  }
});

// ── Test 8: Unrelated routes continue to work (RBAC guard still fires) ────────
// Verifies that inserting the AI rate limiter has not accidentally broken
// an unrelated protected route.  POST /api/courses requires ADMINISTRATOR or
// HR_MANAGER; EMPLOYEE should still receive 403.
testCase("[SEC-04] Unrelated route (POST /api/courses) RBAC guard still fires correctly for EMPLOYEE", async () => {
  const store = makeMockStore();
  const { baseUrl, close } = await startTestServer({ store, maxRequests: 20 });
  try {
    const res = await fetch(`${baseUrl}/api/courses`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Test-User-Id": "user-iota",
        "X-Test-Role": "EMPLOYEE",
      },
      body: JSON.stringify({}),
    });
    assert.equal(
      res.status,
      403,
      `Expected 403 from RBAC guard on POST /api/courses for EMPLOYEE, got ${res.status}`
    );
  } finally {
    await close();
  }
});

// ── Test 9: Local dev fallback enforces limits in-memory without Upstash ──────
testCase("[SEC-04] Non-production without Upstash falls back to in-memory store and enforces 429", async () => {
  const localStore = resolveUserRateLimitStore({
    nodeEnv: "development",
    upstashUrl: undefined,
    upstashToken: undefined,
  });
  const { baseUrl, close } = await startTestServer({ store: localStore, maxRequests: 2 });
  try {
    const headers = {
      "Content-Type": "application/json",
      "X-Test-User-Id": "user-local-fallback",
      "X-Test-Role": "EMPLOYEE",
    };
    const r1 = await fetch(`${baseUrl}/api/ai/query`, { method: "POST", headers, body: JSON.stringify({ prompt: "1" }) });
    const r2 = await fetch(`${baseUrl}/api/ai/query`, { method: "POST", headers, body: JSON.stringify({ prompt: "2" }) });
    const r3 = await fetch(`${baseUrl}/api/ai/query`, { method: "POST", headers, body: JSON.stringify({ prompt: "3" }) });
    assert.notEqual(r1.status, 503, `Expected non-503 on 1st local request, got ${r1.status}`);
    assert.notEqual(r2.status, 503, `Expected non-503 on 2nd local request, got ${r2.status}`);
    assert.equal(r3.status, 429, `Expected 429 on 3rd local request, got ${r3.status}`);
  } finally {
    await close();
  }
});

// ── Test 10: Production without Upstash fails closed with 503 ─────────────────
testCase("[SEC-04] Production without Upstash uses upstashStore and fails closed with 503", async () => {
  const prodStore = resolveUserRateLimitStore({
    nodeEnv: "production",
    upstashUrl: undefined,
    upstashToken: undefined,
  });
  const { baseUrl, close } = await startTestServer({ store: prodStore, maxRequests: 20 });
  try {
    const res = await fetch(`${baseUrl}/api/ai/query`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Test-User-Id": "user-prod-failclosed",
        "X-Test-Role": "EMPLOYEE",
      },
      body: JSON.stringify({ prompt: "prod" }),
    });
    assert.equal(res.status, 503, `Expected 503 in production without Upstash, got ${res.status}`);
  } finally {
    await close();
  }
});

// ── Run all checks ────────────────────────────────────────────────────────────

async function run() {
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
  if (failed > 0) process.exit(1);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
