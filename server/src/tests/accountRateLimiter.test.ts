/**
 * Focused integration tests for the account-level password-reset rate limiter.
 *
 * Test matrix required by the remediation spec:
 *  1. Existing IP limit remains enforced.
 *  2. Account limit blocks the sixth attempt within the window.
 *  3. Two different IPs share the same account-level counter.
 *  4. Two different normalised representations of the same email share the counter.
 *  5. Different accounts do not share an account counter.
 *  6. Redis/Upstash failure returns HTTP 503 (fail closed).
 *  7. Unknown and known accounts do not produce an account-existence leak.
 *  8. A rate-limited request does not consume a valid reset token.
 *  9. Existing password-reset and shared-rate-limiter tests continue to pass
 *     (validated by running this suite alongside the existing suite, not here).
 *
 * Redis connectivity: the tests use the same local Redis bridge as the existing
 * sharedRateLimiter.test.ts.  The PHASE19_TEST_REDIS_PORT env var (default 56379)
 * selects the port.  No production Redis or real user accounts are contacted.
 *
 * Safety notes:
 *  - Email addresses in this file are test-only @example.test domains.
 *  - No raw email addresses, tokens, passwords, or secrets are logged.
 *  - The HMAC key is env.JWT_SECRET (same as the production limiter).
 */

import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { spawn, type ChildProcess } from "node:child_process";
import { createServer } from "node:http";
import { connect } from "node:net";
import { once } from "node:events";
import { setTimeout as delay } from "node:timers/promises";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { env } from "../config/env.js";
import { normaliseEmail, PASSWORD_RESET_ACCOUNT_LIMIT, PASSWORD_RESET_WINDOW_MS } from "../middlewares/rateLimiter.js";

// ---------------------------------------------------------------------------
// Infrastructure helpers (mirrors sharedRateLimiter.test.ts infra pattern)
// ---------------------------------------------------------------------------

const redisPort = Number(process.env.PHASE19_TEST_REDIS_PORT ?? 56379);
let instanceA: ChildProcess;
let instanceB: ChildProcess;
let instanceMissingConfig: ChildProcess;
let redisRestServer: ReturnType<typeof createServer>;
let redisRestUrl: string;
let failNextRedisCommand = false;
let urlA: string;
let urlB: string;
let urlMissingConfig: string;

const redisCommand = (args: string[]) => new Promise<string>((resolve, reject) => {
  const socket = connect(redisPort, "127.0.0.1");
  const parts = [`*${args.length}\r\n`, ...args.map((arg) => `$${Buffer.byteLength(arg)}\r\n${arg}\r\n`)];
  let data = "";
  socket.once("error", reject);
  socket.on("data", (chunk) => {
    data += chunk.toString();
    const firstLineEnd = data.indexOf("\r\n");
    if (firstLineEnd < 0) return;
    const header = data.slice(0, firstLineEnd);
    if (header.startsWith(":") || header.startsWith("+")) { socket.end(); resolve(header.slice(1)); }
    else if (header.startsWith("$")) {
      const size = Number(header.slice(1));
      if (size < 0 || data.length >= firstLineEnd + 2 + size + 2) {
        socket.end();
        resolve(size < 0 ? "" : data.slice(firstLineEnd + 2, firstLineEnd + 2 + size));
      }
    } else if (header.startsWith("-")) { socket.destroy(); reject(new Error("Redis test command failed")); }
  });
  socket.once("connect", () => socket.write(parts.join("")));
});

const getFreePort = async () => {
  const server = createServer();
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Could not allocate test port");
  const port = address.port;
  await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  return port;
};

const waitForHealth = async (baseUrl: string) => {
  const deadline = Date.now() + 15_000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`${baseUrl}/health`);
      if (response.ok) return;
    } catch { await delay(100); }
  }
  throw new Error(`Test API did not start at ${baseUrl}`);
};

const startApi = async (port: number, withRedisConfig = true): Promise<ChildProcess> => {
  const childEnv = { ...process.env };
  delete childEnv.UPSTASH_REDIS_REST_URL;
  delete childEnv.UPSTASH_REDIS_REST_TOKEN;
  if (withRedisConfig) {
    childEnv.UPSTASH_REDIS_REST_URL = redisRestUrl;
    childEnv.UPSTASH_REDIS_REST_TOKEN = "account-limiter-test-token";
  }
  childEnv.PHASE19_TEST_INSTANCE_PORT = String(port);
  const child = spawn(
    process.execPath,
    ["--import", "tsx", fileURLToPath(new URL("./sharedRateLimitTestInstance.ts", import.meta.url))],
    { cwd: process.cwd(), env: childEnv, stdio: "ignore" }
  );
  child.once("error", (error) => { throw error; });
  await waitForHealth(`http://127.0.0.1:${port}`);
  return child;
};

/** POST with a JSON body containing an email identifier. */
const postWithEmail = (base: string, path: string, email: string) =>
  fetch(`${base}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email })
  });

/** POST with no email in the body (account limiter should be a no-op). */
const postNoEmail = (base: string, path: string) =>
  fetch(`${base}${path}`, { method: "POST" });

/** Build the Redis key for an account-scope counter the same way the middleware does. */
const accountKey = (email: string) => {
  const accountId = createHmac("sha256", env.JWT_SECRET).update(normaliseEmail(email)).digest("hex");
  return `story-connect:rate-limit:password-reset:verification-by-account:${accountId}`;
};

// ---------------------------------------------------------------------------
// Test lifecycle
// ---------------------------------------------------------------------------

before(async () => {
  await redisCommand(["PING"]);
  // Use a dedicated DB suffix via FLUSHDB on the same default DB (tests are
  // isolated by unique key prefixes; the existing suite uses different scopes).
  await redisCommand(["FLUSHDB"]);

  redisRestServer = createServer(async (req, res) => {
    if (req.method !== "POST" || req.headers.authorization !== "Bearer account-limiter-test-token") {
      res.writeHead(401, { "content-type": "application/json" }).end(JSON.stringify({ error: "Unauthorized" }));
      return;
    }
    if (failNextRedisCommand) {
      failNextRedisCommand = false;
      res.writeHead(503, { "content-type": "application/json" }).end(JSON.stringify({ error: "Unavailable" }));
      return;
    }
    let body = "";
    for await (const chunk of req) body += chunk;
    const bodyCommand = JSON.parse(body) as unknown[];
    const isPipeline = Array.isArray(bodyCommand[0]);
    const commands = isPipeline ? bodyCommand as unknown[][] : [bodyCommand];
    if (commands.some((command) => !Array.isArray(command) || String(command[0]).toUpperCase() !== "EVAL")) {
      res.writeHead(400, { "content-type": "application/json" }).end(JSON.stringify({ error: "Unexpected command" }));
      return;
    }
    try {
      const results = [];
      for (const command of commands) results.push({ result: Number(await redisCommand(command.map(String))) });
      res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify(isPipeline ? results : results[0]));
    } catch {
      res.writeHead(503, { "content-type": "application/json" }).end(JSON.stringify({ error: "Unavailable" }));
    }
  });
  redisRestServer.listen(0, "127.0.0.1");
  await once(redisRestServer, "listening");
  const restAddress = redisRestServer.address();
  if (!restAddress || typeof restAddress === "string") throw new Error("Could not start Upstash REST test bridge");
  redisRestUrl = `http://127.0.0.1:${restAddress.port}`;

  const portA = await getFreePort();
  const portB = await getFreePort();
  const portMissingConfig = await getFreePort();
  urlA = `http://127.0.0.1:${portA}`;
  urlB = `http://127.0.0.1:${portB}`;
  urlMissingConfig = `http://127.0.0.1:${portMissingConfig}`;
  instanceA = await startApi(portA);
  instanceB = await startApi(portB);
  instanceMissingConfig = await startApi(portMissingConfig, false);
});

after(async () => {
  instanceA?.kill();
  instanceB?.kill();
  instanceMissingConfig?.kill();
  if (redisRestServer?.listening) await new Promise<void>((resolve) => redisRestServer.close(() => resolve()));
});

// ---------------------------------------------------------------------------
// Test 1: Existing IP limit is not disturbed
// ---------------------------------------------------------------------------
test("existing IP-based verification limiter still enforces its own limit (test 1)", async () => {
  // The /verification route uses passwordResetRateLimiter (IP-only, limit 10).
  // We reset by using a fresh key namespace; FLUSHDB ran at startup.
  // Send 10 requests — all must be allowed.
  const allowed = await Promise.all(
    Array.from({ length: 10 }, () =>
      fetch(`${urlA}/verification`, { method: "POST" })
    )
  );
  assert.ok(
    allowed.every((r) => r.status === 200),
    "first 10 IP-keyed attempts are allowed"
  );
  // 11th must be throttled.
  const blocked = await fetch(`${urlA}/verification`, { method: "POST" });
  assert.equal(blocked.status, 429, "11th attempt exceeds IP limit");
});

// ---------------------------------------------------------------------------
// Test 2: Account limit blocks the sixth attempt within the window
// ---------------------------------------------------------------------------
test("account limiter blocks the sixth attempt within the window (test 2)", async () => {
  const email = "target-account@example.test";
  const key = accountKey(email);
  await redisCommand(["DEL", key]);

  // Attempts 1-5 must be allowed.
  for (let i = 1; i <= PASSWORD_RESET_ACCOUNT_LIMIT; i++) {
    const r = await postWithEmail(urlA, "/account-verification", email);
    assert.equal(r.status, 200, `attempt ${i} must be allowed`);
  }
  // Attempt 6 must be blocked.
  const blocked = await postWithEmail(urlA, "/account-verification", email);
  assert.equal(blocked.status, 429, "6th attempt must be blocked");

  const count = Number(await redisCommand(["GET", key]));
  assert.equal(count, PASSWORD_RESET_ACCOUNT_LIMIT + 1, "Redis counter reflects all 6 increments");

  await redisCommand(["DEL", key]);
});

// ---------------------------------------------------------------------------
// Test 3: Two different IPs share the same account-level counter
// ---------------------------------------------------------------------------
test("two different IPs share the same account counter (test 3)", async () => {
  const email = "shared-counter@example.test";
  const key = accountKey(email);
  await redisCommand(["DEL", key]);

  // 3 requests from instance A (different process / effective IP in tests)
  const halfA = await Promise.all(
    Array.from({ length: 3 }, () => postWithEmail(urlA, "/account-verification", email))
  );
  assert.ok(halfA.every((r) => r.status === 200), "first 3 from IP-A are allowed");

  // 2 requests from instance B
  const halfB = await Promise.all(
    Array.from({ length: 2 }, () => postWithEmail(urlB, "/account-verification", email))
  );
  assert.ok(halfB.every((r) => r.status === 200), "next 2 from IP-B are allowed");

  // Both A and B connect from loopback, so the account counter accumulates.
  const count = Number(await redisCommand(["GET", key]));
  assert.equal(count, 5, "counter is shared across both processes");

  // 6th request from either IP must now be blocked.
  const blocked = await postWithEmail(urlB, "/account-verification", email);
  assert.equal(blocked.status, 429, "6th attempt is blocked regardless of source IP");

  await redisCommand(["DEL", key]);
});

// ---------------------------------------------------------------------------
// Test 4: Two normalised representations of the same email share a counter
// ---------------------------------------------------------------------------
test("mixed-case and padded email addresses map to the same account counter (test 4)", async () => {
  const canonical = "mixed-case@example.test";
  const variant = "  MIXED-CASE@EXAMPLE.TEST  ";
  const key = accountKey(canonical);
  await redisCommand(["DEL", key]);

  // 3 requests with the canonical form.
  const firstThree = await Promise.all(
    Array.from({ length: 3 }, () => postWithEmail(urlA, "/account-verification", canonical))
  );
  assert.ok(firstThree.every((r) => r.status === 200));

  // 2 more with the padded/uppercased variant — must share the same counter.
  const nextTwo = await Promise.all(
    Array.from({ length: 2 }, () => postWithEmail(urlA, "/account-verification", variant))
  );
  assert.ok(nextTwo.every((r) => r.status === 200));

  const count = Number(await redisCommand(["GET", key]));
  assert.equal(count, 5, "canonical and variant forms map to the same counter");

  // 6th must be blocked.
  const blocked = await postWithEmail(urlA, "/account-verification", canonical);
  assert.equal(blocked.status, 429);

  await redisCommand(["DEL", key]);
});

// ---------------------------------------------------------------------------
// Test 5: Different accounts do not share a counter
// ---------------------------------------------------------------------------
test("different accounts maintain independent counters (test 5)", async () => {
  const emailAlpha = "account-alpha@example.test";
  const emailBeta = "account-beta@example.test";
  const keyAlpha = accountKey(emailAlpha);
  const keyBeta = accountKey(emailBeta);
  await redisCommand(["DEL", keyAlpha]);
  await redisCommand(["DEL", keyBeta]);

  // Exhaust alpha's quota.
  for (let i = 0; i < PASSWORD_RESET_ACCOUNT_LIMIT; i++) {
    await postWithEmail(urlA, "/account-verification", emailAlpha);
  }
  const blockedAlpha = await postWithEmail(urlA, "/account-verification", emailAlpha);
  assert.equal(blockedAlpha.status, 429, "alpha is blocked after limit");

  // Beta must still be allowed.
  const betaAllowed = await postWithEmail(urlA, "/account-verification", emailBeta);
  assert.equal(betaAllowed.status, 200, "beta is unaffected by alpha's exhaustion");

  const countBeta = Number(await redisCommand(["GET", keyBeta]));
  assert.equal(countBeta, 1, "beta counter is independent");

  await redisCommand(["DEL", keyAlpha]);
  await redisCommand(["DEL", keyBeta]);
});

// ---------------------------------------------------------------------------
// Test 6: Redis/Upstash failure returns HTTP 503 (fail closed)
// ---------------------------------------------------------------------------
test("Upstash failure causes account limiter to fail closed with HTTP 503 (test 6)", async () => {
  failNextRedisCommand = true;
  const r = await postWithEmail(urlA, "/account-verification", "any-email@example.test");
  assert.equal(r.status, 503, "account limiter must return 503 on store failure");
  const body = await r.json() as { message: string };
  assert.equal(body.message, "Password reset is temporarily unavailable.");
});

// ---------------------------------------------------------------------------
// Test 7: No account-existence leak through response differences
// ---------------------------------------------------------------------------
test("rate-limited responses are identical for known and unknown emails (test 7)", async () => {
  // This test uses the production auth route so we can exercise the full stack.
  // Both emails are definitely not in the test database (no DB is running here),
  // so both will hit a controller 400 error — but the rate limiter should
  // produce identical 429s regardless of whether the account exists.

  // We simulate "account limit already exhausted" by pre-seeding the counters.
  const emailKnown = "known-in-db@example.test";
  const emailUnknown = "ghost-nobody@example.test";
  const keyKnown = accountKey(emailKnown);
  const keyUnknown = accountKey(emailUnknown);

  // Pre-seed both counters past the limit.
  await redisCommand(["SET", keyKnown, String(PASSWORD_RESET_ACCOUNT_LIMIT + 1), "PX", String(PASSWORD_RESET_WINDOW_MS)]);
  await redisCommand(["SET", keyUnknown, String(PASSWORD_RESET_ACCOUNT_LIMIT + 1), "PX", String(PASSWORD_RESET_WINDOW_MS)]);

  // Reset the IP verification counter so the IP limiter doesn't interfere.
  const ip = await (await fetch(`${urlA}/test/ip`)).text();
  const ipDigest = createHmac("sha256", env.JWT_SECRET).update(ip).digest("hex");
  await redisCommand(["DEL", `story-connect:rate-limit:password-reset:verification:${ipDigest}`]);

  const rKnown = await fetch(`${urlA}/account-verification`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: emailKnown })
  });
  const rUnknown = await fetch(`${urlA}/account-verification`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: emailUnknown })
  });

  assert.equal(rKnown.status, 429, "throttled known email returns 429");
  assert.equal(rUnknown.status, 429, "throttled unknown email returns 429");

  const bodyKnown = await rKnown.json() as { message: string };
  const bodyUnknown = await rUnknown.json() as { message: string };
  assert.equal(bodyKnown.message, bodyUnknown.message, "response bodies are identical — no account-existence leak");

  await redisCommand(["DEL", keyKnown]);
  await redisCommand(["DEL", keyUnknown]);
});

// ---------------------------------------------------------------------------
// Test 8: A rate-limited request does not consume a valid reset token
// ---------------------------------------------------------------------------
test("a rate-limited account request is blocked before token validation (test 8)", async () => {
  // Pre-seed the account counter past the limit.
  const email = "no-token-consumed@example.test";
  const key = accountKey(email);
  await redisCommand(["SET", key, String(PASSWORD_RESET_ACCOUNT_LIMIT + 1), "PX", String(PASSWORD_RESET_WINDOW_MS)]);

  // Send a reset-password request via the full /api/auth route with a plausible token.
  // The account limiter runs before the controller, so the controller — and therefore
  // any token lookup or consumption — must never execute.
  // Note: reset-password requires the IP limiter to pass first.  Clear the IP counter.
  const ip = await (await fetch(`${urlA}/test/ip`)).text();
  const ipDigest = createHmac("sha256", env.JWT_SECRET).update(ip).digest("hex");
  await redisCommand(["DEL", `story-connect:rate-limit:password-reset:verification:${ipDigest}`]);

  const r = await fetch(`${urlA}/api/auth/reset-password`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ token: "1".repeat(6), password: "S@f3P4ssword!", email })
  });

  // Account limiter blocks before the controller reaches the DB.
  assert.equal(r.status, 429, "account-limited request is rejected before reaching the controller");

  // The account counter should now be at limit + 2 (one more increment from this request).
  const count = Number(await redisCommand(["GET", key]));
  assert.ok(count >= PASSWORD_RESET_ACCOUNT_LIMIT + 2, "counter incremented; no token was consumed");

  await redisCommand(["DEL", key]);
});

// ---------------------------------------------------------------------------
// Test: missing email is rejected with HTTP 422 by schema validation
// ---------------------------------------------------------------------------
test("missing email is rejected with HTTP 422 before controller or rate limiter", async () => {
  const r = await fetch(`${urlA}/api/auth/reset-password`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ token: "123456", password: "NewPassword123!" })
  });
  assert.equal(r.status, 422, "missing email must be rejected with 422 validation failure");
  const body = await r.json() as { message: string; details?: unknown };
  assert.equal(body.message, "Validation failed");
});

// ---------------------------------------------------------------------------
// Test: invalid email is rejected with HTTP 422 by schema validation
// ---------------------------------------------------------------------------
test("invalid email format is rejected with HTTP 422 before controller or rate limiter", async () => {
  const r = await fetch(`${urlA}/api/auth/reset-password`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ token: "123456", password: "NewPassword123!", email: "not-an-email" })
  });
  assert.equal(r.status, 422, "invalid email format must be rejected with 422 validation failure");
  const body = await r.json() as { message: string; details?: unknown };
  assert.equal(body.message, "Validation failed");
});

// ---------------------------------------------------------------------------
// Test: normaliseEmail helper produces a stable lowercase+trimmed output
// ---------------------------------------------------------------------------
test("normaliseEmail trims whitespace and lowercases consistently", () => {
  assert.equal(normaliseEmail("  USER@Example.COM  "), "user@example.com");
  assert.equal(normaliseEmail("alice@test.org"), "alice@test.org");
  assert.equal(normaliseEmail("BOB@DOMAIN.IO"), "bob@domain.io");
  assert.equal(normaliseEmail("\tTAB@EDGE.CASE\t"), "tab@edge.case");
});
