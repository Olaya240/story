import assert from "node:assert/strict";
import { createHmac, randomUUID } from "node:crypto";
import { after, afterEach, before, test } from "node:test";
import type { Request, Response } from "express";
import { PrismaClient } from "@prisma/client";
import { ApiError } from "../middlewares/error.js";
import { createResetPasswordHandler, type PasswordResetDatabase, type PasswordResetTransaction } from "../controllers/passwordResetController.js";
import { claimPasswordResetToken } from "../database/passwordResetClaim.js";
import { startDisposablePostgres, type DisposablePostgres } from "./support/disposablePostgres.js";

const password = "synthetic-new-password-123";
const initialHash = "synthetic-initial-password-hash";
const resetCode = "246810";
const testSecret = "password-reset-postgres-integration-test-key";

type Fixture = {
  departmentId?: string;
  employeeId?: string;
  userId?: string;
  tokenId?: string;
};

type CapturedResponse = { statusCode: number; body: unknown };

const createRequest = (body: unknown) => ({ body }) as Request;

const createResponse = () => {
  const captured: CapturedResponse = { statusCode: 200, body: undefined };
  const response = {
    status(statusCode: number) {
      captured.statusCode = statusCode;
      return this;
    },
    json(body: unknown) {
      captured.body = body;
      return this;
    }
  };
  return { captured, response: response as unknown as Response };
};

const isSuccessfulResponse = (body: unknown) =>
  typeof body === "object" && body !== null && "message" in body &&
  body.message === "Password updated successfully. You can now sign in with your new credentials.";

let runtime: DisposablePostgres | undefined;
let prisma!: PrismaClient;
let database!: PasswordResetDatabase;
const fixtures: Fixture[] = [];
let readBarrier: { count: number; promise: Promise<void>; release: () => void } | undefined;
let failAfterAuditWrite = false;

const createDatabaseAdapter = (client: PrismaClient): PasswordResetDatabase => ({
  findUserByEmail: async (email) => {
    const user = await client.user.findUnique({ where: { email }, select: { id: true } });
    return user;
  },
  deleteUnusedTokens: async (userId) => {
    await client.passwordResetToken.deleteMany({ where: { userId, usedAt: null } });
  },
  createToken: async (data) => client.passwordResetToken.create({ data, select: { id: true } }),
  deleteToken: async (id) => {
    await client.passwordResetToken.delete({ where: { id } });
  },
  findTokenByHash: async (tokenHash) => {
    const record = await client.passwordResetToken.findUnique({
      where: { tokenHash },
      select: { id: true, userId: true, usedAt: true, expiresAt: true }
    });
    const barrier = readBarrier;
    if (barrier) {
      barrier.count += 1;
      if (barrier.count === 2) readBarrier = undefined;
      barrier.release();
      await barrier.promise;
    }
    return record;
  },
  transaction: (callback) => client.$transaction((tx) => callback({
    claimToken: (tokenId) => claimPasswordResetToken(tx, tokenId),
    updatePassword: async (userId, passwordHash) => {
      await tx.user.update({ where: { id: userId }, data: { passwordHash, tokenVersion: { increment: 1 } } });
    },
    writeAuditLog: async (userId) => {
      await tx.auditLog.create({
        data: { action: "PASSWORD_RESET", resource: "User", details: "User reset password successfully", userId }
      });
      if (failAfterAuditWrite) {
        failAfterAuditWrite = false;
        throw new Error("synthetic rollback injection");
      }
    }
  } satisfies PasswordResetTransaction))
});

const makeHandler = () => createResetPasswordHandler({
  database,
  env: { JWT_SECRET: testSecret, SMTP_SECURE: false },
  randomInt: () => 123456,
  createTransport: () => { throw new Error("Reset tests must not create a mail transport."); },
  hashPassword: async () => "synthetic-updated-password-hash"
});

const createFixture = async () => {
  const fixture: Fixture = {};
  fixtures.push(fixture);
  const id = randomUUID();
  const department = await prisma.department.create({ data: { name: `Reset integration ${id}` } });
  fixture.departmentId = department.id;
  const employee = await prisma.employee.create({
    data: {
      name: "Synthetic Reset Test",
      email: `reset-${id}@example.test`,
      title: "Integration Test",
      departmentId: department.id
    }
  });
  fixture.employeeId = employee.id;
  const user = await prisma.user.create({
    data: {
      email: `reset-user-${id}@example.test`,
      passwordHash: initialHash,
      employeeId: employee.id
    }
  });
  fixture.userId = user.id;
  const tokenHash = createHmac("sha256", testSecret).update(resetCode).digest("hex");
  const token = await prisma.passwordResetToken.create({
    data: {
      tokenHash,
      userId: user.id,
      expiresAt: new Date(Date.now() + 5 * 60_000)
    }
  });
  fixture.tokenId = token.id;
  return { fixture, user, token };
};

const cleanupFixtures = async () => {
  while (fixtures.length > 0) {
    const fixture = fixtures.pop();
    if (!fixture) continue;
    if (fixture.userId) {
      await prisma.auditLog.deleteMany({ where: { userId: fixture.userId } });
      await prisma.passwordResetToken.deleteMany({ where: { userId: fixture.userId } });
      await prisma.user.deleteMany({ where: { id: fixture.userId } });
    }
    if (fixture.employeeId) await prisma.employee.deleteMany({ where: { id: fixture.employeeId } });
    if (fixture.departmentId) await prisma.department.deleteMany({ where: { id: fixture.departmentId } });
  }
};

before(async () => {
  runtime = await startDisposablePostgres();
  prisma = runtime.prisma;
  database = createDatabaseAdapter(prisma);
});

afterEach(async () => {
  readBarrier?.release();
  readBarrier = undefined;
  failAfterAuditWrite = false;
  await cleanupFixtures();
});

after(async () => {
  await runtime?.close();
});

test("two concurrent PostgreSQL reset claims commit exactly one password, version, and audit update", async () => {
  const { user, token } = await createFixture();
  let release!: () => void;
  let timeout!: NodeJS.Timeout;
  const promise = new Promise<void>((resolve) => {
    release = () => {
      clearTimeout(timeout);
      resolve();
    };
  });
  timeout = setTimeout(release, 15_000);
  readBarrier = { count: 0, promise, release };
  const handler = makeHandler();

  const outcomes = await Promise.all([1, 2].map(async () => {
    const { captured, response } = createResponse();
    let nextError: unknown;
    await handler(createRequest({ token: resetCode, password, email: user.email }), response, (error) => { nextError = error; });
    return { captured, nextError };
  }));

  assert.equal(outcomes.filter(({ captured }) => isSuccessfulResponse(captured.body)).length, 1);
  assert.equal(outcomes.filter(({ nextError }) => nextError instanceof ApiError && nextError.statusCode === 400).length, 1);
  const [storedUser, storedToken, auditCount] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: user.id } }),
    prisma.passwordResetToken.findUniqueOrThrow({ where: { id: token.id } }),
    prisma.auditLog.count({ where: { userId: user.id, action: "PASSWORD_RESET" } })
  ]);
  assert.equal(storedUser.passwordHash, "synthetic-updated-password-hash");
  assert.equal(storedUser.tokenVersion, 1);
  assert.ok(storedToken.usedAt instanceof Date);
  assert.equal(auditCount, 1);
});

test("PostgreSQL rolls back token, password, version, and audit writes when the transaction fails", async () => {
  const { user, token } = await createFixture();
  failAfterAuditWrite = true;
  const { captured, response } = createResponse();
  let nextError: unknown;

  await makeHandler()(
    createRequest({ token: resetCode, password, email: user.email }),
    response,
    (error) => { nextError = error; }
  );

  assert.ok(nextError instanceof Error);
  assert.match(nextError.message, /synthetic rollback injection/);
  const [storedUser, storedToken, auditCount] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: user.id } }),
    prisma.passwordResetToken.findUniqueOrThrow({ where: { id: token.id } }),
    prisma.auditLog.count({ where: { userId: user.id, action: "PASSWORD_RESET" } })
  ]);
  assert.equal(captured.body, undefined);
  assert.equal(storedToken.usedAt, null);
  assert.equal(storedUser.passwordHash, initialHash);
  assert.equal(storedUser.tokenVersion, 0);
  assert.equal(auditCount, 0);
});
