import assert from "node:assert/strict";
import { test } from "node:test";
import type { Request, Response } from "express";
import { createForgotPasswordHandler, createResetPasswordHandler, type PasswordResetDependencies, type PasswordResetRecord, type PasswordResetTransaction } from "../controllers/passwordResetController.js";
import { ApiError } from "../middlewares/error.js";

const genericMessage = "If an account exists for that email, password reset instructions will be sent.";
const successMessage = "Password updated successfully. You can now sign in with your new credentials.";
const email = "synthetic@example.test";
const userId = "synthetic-user-id";
const tokenId = "synthetic-reset-token-id";
const resetCode = "123456";

type CapturedResponse = { statusCode: number; body: unknown };

const createResponse = () => {
  const captured: CapturedResponse = { statusCode: 200, body: undefined };
  const response = {
    status(code: number) {
      captured.statusCode = code;
      return this;
    },
    json(body: unknown) {
      captured.body = body;
      return this;
    }
  };
  return { captured, response: response as unknown as Response };
};

const createRequest = (body: unknown) => ({ body }) as Request;

const createFixture = () => {
  const calls: Array<{ operation: string; args?: unknown }> = [];
  const state = { tokenUsed: false, passwordHash: "old-hash", tokenVersion: 3, auditCount: 0 };
  let user: { id: string } | null = { id: userId };
  let tokenRecord: PasswordResetRecord | null = null;
  let mailFailure = false;
  let transactionFailure = false;
  let transactionQueue = Promise.resolve();
  const messages: unknown[] = [];

  const dependencies: PasswordResetDependencies = {
    env: {
      JWT_SECRET: "synthetic-controller-test-secret",
      SMTP_HOST: "smtp.test.invalid",
      SMTP_PORT: 2525,
      SMTP_SECURE: false,
      SMTP_FROM: "noreply@example.test",
      SMTP_USER: undefined,
      SMTP_PASSWORD: undefined
    },
    randomInt: () => Number(resetCode),
    createTransport: () => ({
      sendMail: async (message: unknown) => {
        calls.push({ operation: "sendMail" });
        messages.push(message);
        if (mailFailure) throw new Error("synthetic mail failure");
      }
    }),
    hashPassword: async () => "synthetic-new-password-hash",
    database: {
      findUserByEmail: async (emailArg) => {
        calls.push({ operation: "findUser", args: { email: emailArg } });
        return user;
      },
      deleteUnusedTokens: async (userIdArg) => { calls.push({ operation: "deleteOldTokens", args: { userId: userIdArg, usedAt: null } }); },
      createToken: async (args) => { calls.push({ operation: "createToken", args }); return { id: tokenId }; },
      deleteToken: async (id) => { calls.push({ operation: "deleteToken", args: { id } }); },
      findTokenByHash: async (hash) => { calls.push({ operation: "findToken", args: { tokenHash: hash } }); return tokenRecord; },
      transaction: async <T>(callback: (tx: PasswordResetTransaction) => Promise<T>): Promise<T> => {
        const previousTransaction = transactionQueue;
        let releaseTransaction!: () => void;
        transactionQueue = new Promise<void>((resolve) => { releaseTransaction = resolve; });
        await previousTransaction;
        calls.push({ operation: "transaction" });
        const pending = { ...state };
        const tx: PasswordResetTransaction = {
          claimToken: async () => {
            calls.push({ operation: "consumeToken" });
            if (pending.tokenUsed) return 0;
            pending.tokenUsed = true;
            return 1;
          },
          updatePassword: async (userIdArg, passwordHash) => {
              calls.push({ operation: "updateUser", args: { userId: userIdArg, data: { passwordHash, tokenVersion: { increment: 1 } } } });
              pending.passwordHash = passwordHash;
              pending.tokenVersion += 1;
          },
          writeAuditLog: async (userIdArg) => {
              const args = { data: { action: "PASSWORD_RESET", resource: "User", details: "User reset password successfully", userId: userIdArg } };
              calls.push({ operation: "auditLog", args });
              if (transactionFailure) throw new Error("synthetic transaction failure");
              pending.auditCount += 1;
          }
        };
        try {
          const result = await callback(tx);
          Object.assign(state, pending);
          return result;
        } finally {
          releaseTransaction();
        }
      }
    }
  };

  return {
    dependencies,
    calls,
    messages,
    state,
    setMailConfigured(configured: boolean) {
      dependencies.env.SMTP_HOST = configured ? "smtp.test.invalid" : undefined;
      dependencies.env.SMTP_PORT = configured ? 2525 : undefined;
      dependencies.env.SMTP_FROM = configured ? "noreply@example.test" : undefined;
    },
    setUser(value: { id: string } | null) { user = value; },
    setTokenRecord(value: PasswordResetRecord | null) { tokenRecord = value; },
    failMail() { mailFailure = true; },
    failTransaction() { transactionFailure = true; },
    makeTokenRecord(overrides: Partial<PasswordResetRecord> = {}): PasswordResetRecord {
      return {
        id: tokenId,
        userId,
        usedAt: null,
        expiresAt: new Date(Date.now() + 60_000),
        ...overrides
      };
    }
  };
};

test("forgotPassword returns generic 503 without SMTP configuration and does not query dependencies", async () => {
  const fixture = createFixture();
  fixture.setMailConfigured(false);
  const { captured, response } = createResponse();

  await createForgotPasswordHandler(fixture.dependencies)(createRequest({ email }), response, (error) => { throw error; });

  assert.equal(captured.statusCode, 503);
  assert.deepEqual(captured.body, { message: genericMessage });
  assert.deepEqual(fixture.calls, []);
});

test("forgotPassword returns the generic response for an unknown email", async () => {
  const fixture = createFixture();
  fixture.setUser(null);
  const { captured, response } = createResponse();

  await createForgotPasswordHandler(fixture.dependencies)(createRequest({ email }), response, (error) => { throw error; });

  assert.equal(captured.statusCode, 200);
  assert.deepEqual(captured.body, { message: genericMessage });
  assert.deepEqual(fixture.calls.map(({ operation }) => operation), ["findUser"]);
  assert.equal(fixture.messages.length, 0);
});

test("forgotPassword safely removes the newly-created token when delivery fails", async () => {
  const fixture = createFixture();
  fixture.failMail();
  const { captured, response } = createResponse();

  await createForgotPasswordHandler(fixture.dependencies)(createRequest({ email }), response, (error) => { throw error; });

  assert.equal(captured.statusCode, 503);
  assert.deepEqual(captured.body, { message: genericMessage });
  assert.deepEqual(fixture.calls.map(({ operation }) => operation), ["findUser", "deleteOldTokens", "createToken", "sendMail", "deleteToken"]);
  assert.deepEqual(fixture.calls.at(-1)?.args, { id: tokenId });
});

test("resetPassword rejects an expired token", async () => {
  const fixture = createFixture();
  fixture.setTokenRecord(fixture.makeTokenRecord({ expiresAt: new Date(Date.now() - 1) }));
  let nextError: unknown;

  await createResetPasswordHandler(fixture.dependencies)(createRequest({ token: resetCode, password: "new-password-123", email }), createResponse().response, (error) => { nextError = error; });

  assert.ok(nextError instanceof ApiError);
  assert.equal((nextError as ApiError).statusCode, 400);
  assert.equal(fixture.calls.some(({ operation }) => operation === "transaction"), false);
});

test("resetPassword rejects an unknown token", async () => {
  const fixture = createFixture();
  fixture.setTokenRecord(null);
  let nextError: unknown;

  await createResetPasswordHandler(fixture.dependencies)(createRequest({ token: resetCode, password: "new-password-123", email }), createResponse().response, (error) => { nextError = error; });

  assert.ok(nextError instanceof ApiError);
  assert.equal((nextError as ApiError).statusCode, 400);
});

test("resetPassword rejects an already-used token", async () => {
  const fixture = createFixture();
  fixture.setTokenRecord(fixture.makeTokenRecord({ usedAt: new Date() }));
  let nextError: unknown;

  await createResetPasswordHandler(fixture.dependencies)(createRequest({ token: resetCode, password: "new-password-123", email }), createResponse().response, (error) => { nextError = error; });

  assert.ok(nextError instanceof ApiError);
  assert.equal((nextError as ApiError).statusCode, 400);
});

test("successful reset consumes the token, updates password and version, and writes an audit event", async () => {
  const fixture = createFixture();
  fixture.setTokenRecord(fixture.makeTokenRecord());
  const { captured, response } = createResponse();

  await createResetPasswordHandler(fixture.dependencies)(createRequest({ token: resetCode, password: "new-password-123", email }), response, (error) => { throw error; });

  assert.equal(captured.statusCode, 200);
  assert.deepEqual(captured.body, { message: successMessage });
  assert.deepEqual(fixture.calls.filter(({ operation }) => ["consumeToken", "updateUser", "auditLog"].includes(operation)).map(({ operation }) => operation), ["consumeToken", "updateUser", "auditLog"]);
  assert.deepEqual(fixture.calls.find(({ operation }) => operation === "updateUser")?.args, { userId, data: {
    passwordHash: "synthetic-new-password-hash",
    tokenVersion: { increment: 1 }
  } });
  assert.deepEqual(fixture.calls.find(({ operation }) => operation === "auditLog")?.args, { data: {
    action: "PASSWORD_RESET",
    resource: "User",
    details: "User reset password successfully",
    userId
  } });
  assert.deepEqual(fixture.state, { tokenUsed: true, passwordHash: "synthetic-new-password-hash", tokenVersion: 4, auditCount: 1 });
});

test("concurrent reset attempts can consume one token only once", async () => {
  const fixture = createFixture();
  fixture.setTokenRecord(fixture.makeTokenRecord());
  const outcomes: Array<{ status: number; body?: unknown; error?: unknown }> = [];
  const handler = createResetPasswordHandler(fixture.dependencies);

  await Promise.all([1, 2].map(async () => {
    const { captured, response } = createResponse();
    let nextError: unknown;
    await handler(createRequest({ token: resetCode, password: "new-password-123", email }), response, (error) => { nextError = error; });
    outcomes.push({ status: captured.statusCode, body: captured.body, error: nextError });
  }));

  assert.equal(outcomes.filter(({ body }) => typeof body === "object" && body !== null && "message" in body && body.message === successMessage).length, 1);
  assert.equal(outcomes.filter(({ error }) => error instanceof ApiError && error.statusCode === 400).length, 1);
  assert.equal(fixture.calls.filter(({ operation }) => operation === "updateUser").length, 1);
  assert.equal(fixture.calls.filter(({ operation }) => operation === "auditLog").length, 1);
});

test("transaction failure rolls back token consumption, password update, version, and audit state", async () => {
  const fixture = createFixture();
  fixture.setTokenRecord(fixture.makeTokenRecord());
  fixture.failTransaction();
  let nextError: unknown;

  await createResetPasswordHandler(fixture.dependencies)(createRequest({ token: resetCode, password: "new-password-123", email }), createResponse().response, (error) => { nextError = error; });

  assert.ok(nextError instanceof Error);
  assert.match((nextError as Error).message, /synthetic transaction failure/);
  assert.deepEqual(fixture.state, { tokenUsed: false, passwordHash: "old-hash", tokenVersion: 3, auditCount: 0 });
});
