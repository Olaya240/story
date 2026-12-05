import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { test } from "node:test";
import type { Request, Response } from "express";
import {
  createAccountRateLimiter,
  normaliseEmail,
  passwordResetRequestAccountRateLimiter,
  PASSWORD_RESET_REQUEST_ACCOUNT_LIMIT,
  PASSWORD_RESET_WINDOW_MS,
  type SharedRateLimitStore
} from "../middlewares/rateLimiter.js";
import {
  createForgotPasswordHandler,
  forgotPasswordSchema,
  type PasswordResetDependencies,
  type PasswordResetTransaction
} from "../controllers/passwordResetController.js";
import { ApiError } from "../middlewares/error.js";
import { validate } from "../middlewares/validate.js";
import { env } from "../config/env.js";

type CapturedResponse = {
  statusCode: number;
  body: unknown;
  headers: Record<string, string>;
};

const createMockResponse = () => {
  const captured: CapturedResponse = {
    statusCode: 200,
    body: undefined,
    headers: {}
  };
  const res = {
    status(code: number) {
      captured.statusCode = code;
      return this;
    },
    json(body: unknown) {
      captured.body = body;
      return this;
    },
    setHeader(name: string, value: string) {
      captured.headers[name.toLowerCase()] = value;
      return this;
    }
  };
  return { captured, res: res as unknown as Response };
};

const createMockRequest = (body: unknown, ip = "127.0.0.1") =>
  ({
    body,
    ip,
    socket: { remoteAddress: ip }
  }) as unknown as Request;

const createFakeRedisStore = (): SharedRateLimitStore & { keys: Map<string, number> } => {
  const keys = new Map<string, number>();
  return {
    keys,
    async increment(key: string): Promise<number> {
      const current = keys.get(key) ?? 0;
      const next = current + 1;
      keys.set(key, next);
      return next;
    }
  };
};

const genericMessage = "If an account exists for that email, password reset instructions will be sent.";
const rateLimitMessage = "Too many password reset attempts from this IP, please try again after 15 minutes.";

const createTestControllerFixture = () => {
  const calls: Array<{ operation: string; args?: unknown }> = [];
  let user: { id: string } | null = { id: "user-123" };
  let mailFailure = false;

  const dependencies: PasswordResetDependencies = {
    env: {
      JWT_SECRET: "test-jwt-secret-for-rate-limiting",
      SMTP_HOST: "smtp.test.invalid",
      SMTP_PORT: 587,
      SMTP_SECURE: false,
      SMTP_FROM: "noreply@example.test"
    },
    randomInt: () => 654321,
    createTransport: () => ({
      sendMail: async () => {
        calls.push({ operation: "sendMail" });
        if (mailFailure) throw new Error("synthetic mail failure");
      }
    }),
    hashPassword: async () => "dummy-hash",
    database: {
      findUserByEmail: async (email) => {
        calls.push({ operation: "findUser", args: { email } });
        return user;
      },
      deleteUnusedTokens: async (userId) => {
        calls.push({ operation: "deleteUnusedTokens", args: { userId } });
      },
      createToken: async (args) => {
        calls.push({ operation: "createToken", args });
        return { id: "token-abc" };
      },
      deleteToken: async (id) => {
        calls.push({ operation: "deleteToken", args: { id } });
      },
      findTokenByHash: async () => null,
      transaction: async (cb) => cb({} as PasswordResetTransaction)
    }
  };

  return {
    dependencies,
    calls,
    setUser(u: { id: string } | null) { user = u; },
    setMailFailure(fail: boolean) { mailFailure = fail; },
    setMailConfigured(configured: boolean) {
      dependencies.env.SMTP_HOST = configured ? "smtp.test.invalid" : undefined;
      dependencies.env.SMTP_PORT = configured ? 587 : undefined;
      dependencies.env.SMTP_FROM = configured ? "noreply@example.test" : undefined;
    }
  };
};

// -----------------------------------------------------------------------------
// Test 1: Requests within the account limit
// -----------------------------------------------------------------------------
test("requests within the account limit (1 to 5) invoke next() without throttling", async () => {
  const store = createFakeRedisStore();
  const limiter = createAccountRateLimiter(
    "request-by-account",
    PASSWORD_RESET_REQUEST_ACCOUNT_LIMIT,
    PASSWORD_RESET_WINDOW_MS,
    store
  );

  const email = "user@example.test";
  for (let i = 1; i <= PASSWORD_RESET_REQUEST_ACCOUNT_LIMIT; i++) {
    const { captured, res } = createMockResponse();
    let nextCalled = false;
    await limiter(createMockRequest({ email }), res, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, true, `attempt ${i} should proceed`);
    assert.equal(captured.body, undefined, `attempt ${i} should not write body`);
  }
});

// -----------------------------------------------------------------------------
// Test 2: Requests exceeding the account limit
// -----------------------------------------------------------------------------
test("requests exceeding the account limit (6th attempt) return HTTP 429", async () => {
  const store = createFakeRedisStore();
  const limiter = createAccountRateLimiter(
    "request-by-account",
    PASSWORD_RESET_REQUEST_ACCOUNT_LIMIT,
    PASSWORD_RESET_WINDOW_MS,
    store
  );

  const email = "victim@example.test";
  // 5 allowed attempts
  for (let i = 1; i <= PASSWORD_RESET_REQUEST_ACCOUNT_LIMIT; i++) {
    const { res } = createMockResponse();
    await limiter(createMockRequest({ email }), res, () => {});
  }

  // 6th attempt must be rejected
  const { captured, res } = createMockResponse();
  let nextCalled = false;
  await limiter(createMockRequest({ email }), res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, false, "6th attempt should not call next()");
  assert.equal(captured.statusCode, 429);
  assert.deepEqual(captured.body, { message: rateLimitMessage });
});

// -----------------------------------------------------------------------------
// Test 3: Normalized forms of the same email share the account bucket
// -----------------------------------------------------------------------------
test("mixed-case and whitespace-padded email variants share the same account counter", async () => {
  const store = createFakeRedisStore();
  const limiter = createAccountRateLimiter(
    "request-by-account",
    PASSWORD_RESET_REQUEST_ACCOUNT_LIMIT,
    PASSWORD_RESET_WINDOW_MS,
    store
  );

  const canonical = "alex@example.test";
  const paddedUppercase = "  ALEX@EXAMPLE.TEST \t";
  const mixed = "Alex@Example.Test";

  // 3 requests with padded uppercase
  for (let i = 0; i < 3; i++) {
    const { res } = createMockResponse();
    let nextCalled = false;
    await limiter(createMockRequest({ email: paddedUppercase }), res, () => { nextCalled = true; });
    assert.equal(nextCalled, true);
  }

  // 2 requests with canonical
  for (let i = 0; i < 2; i++) {
    const { res } = createMockResponse();
    let nextCalled = false;
    await limiter(createMockRequest({ email: canonical }), res, () => { nextCalled = true; });
    assert.equal(nextCalled, true);
  }

  // 6th request with mixed casing must be blocked
  const { captured, res } = createMockResponse();
  let nextCalled = false;
  await limiter(createMockRequest({ email: mixed }), res, () => { nextCalled = true; });

  assert.equal(nextCalled, false);
  assert.equal(captured.statusCode, 429);
  assert.deepEqual(captured.body, { message: rateLimitMessage });

  // Verify only 1 key was created in store
  assert.equal(store.keys.size, 1);
  const expectedHash = createHmac("sha256", env.JWT_SECRET)
    .update(normaliseEmail(canonical))
    .digest("hex");
  const expectedKey = `story-connect:rate-limit:password-reset:request-by-account:${expectedHash}`;
  assert.equal(store.keys.get(expectedKey), 6);
});

// -----------------------------------------------------------------------------
// Test 4: Different accounts receive separate buckets
// -----------------------------------------------------------------------------
test("different accounts maintain completely independent rate-limit quotas", async () => {
  const store = createFakeRedisStore();
  const limiter = createAccountRateLimiter(
    "request-by-account",
    PASSWORD_RESET_REQUEST_ACCOUNT_LIMIT,
    PASSWORD_RESET_WINDOW_MS,
    store
  );

  const accountA = "user-a@example.test";
  const accountB = "user-b@example.test";

  // Exhaust account A
  for (let i = 0; i < PASSWORD_RESET_REQUEST_ACCOUNT_LIMIT; i++) {
    await limiter(createMockRequest({ email: accountA }), createMockResponse().res, () => {});
  }
  const blockedA = createMockResponse();
  await limiter(createMockRequest({ email: accountA }), blockedA.res, () => {});
  assert.equal(blockedA.captured.statusCode, 429);

  // Account B must not be throttled
  const allowedB = createMockResponse();
  let bProceeded = false;
  await limiter(createMockRequest({ email: accountB }), allowedB.res, () => { bProceeded = true; });
  assert.equal(bProceeded, true);
  assert.equal(allowedB.captured.statusCode, 200);
});

// -----------------------------------------------------------------------------
// Test 5: Redis errors and missing Redis configuration fail closed
// -----------------------------------------------------------------------------
test("Redis store errors cause the account limiter to fail closed with HTTP 503", async () => {
  const failingStore: SharedRateLimitStore = {
    async increment() {
      throw new Error("Synthetic Redis connection timeout");
    }
  };

  const limiter = createAccountRateLimiter(
    "request-by-account",
    PASSWORD_RESET_REQUEST_ACCOUNT_LIMIT,
    PASSWORD_RESET_WINDOW_MS,
    failingStore
  );

  let nextError: unknown;
  await limiter(createMockRequest({ email: "error-test@example.test" }), createMockResponse().res, (err) => {
    nextError = err;
  });

  assert.ok(nextError instanceof ApiError, "error must be ApiError");
  assert.equal((nextError as ApiError).statusCode, 503);
  assert.equal((nextError as ApiError).message, "Password reset is temporarily unavailable.");
});

test("missing Redis configuration fails closed with HTTP 503 when default store is invoked", async () => {
  // If UPSTASH_REDIS_REST_URL is missing, default passwordResetRequestAccountRateLimiter must fail closed
  if (!env.UPSTASH_REDIS_REST_URL || !env.UPSTASH_REDIS_REST_TOKEN) {
    let nextError: unknown;
    await passwordResetRequestAccountRateLimiter(
      createMockRequest({ email: "missing-redis@example.test" }),
      createMockResponse().res,
      (err) => { nextError = err; }
    );
    assert.ok(nextError instanceof ApiError);
    assert.equal((nextError as ApiError).statusCode, 503);
    assert.equal((nextError as ApiError).message, "Password reset is temporarily unavailable.");
  } else {
    // If running in an environment with Redis env set, verify failure when store throws
    const failingStore: SharedRateLimitStore = {
      async increment() { throw new Error("Shared rate-limit store is not configured"); }
    };
    const limiter = createAccountRateLimiter("request-by-account", 5, 60000, failingStore);
    let nextError: unknown;
    await limiter(createMockRequest({ email: "missing-redis@example.test" }), createMockResponse().res, (err) => {
      nextError = err;
    });
    assert.ok(nextError instanceof ApiError);
    assert.equal((nextError as ApiError).statusCode, 503);
  }
});

// -----------------------------------------------------------------------------
// Test 6: Missing or malformed email handling
// -----------------------------------------------------------------------------
test("missing or non-string email is passed through safely without touching store", async () => {
  const store = createFakeRedisStore();
  const limiter = createAccountRateLimiter("request-by-account", 5, 60000, store);

  for (const body of [undefined, {}, { email: null }, { email: 12345 }]) {
    let nextCalled = false;
    await limiter(createMockRequest(body), createMockResponse().res, () => {
      nextCalled = true;
    });
    assert.equal(nextCalled, true);
  }
  assert.equal(store.keys.size, 0, "no keys should be created for non-string emails");
});

test("schema validation rejects invalid email with HTTP 422 before rate limiters run", async () => {
  const validator = validate({ body: forgotPasswordSchema });
  const { res } = createMockResponse();
  let nextError: unknown;

  await validator(createMockRequest({ email: "not-an-email" }), res, (err) => {
    nextError = err;
  });

  assert.ok(nextError instanceof ApiError);
  assert.equal((nextError as ApiError).statusCode, 422);
  assert.equal((nextError as ApiError).message, "Validation failed");
});

// -----------------------------------------------------------------------------
// Test 7: Existing forgot-password controller behavior preserved
// -----------------------------------------------------------------------------
test("forgotPassword behavior for unknown email returns generic HTTP 200 without leaking account existence", async () => {
  const fixture = createTestControllerFixture();
  fixture.setUser(null);
  const handler = createForgotPasswordHandler(fixture.dependencies);

  const { captured, res } = createMockResponse();
  await handler(createMockRequest({ email: "ghost@example.test" }), res, (err) => {
    if (err) throw err;
  });

  assert.equal(captured.statusCode, 200);
  assert.deepEqual(captured.body, { message: genericMessage });
  assert.deepEqual(fixture.calls.map((c) => c.operation), ["findUser"]);
});

test("forgotPassword behavior for SMTP delivery failure deletes token and returns generic HTTP 503", async () => {
  const fixture = createTestControllerFixture();
  fixture.setMailFailure(true);
  const handler = createForgotPasswordHandler(fixture.dependencies);

  const { captured, res } = createMockResponse();
  await handler(createMockRequest({ email: "victim@example.test" }), res, (err) => {
    if (err) throw err;
  });

  assert.equal(captured.statusCode, 503);
  assert.deepEqual(captured.body, { message: genericMessage });
  assert.deepEqual(fixture.calls.map((c) => c.operation), [
    "findUser",
    "deleteUnusedTokens",
    "createToken",
    "sendMail",
    "deleteToken"
  ]);
  assert.deepEqual(fixture.calls.at(-1)?.args, { id: "token-abc" });
});

test("forgotPassword behavior for unconfigured SMTP returns generic HTTP 503 without querying database", async () => {
  const fixture = createTestControllerFixture();
  fixture.setMailConfigured(false);
  const handler = createForgotPasswordHandler(fixture.dependencies);

  const { captured, res } = createMockResponse();
  await handler(createMockRequest({ email: "anyone@example.test" }), res, (err) => {
    if (err) throw err;
  });

  assert.equal(captured.statusCode, 503);
  assert.deepEqual(captured.body, { message: genericMessage });
  assert.deepEqual(fixture.calls, []);
});
