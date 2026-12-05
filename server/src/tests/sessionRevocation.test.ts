import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { afterEach, beforeEach, test } from "node:test";
import type { NextFunction, Request, Response } from "express";
import type { AuthUser, Role } from "@story/shared";
import { authenticate, authorize, signToken } from "../middlewares/auth.js";
import { ApiError } from "../middlewares/error.js";
import { prisma } from "../database/prismaClient.js";
import {
  createResetPasswordHandler,
  type PasswordResetDependencies,
  type PasswordResetRecord,
  type PasswordResetTransaction
} from "../controllers/passwordResetController.js";

// ---------------------------------------------------------------------------
// Mock Request / Response Helpers
// ---------------------------------------------------------------------------
type MockContext = {
  req: Request;
  res: Response;
  captured: { statusCode: number; body: unknown };
  nextError: unknown;
  nextCalled: boolean;
};

const createMockContext = (authHeader?: string): MockContext => {
  const captured = { statusCode: 200, body: undefined as unknown };
  let nextCalled = false;
  let nextError: unknown = undefined;

  const req = {
    headers: authHeader ? { authorization: authHeader } : {},
    user: undefined,
    authTokenId: undefined
  } as unknown as Request;

  const res = {
    status(code: number) {
      captured.statusCode = code;
      return this;
    },
    json(body: unknown) {
      captured.body = body;
      return this;
    }
  } as unknown as Response;

  return {
    req,
    res,
    captured,
    get nextCalled() { return nextCalled; },
    set nextCalled(val: boolean) { nextCalled = val; },
    get nextError() { return nextError; },
    set nextError(val: unknown) { nextError = val; }
  };
};

const runMiddleware = async (
  middleware: (req: Request, res: Response, next: NextFunction) => Promise<void> | void,
  ctx: MockContext
): Promise<void> => {
  await new Promise<void>((resolve) => {
    let resolved = false;
    const done = (err?: unknown) => {
      if (resolved) return;
      resolved = true;
      if (err) ctx.nextError = err;
      else ctx.nextCalled = true;
      resolve();
    };

    try {
      const result = middleware(ctx.req, ctx.res, done as NextFunction);
      if (result && typeof (result as Promise<void>).then === "function") {
        (result as Promise<void>).catch((err) => done(err));
      }
    } catch (err) {
      done(err);
    }
  });
};

// ---------------------------------------------------------------------------
// Synthetic State & Prisma Stubs
// ---------------------------------------------------------------------------
const employeeId = "emp-synthetic-session-test";
const userId = "user-synthetic-session-test";
const userEmail = "session-test@example.test";
const jwtSecret = "session-revocation-test-secret-key-32b";
const resetCode = "246810";

let stateTokenVersion = 0;
let stateRole: Role = "EMPLOYEE";
let userExistsInDb = true;

// Store original prisma methods to restore in afterEach
const originalQueryRaw = prisma.$queryRaw;
const originalUserFindUnique = prisma.user.findUnique;

beforeEach(() => {
  stateTokenVersion = 0;
  stateRole = "EMPLOYEE";
  userExistsInDb = true;

  // Stub $queryRaw: authenticate and signToken both query `tokenVersion`
  // query: SELECT "tokenVersion" FROM "User" WHERE "employeeId" = ${...}
  prisma.$queryRaw = (async () => {
    if (!userExistsInDb) return [];
    return [{ tokenVersion: stateTokenVersion }];
  }) as any;

  // Stub user.findUnique: findAuthUserById queries user + employee
  prisma.user.findUnique = (async ({ where }: { where: { employeeId?: string; id?: string } }) => {
    if (!userExistsInDb) return null;
    return {
      id: userId,
      email: userEmail,
      role: stateRole,
      tokenVersion: stateTokenVersion,
      employeeId: where.employeeId ?? employeeId,
      employee: {
        id: where.employeeId ?? employeeId,
        name: "Synthetic Session User",
        email: userEmail,
        title: "Test Specialist",
        department: { name: "Guest Experience" },
        avatar: null
      }
    } as any;
  }) as any;
});

afterEach(() => {
  prisma.$queryRaw = originalQueryRaw;
  prisma.user.findUnique = originalUserFindUnique;
});

// Helper to create synthetic AuthUser matching the stubbed employee
const createSyntheticAuthUser = (role: Role = stateRole): AuthUser => ({
  id: employeeId,
  name: "Synthetic Session User",
  email: userEmail,
  role,
  department: "Guest Experience" as any,
  title: "Test Specialist",
  avatar: "https://example.test/avatar.png"
});

// Helper to simulate a password reset execution using the decoupled controller
const performPasswordReset = async () => {
  const tokenHash = createHmac("sha256", jwtSecret).update(resetCode).digest("hex");
  const tokenRecord: PasswordResetRecord = {
    id: "token-record-123",
    userId,
    usedAt: null,
    expiresAt: new Date(Date.now() + 15 * 60 * 1000)
  };

  const dependencies: PasswordResetDependencies = {
    database: {
      findUserByEmail: async () => ({ id: userId }),
      deleteUnusedTokens: async () => {},
      createToken: async () => ({ id: "token-record-123" }),
      deleteToken: async () => {},
      findTokenByHash: async (h) => (h === tokenHash ? tokenRecord : null),
      transaction: async <T>(callback: (tx: PasswordResetTransaction) => Promise<T>): Promise<T> => {
        return callback({
          claimToken: async () => 1,
          updatePassword: async () => {
            // Emulate production `tokenVersion: { increment: 1 }`
            stateTokenVersion += 1;
          },
          writeAuditLog: async () => {}
        });
      }
    },
    env: { JWT_SECRET: jwtSecret, SMTP_SECURE: false },
    randomInt: () => 123456,
    createTransport: () => ({ sendMail: async () => {} }),
    hashPassword: async () => "synthetic-new-password-hash"
  };

  const handler = createResetPasswordHandler(dependencies);
  const resetCtx = createMockContext();
  resetCtx.req.body = {
    token: resetCode,
    password: "new-super-secure-password-123",
    email: userEmail
  };

  let nextError: unknown;
  await handler(resetCtx.req, resetCtx.res, (err) => {
    nextError = err;
  });

  if (nextError) throw nextError;
  assert.equal(resetCtx.captured.statusCode, 200);
};

// ---------------------------------------------------------------------------
// Test 1: Old JWT rejected after password reset
// ---------------------------------------------------------------------------
test("old JWT is revoked and rejected with HTTP 401 after password reset updates tokenVersion", async () => {
  // 1. Issue an initial valid JWT for the user at tokenVersion = 0
  const user = createSyntheticAuthUser();
  const oldJwt = await signToken(user);
  assert.ok(typeof oldJwt === "string" && oldJwt.length > 0);

  // 2. Verify that the initial JWT authenticates successfully before password reset
  const preResetCtx = createMockContext(`Bearer ${oldJwt}`);
  await runMiddleware(authenticate, preResetCtx);
  assert.equal(preResetCtx.nextCalled, true, "JWT should be accepted before password reset");
  assert.equal(preResetCtx.nextError, undefined);
  assert.equal(preResetCtx.req.user?.id, employeeId);
  assert.equal(preResetCtx.req.user?.role, "EMPLOYEE");

  // 3. Perform a password reset, incrementing tokenVersion from 0 to 1
  assert.equal(stateTokenVersion, 0);
  await performPasswordReset();
  assert.equal(stateTokenVersion, 1, "tokenVersion must increment after password reset");

  // 4. Send the old JWT (carrying ver: 0) to the authenticate middleware
  const postResetCtx = createMockContext(`Bearer ${oldJwt}`);
  await runMiddleware(authenticate, postResetCtx);

  // 5. Assert HTTP 401 and specific revocation error
  assert.equal(postResetCtx.nextCalled, false, "Revoked JWT must not proceed to next()");
  assert.ok(postResetCtx.nextError instanceof ApiError, "Must fail with ApiError");
  assert.equal((postResetCtx.nextError as ApiError).statusCode, 401);
  assert.equal((postResetCtx.nextError as ApiError).message, "Authentication token has been revoked");
  assert.equal(postResetCtx.req.user, undefined, "req.user must not be populated on revoked token");
});

// ---------------------------------------------------------------------------
// Test 2: New JWT accepted
// ---------------------------------------------------------------------------
test("new JWT signed with the updated tokenVersion authenticates successfully", async () => {
  // 1. Perform password reset so stateTokenVersion is 1
  await performPasswordReset();
  assert.equal(stateTokenVersion, 1);

  // 2. Issue a new JWT (signToken reads current tokenVersion from DB stub -> ver: 1)
  const user = createSyntheticAuthUser();
  const newJwt = await signToken(user);

  // 3. Verify the authenticate middleware accepts the new token
  const authCtx = createMockContext(`Bearer ${newJwt}`);
  await runMiddleware(authenticate, authCtx);

  assert.equal(authCtx.nextCalled, true, "New JWT must be accepted");
  assert.equal(authCtx.nextError, undefined);
  assert.equal(authCtx.req.user?.id, employeeId);
  assert.equal(authCtx.req.user?.email, userEmail);
  assert.equal(authCtx.req.user?.role, "EMPLOYEE");
  assert.ok(authCtx.req.authTokenId, "req.authTokenId must be populated from JWT jti");
});

// ---------------------------------------------------------------------------
// Test 3: Role changes take effect immediately without modifying the JWT
// ---------------------------------------------------------------------------
test("authorization uses the current database role rather than stale JWT claims", async () => {
  // 1. Issue a JWT while user's database role is EMPLOYEE
  stateRole = "EMPLOYEE";
  const user = createSyntheticAuthUser("EMPLOYEE");
  const jwtToken = await signToken(user);

  // 2. Authenticate with this token and attempt ADMINISTRATOR authorization
  const initialAuthCtx = createMockContext(`Bearer ${jwtToken}`);
  await runMiddleware(authenticate, initialAuthCtx);
  assert.equal(initialAuthCtx.nextCalled, true);
  assert.equal(initialAuthCtx.req.user?.role, "EMPLOYEE");

  // Verify authorize("ADMINISTRATOR") rejects the EMPLOYEE request with 403
  const initialRbacCtx = createMockContext(`Bearer ${jwtToken}`);
  initialRbacCtx.req.user = initialAuthCtx.req.user;
  await runMiddleware(authorize("ADMINISTRATOR"), initialRbacCtx);
  assert.equal(initialRbacCtx.nextCalled, false);
  assert.ok(initialRbacCtx.nextError instanceof ApiError);
  assert.equal((initialRbacCtx.nextError as ApiError).statusCode, 403);
  assert.equal((initialRbacCtx.nextError as ApiError).message, "You do not have permission to perform this action");

  // 3. Promote the user in the database to ADMINISTRATOR without reissuing the JWT
  stateRole = "ADMINISTRATOR";

  // 4. Send the EXACT SAME JWT through authenticate middleware
  const promotedAuthCtx = createMockContext(`Bearer ${jwtToken}`);
  await runMiddleware(authenticate, promotedAuthCtx);
  assert.equal(promotedAuthCtx.nextCalled, true);

  // Assert that authenticate dynamically populated req.user.role as ADMINISTRATOR from DB
  assert.equal(promotedAuthCtx.req.user?.role, "ADMINISTRATOR", "Role must reflect current database state");

  // 5. Verify authorize("ADMINISTRATOR") now succeeds with the same JWT
  const promotedRbacCtx = createMockContext(`Bearer ${jwtToken}`);
  promotedRbacCtx.req.user = promotedAuthCtx.req.user;
  await runMiddleware(authorize("ADMINISTRATOR"), promotedRbacCtx);
  assert.equal(promotedRbacCtx.nextCalled, true, "Promoted user must now pass authorize('ADMINISTRATOR')");
  assert.equal(promotedRbacCtx.nextError, undefined);

  // 6. Demote user back to EMPLOYEE in database
  stateRole = "EMPLOYEE";
  const demotedAuthCtx = createMockContext(`Bearer ${jwtToken}`);
  await runMiddleware(authenticate, demotedAuthCtx);
  assert.equal(demotedAuthCtx.req.user?.role, "EMPLOYEE", "Demoted role must reflect immediately");

  const demotedRbacCtx = createMockContext(`Bearer ${jwtToken}`);
  demotedRbacCtx.req.user = demotedAuthCtx.req.user;
  await runMiddleware(authorize("ADMINISTRATOR"), demotedRbacCtx);
  assert.equal(demotedRbacCtx.nextCalled, false, "Demoted user must immediately be denied access");
  assert.equal((demotedRbacCtx.nextError as ApiError).statusCode, 403);
});

// ---------------------------------------------------------------------------
// Test 4: Missing, malformed, or tampered tokens are rejected
// ---------------------------------------------------------------------------
test("missing, malformed, or tampered authentication tokens are rejected with HTTP 401", async () => {
  // A. Missing authorization header
  const missingCtx = createMockContext();
  await runMiddleware(authenticate, missingCtx);
  assert.equal(missingCtx.nextCalled, false);
  assert.ok(missingCtx.nextError instanceof ApiError);
  assert.equal((missingCtx.nextError as ApiError).statusCode, 401);
  assert.equal((missingCtx.nextError as ApiError).message, "Authentication token is required");

  // B. Malformed Bearer token
  const malformedCtx = createMockContext("Bearer not-a-valid-jwt");
  await runMiddleware(authenticate, malformedCtx);
  assert.equal(malformedCtx.nextCalled, false);
  assert.ok(malformedCtx.nextError instanceof ApiError);
  assert.equal((malformedCtx.nextError as ApiError).statusCode, 401);

  // C. Token for non-existent database user
  const validToken = await signToken(createSyntheticAuthUser());
  userExistsInDb = false; // simulate account deleted from DB
  const missingUserCtx = createMockContext(`Bearer ${validToken}`);
  await runMiddleware(authenticate, missingUserCtx);
  assert.equal(missingUserCtx.nextCalled, false);
  assert.ok(missingUserCtx.nextError instanceof ApiError);
  assert.equal((missingUserCtx.nextError as ApiError).statusCode, 401);
});
