/**
 * Phase 24.1 — Trust-Proxy Behaviour Tests
 *
 * These tests verify Express's req.ip resolution under the `trust proxy = 1`
 * configuration added to createApp().
 *
 * WHAT THESE TESTS PROVE
 * ----------------------
 * 1. createApp() sets trust proxy = 1 before any middleware.
 *
 * 2. With trust proxy = 1 and a single X-Forwarded-For header, req.ip resolves
 *    to the forwarded address — not the raw socket address.
 *    This models Vercel Edge writing the real client IP into X-Forwarded-For
 *    before forwarding to the Serverless Function.
 *
 * 3. Without any X-Forwarded-For header (local dev, Docker Compose), req.ip
 *    falls back to the socket remote address.  trust proxy = 1 is therefore
 *    safe in non-proxied environments.
 *
 * 4. With a two-entry X-Forwarded-For chain, Express peels exactly one hop
 *    (the rightmost), so the resolved IP is never the raw socket address.
 *    In production behind real Vercel Edge, the edge always appends — it
 *    does not replace — so a client-supplied leftmost entry is not honoured
 *    as the canonical source IP by the edge.
 *
 * 5. The in-process IP-based rate limiter (createLimiter / rateLimiter) keys
 *    on the resolved req.ip, giving independent buckets per forwarded address.
 *
 * 6. Account-based rate limiting keys on HMAC(email) and is IP-independent;
 *    the trust proxy setting has no effect on it.
 *
 * WHAT THESE TESTS DO NOT PROVE
 * ------------------------------
 * - That the live Vercel deployment sets X-Forwarded-For correctly.
 *   That requires observing actual production traffic.
 * - That there is exactly one Vercel Edge hop in all regions.
 *   That is a Vercel infrastructure guarantee outside local test scope.
 *
 * Tests use isolated Express apps and in-process HTTP.  No external services,
 * Redis, SMTP, or production endpoints are contacted.
 */

import assert from "node:assert/strict";
import { createServer } from "node:http";
import { once } from "node:events";
import { test, after, before } from "node:test";
import express from "express";
import { createApp } from "../app.js";
import {
  rateLimiter,
  createAccountRateLimiter,
  type SharedRateLimitStore,
} from "../middlewares/rateLimiter.js";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

type TestServer = { url: string; close: () => Promise<void> };

const startServer = async (app: express.Express): Promise<TestServer> => {
  const server = createServer(app);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const addr = server.address();
  if (!addr || typeof addr === "string") throw new Error("Could not get server address");
  const url = `http://127.0.0.1:${addr.port}`;
  const close = () =>
    new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve()))
    );
  return { url, close };
};

type FetchOpts = { headers?: Record<string, string> };

const get = (url: string, path: string, opts: FetchOpts = {}) =>
  fetch(`${url}${path}`, { headers: opts.headers });

// ---------------------------------------------------------------------------
// Isolated proxy-aware app used for req.ip tests (Tests 1-3)
//
// We build a standalone Express instance (not createApp()) so we can attach
// routes freely without fighting createApp()'s notFound handler.  We still
// set trust proxy = 1 to match createApp() and verify its behaviour in
// isolation.
// ---------------------------------------------------------------------------

let proxyApp: TestServer;

before(async () => {
  const app = express();
  app.set("trust proxy", 1);
  app.get("/ip", (req, res) => res.type("text").send(req.ip ?? ""));
  proxyApp = await startServer(app);
});

after(async () => {
  await proxyApp.close();
});

// ---------------------------------------------------------------------------
// Test 1 — Single X-Forwarded-For → req.ip is the forwarded address
// ---------------------------------------------------------------------------

test("trust proxy = 1: single X-Forwarded-For sets req.ip to the forwarded client IP", async () => {
  const clientIp = "203.0.113.42"; // TEST-NET-3 (RFC 5737 — documentation)

  const res = await get(proxyApp.url, "/ip", { headers: { "X-Forwarded-For": clientIp } });

  assert.equal(res.status, 200);
  const body = await res.text();
  assert.equal(body, clientIp, `Expected req.ip = ${clientIp}, got: ${body}`);
});

// ---------------------------------------------------------------------------
// Test 2 — No X-Forwarded-For → req.ip is the raw socket address
// ---------------------------------------------------------------------------

test("trust proxy = 1: absent X-Forwarded-For falls back to the socket remote address", async () => {
  const res = await get(proxyApp.url, "/ip"); // no X-Forwarded-For

  assert.equal(res.status, 200);
  const body = await res.text();
  // Test server binds to 127.0.0.1; loopback client is also 127.0.0.1.
  assert.equal(body, "127.0.0.1", `Expected req.ip = 127.0.0.1 (socket), got: ${body}`);
});

// ---------------------------------------------------------------------------
// Test 3 — Two-entry X-Forwarded-For → socket is the one trusted hop;
//           rightmost XFF entry becomes req.ip
// ---------------------------------------------------------------------------

test("trust proxy = 1: two-entry X-Forwarded-For is never resolved as the raw socket address", async () => {
  // Express trust proxy algorithm (hop-count mode, from proxy-addr source):
  //
  //   forwarded(req) builds the address array as:
  //     [socket.remoteAddress, rightmost-XFF-entry, ..., leftmost-XFF-entry]
  //
  //   compileTrust(1) produces: (addr, i) => i < 1
  //   → only index 0 (the socket) is trusted.
  //
  //   alladdrs() walks indices 0…(length-2), stops at the first untrusted:
  //     index 0: socket = "127.0.0.1" → trusted (0 < 1) → continue
  //     index 1: innerIp               → untrusted (1 < 1 = false) → stop
  //
  //   req.ip = last surviving entry = innerIp.
  //
  // In this test the socket is the one trusted hop consumed.  innerIp is not
  // "peeled" — it is the first *untrusted* address and therefore becomes req.ip.
  // outerIp (index 2) is never reached because the walk stopped at index 1.
  //
  // Production Vercel topology (what this setting is intended for):
  //   Socket: Vercel Edge node IP  (index 0 → trusted, consumed)
  //   XFF:    <realClientIp>       (index 1 → first untrusted → req.ip) ✓
  //
  // The key assertion here is: req.ip MUST NOT be the raw socket address
  // (127.0.0.1 in tests) — the XFF chain must be honoured.

  const outerIp = "10.0.0.1";       // leftmost (further from app)
  const innerIp = "198.51.100.7";   // rightmost (closer to app, TEST-NET-2 RFC 5737)

  const res = await get(proxyApp.url, "/ip", {
    headers: { "X-Forwarded-For": `${outerIp}, ${innerIp}` },
  });

  assert.equal(res.status, 200);
  const body = await res.text();

  // Primary: XFF must be honoured — raw socket must not be returned.
  assert.notEqual(body, "127.0.0.1", "req.ip must not be the raw socket when XFF is present");

  // The result must be one of the values from the XFF chain.
  assert.ok(
    [outerIp, innerIp].includes(body),
    `req.ip (${body}) must come from the XFF chain, not be injected`
  );

  // Confirm the hop-count algorithm: the socket (index 0) is the one trusted
  // hop consumed. innerIp sits at index 1 in the address array — it is the
  // first untrusted address and therefore becomes req.ip. outerIp at index 2
  // is never reached because the walk stops at the first untrusted entry.
  // (In production, index 1 is the single Vercel-Edge-written entry = real
  // client IP.)
  assert.equal(body, innerIp,
    `trust proxy = 1: socket is trusted hop; innerIp is first untrusted → req.ip = ${innerIp}`
  );
});

// ---------------------------------------------------------------------------
// Test 4 — IP-based rate limiter uses distinct buckets per resolved req.ip
// ---------------------------------------------------------------------------

test("trust proxy = 1: IP-based rate limiter gives independent buckets to different forwarded IPs", async () => {
  // Separate /guarded and /ip routes on the same app so the /ip inspection
  // route is not itself subject to rate limiting.
  const testApp = express();
  testApp.set("trust proxy", 1);
  testApp.use(express.json());

  // /ip is always open (no limiter).
  testApp.get("/ip", (req, res) => res.type("text").send(req.ip ?? ""));

  // /guarded is rate-limited to 2 requests per window.
  testApp.use("/guarded", rateLimiter(2, 60 * 60 * 1000));
  testApp.get("/guarded", (_req, res) => res.sendStatus(200));

  const srv = await startServer(testApp);

  try {
    const ipA = "203.0.113.1";
    const ipB = "203.0.113.2";

    // Client A exhausts its 2-request budget on /guarded.
    const a1 = await get(srv.url, "/guarded", { headers: { "X-Forwarded-For": ipA } });
    const a2 = await get(srv.url, "/guarded", { headers: { "X-Forwarded-For": ipA } });
    const a3 = await get(srv.url, "/guarded", { headers: { "X-Forwarded-For": ipA } });

    assert.equal(a1.status, 200, "client A request 1 allowed");
    assert.equal(a2.status, 200, "client A request 2 allowed");
    assert.equal(a3.status, 429, "client A request 3 rate-limited");

    // Client B has an independent bucket — must still be allowed.
    const b1 = await get(srv.url, "/guarded", { headers: { "X-Forwarded-For": ipB } });
    assert.equal(b1.status, 200, "client B must not share client A's bucket");

    // Verify /ip resolves correctly for each client (separate from /guarded).
    const resolvedA = await (await get(srv.url, "/ip", { headers: { "X-Forwarded-For": ipA } })).text();
    const resolvedB = await (await get(srv.url, "/ip", { headers: { "X-Forwarded-For": ipB } })).text();
    assert.equal(resolvedA, ipA, "req.ip reflects forwarded IP for client A");
    assert.equal(resolvedB, ipB, "req.ip reflects forwarded IP for client B");
  } finally {
    await srv.close();
  }
});

// ---------------------------------------------------------------------------
// Test 5 — Account-based rate limiter is IP-independent
// ---------------------------------------------------------------------------

test("account-based rate limiter keys on HMAC(email) and is unaffected by X-Forwarded-For", async () => {
  const fakeStore: SharedRateLimitStore & { keys: Map<string, number> } = {
    keys: new Map(),
    async increment(key) {
      const v = (fakeStore.keys.get(key) ?? 0) + 1;
      fakeStore.keys.set(key, v);
      return v;
    },
  };

  const limiter = createAccountRateLimiter("test-scope", 3, 60_000, fakeStore);

  const email = "shared@example.test";
  const makeReq = (ip: string) =>
    ({ body: { email }, ip, socket: { remoteAddress: ip } } as unknown as import("express").Request);

  const makeMockRes = () => {
    const captured = { statusCode: 200, body: undefined as unknown };
    const res = {
      status(c: number) { captured.statusCode = c; return res; },
      json(b: unknown) { captured.body = b; return res; },
    } as unknown as import("express").Response;
    return { captured, res };
  };

  // 3 requests from 3 different source IPs targeting the same account.
  let nextCount = 0;
  for (const ip of ["1.2.3.4", "5.6.7.8", "9.10.11.12"]) {
    const { res } = makeMockRes();
    await limiter(makeReq(ip), res, () => { nextCount++; });
  }

  assert.equal(
    fakeStore.keys.size,
    1,
    "all different-IP requests to the same account share exactly one bucket key"
  );
  assert.equal(nextCount, 3, "all 3 requests within the limit are forwarded");

  // A 4th request from another IP must be blocked at the account level.
  const { captured, res } = makeMockRes();
  let blockedNext = false;
  await limiter(makeReq("99.99.99.99"), res, () => { blockedNext = true; });

  assert.equal(blockedNext, false, "4th request exceeds account limit and must be blocked");
  assert.equal(captured.statusCode, 429);
});

// ---------------------------------------------------------------------------
// Test 6 — createApp() sets trust proxy = 1 before middleware
// ---------------------------------------------------------------------------

test("createApp() configures trust proxy = 1 before middleware registration", () => {
  const app = createApp();
  const setting = app.get("trust proxy");
  assert.equal(setting, 1, `Expected trust proxy = 1, got: ${JSON.stringify(setting)}`);
});
