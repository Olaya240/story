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
import { sharedRateLimitIncrementScript } from "../middlewares/rateLimiter.js";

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

const startApi = async (port: number, withRedisConfig = true): Promise<ChildProcess> => {
  const childEnv = { ...process.env };
  delete childEnv.UPSTASH_REDIS_REST_URL;
  delete childEnv.UPSTASH_REDIS_REST_TOKEN;
  if (withRedisConfig) {
    childEnv.UPSTASH_REDIS_REST_URL = redisRestUrl;
    childEnv.UPSTASH_REDIS_REST_TOKEN = "phase19-disposable-test-token";
  }
  childEnv.PHASE19_TEST_INSTANCE_PORT = String(port);
  const child = spawn(process.execPath, ["--import", "tsx", fileURLToPath(new URL("./sharedRateLimitTestInstance.ts", import.meta.url))], {
    cwd: process.cwd(),
    env: childEnv,
    stdio: "ignore"
  });
  child.once("error", (error) => { throw error; });
  await waitForHealth(`http://127.0.0.1:${port}`);
  return child;
};

const waitForHealth = async (baseUrl: string) => {
  const deadline = Date.now() + 15_000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`${baseUrl}/health`);
      if (response.ok) return;
    } catch {
      await delay(100);
    }
  }
  throw new Error(`Test API did not start at ${baseUrl}`);
};

const post = (base: string, path: string) => fetch(`${base}${path}`, { method: "POST" });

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
    if (header.startsWith(":") || header.startsWith("+")) {
      socket.end();
      resolve(header.slice(1));
    } else if (header.startsWith("$")) {
      const size = Number(header.slice(1));
      if (size < 0 || data.length >= firstLineEnd + 2 + size + 2) {
        socket.end();
        resolve(size < 0 ? "" : data.slice(firstLineEnd + 2, firstLineEnd + 2 + size));
      }
    } else if (header.startsWith("-")) {
      socket.destroy();
      reject(new Error("Redis test command failed"));
    }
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

before(async () => {
  await redisCommand(["PING"]);
  await redisCommand(["FLUSHDB"]);

  redisRestServer = createServer(async (req, res) => {
    if (req.method !== "POST" || req.headers.authorization !== "Bearer phase19-disposable-test-token") {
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

test("shared password-reset limiter is atomic across two independent API processes", async () => {
  assert.match(sharedRateLimitIncrementScript, /redis\.call\("INCR"/);
  assert.match(sharedRateLimitIncrementScript, /redis\.call\("PEXPIRE"/);

  const firstHalf = await Promise.all(Array.from({ length: 5 }, () => post(urlA, "/verification")));
  assert.ok(firstHalf.every((response) => response.status === 200), "attempts 1-5 on instance A are allowed");
  const secondHalf = await Promise.all(Array.from({ length: 5 }, () => post(urlB, "/verification")));
  assert.ok(secondHalf.every((response) => response.status === 200), "attempts 6-10 on instance B are allowed");
  assert.equal((await post(urlA, "/verification")).status, 429, "attempt 11 across the instances is throttled");

  const ip = await (await fetch(`${urlA}/test/ip`)).text();
  const digest = createHmac("sha256", env.JWT_SECRET).update(ip).digest("hex");
  const key = `story-connect:rate-limit:password-reset:verification:${digest}`;
  const count = Number(await redisCommand(["GET", key]));
  const ttlMs = Number(await redisCommand(["PTTL", key]));
  assert.equal(count, 11);
  assert.ok(ttlMs > 0 && ttlMs <= 900_000, "counter receives a non-sliding 15-minute TTL");
  assert.match(key, /^story-connect:rate-limit:password-reset:verification:[0-9a-f]{64}$/);
  assert.ok(!key.includes("127.0.0.1"), "Redis key does not expose the source IP");
});

test("reset-request control is separate and retains the 30-per-15-minute boundary", async () => {
  const allowed = await Promise.all(Array.from({ length: 30 }, (_, index) => post(index % 2 ? urlA : urlB, "/request")));
  assert.ok(allowed.every((response) => response.status === 200));
  assert.equal((await post(urlB, "/request")).status, 429);
});

test("short test-only TTL expires and allows a fresh counter", async () => {
  assert.equal((await post(urlA, "/short-window")).status, 200);
  await delay(300);
  assert.equal((await post(urlB, "/short-window")).status, 200);
});

test("concurrent requests across both processes cannot exceed ten accepted attempts", async () => {
  const responses = await Promise.all(Array.from({ length: 32 }, (_, index) => post(index % 2 ? urlA : urlB, "/concurrent")));
  assert.equal(responses.filter((response) => response.status === 200).length, 10);
  assert.equal(responses.filter((response) => response.status === 429).length, 22);
  const ip = await (await fetch(`${urlA}/test/ip`)).text();
  const digest = createHmac("sha256", env.JWT_SECRET).update(ip).digest("hex");
  const count = Number(await redisCommand(["GET", `story-connect:rate-limit:password-reset:concurrent:${digest}`]));
  assert.equal(count, 32, "Redis stores every concurrent request atomically across both instances");
});

test("store failure and missing production Redis configuration fail closed", async () => {
  failNextRedisCommand = true;
  const sharedFailure = await post(urlA, "/verification");
  assert.equal(sharedFailure.status, 503);
  assert.equal((await sharedFailure.json() as { message: string }).message, "Password reset is temporarily unavailable.");

  const missingConfig = await post(urlMissingConfig, "/production-missing-store");
  assert.equal(missingConfig.status, 503);
  assert.equal((await missingConfig.json() as { message: string }).message, "Password reset is temporarily unavailable.");
});

test("an invalid reset token remains rejected after the shared limiter", async () => {
  const ip = await (await fetch(`${urlA}/test/ip`)).text();
  const digest = createHmac("sha256", env.JWT_SECRET).update(ip).digest("hex");
  const requestKey = `story-connect:rate-limit:password-reset:request:${digest}`;
  const verificationKey = `story-connect:rate-limit:password-reset:verification:${digest}`;
  // Simulate a request whose request quota is exhausted. Verification must use
  // only its own bucket and therefore still reach token validation.
  await redisCommand(["SET", requestKey, "30", "PX", "900000"]);
  await redisCommand(["DEL", verificationKey]);
  const response = await fetch(`${urlA}/api/auth/reset-password`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ token: "x".repeat(20), password: "x".repeat(20), email: "test-user@example.test" })
  });
  assert.equal(response.status, 400);
  assert.equal(Number(await redisCommand(["GET", requestKey])), 30);
  assert.equal(Number(await redisCommand(["GET", verificationKey])), 1);

  await redisCommand(["DEL", verificationKey]);
});
