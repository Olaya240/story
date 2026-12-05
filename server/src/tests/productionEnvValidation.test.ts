/**
 * Phase 24.2 — Production Environment Validation Tests
 *
 * Verifies that production runtime environment validation:
 * 1. Requires strong JWT_SECRET, Upstash Redis URL/token, and SMTP host/port/from.
 * 2. Rejects default development secret, too-short secret, missing, or malformed credentials.
 * 3. Enforces SMTP username/password pairing (both present or both absent).
 * 4. Never exposes secret, token, or password values in validation error output.
 * 5. Does not block non-production environments (NODE_ENV !== "production").
 * 6. Throws a clear fatal error when assertProductionEnvironment is invoked in production.
 */

import assert from "node:assert/strict";
import { test } from "node:test";
import {
  WEAK_DEFAULT_JWT_SECRET,
  validateProductionEnvironment,
  assertProductionEnvironment
} from "../config/env.js";

const createValidProductionEnv = () => ({
  NODE_ENV: "production",
  JWT_SECRET: "a-very-strong-production-jwt-secret-key-32-chars-long",
  UPSTASH_REDIS_REST_URL: "https://story-connect-redis.upstash.io",
  UPSTASH_REDIS_REST_TOKEN: "valid-upstash-redis-rest-token-12345",
  SMTP_HOST: "smtp.mailprovider.com",
  SMTP_PORT: 587,
  SMTP_FROM: "notifications@storyconnect.hotel",
  SMTP_USER: "smtp-service-user",
  SMTP_PASSWORD: "smtp-service-super-secret-password-xyz"
});

test("complete valid production configuration passes validation", () => {
  const validConfig = createValidProductionEnv();
  const result = validateProductionEnvironment(validConfig);
  assert.equal(result.isValid, true);
  assert.deepEqual(result.errors, []);
});

test("valid production configuration without SMTP auth passes validation", () => {
  const validConfig = createValidProductionEnv();
  delete (validConfig as Record<string, unknown>).SMTP_USER;
  delete (validConfig as Record<string, unknown>).SMTP_PASSWORD;

  const result = validateProductionEnvironment(validConfig);
  assert.equal(result.isValid, true);
  assert.deepEqual(result.errors, []);
});

test("missing JWT secret is rejected and cannot rely on development default", () => {
  const config = createValidProductionEnv();
  delete (config as Record<string, unknown>).JWT_SECRET;

  const result = validateProductionEnvironment(config);
  assert.equal(result.isValid, false);
  assert.ok(
    result.errors.some((err) => err.startsWith("JWT_SECRET:")),
    `Expected JWT_SECRET error, got: ${JSON.stringify(result.errors)}`
  );
});

test("empty string JWT secret is treated as missing and rejected", () => {
  const config = { ...createValidProductionEnv(), JWT_SECRET: "   " };

  const result = validateProductionEnvironment(config);
  assert.equal(result.isValid, false);
  assert.ok(
    result.errors.some((err) => err.startsWith("JWT_SECRET:")),
    `Expected JWT_SECRET error, got: ${JSON.stringify(result.errors)}`
  );
});

test("default development JWT secret is explicitly rejected in production", () => {
  const config = { ...createValidProductionEnv(), JWT_SECRET: WEAK_DEFAULT_JWT_SECRET };

  const result = validateProductionEnvironment(config);
  assert.equal(result.isValid, false);
  assert.ok(
    result.errors.some((err) =>
      err.includes("JWT_SECRET must not use the default development secret in production")
    ),
    `Expected development secret rejection message, got: ${JSON.stringify(result.errors)}`
  );
});

test("too-short JWT secret (< 24 chars) is rejected", () => {
  const config = { ...createValidProductionEnv(), JWT_SECRET: "short-secret-123" };

  const result = validateProductionEnvironment(config);
  assert.equal(result.isValid, false);
  assert.ok(
    result.errors.some((err) => err.includes("JWT_SECRET") && err.includes("24")),
    `Expected length constraint on JWT_SECRET, got: ${JSON.stringify(result.errors)}`
  );
});

test("missing and malformed Upstash Redis URL are rejected", () => {
  // Missing
  const missingUrlConfig = createValidProductionEnv();
  delete (missingUrlConfig as Record<string, unknown>).UPSTASH_REDIS_REST_URL;
  const missingResult = validateProductionEnvironment(missingUrlConfig);
  assert.equal(missingResult.isValid, false);
  assert.ok(
    missingResult.errors.some((err) => err.startsWith("UPSTASH_REDIS_REST_URL:")),
    `Expected missing Redis URL error, got: ${JSON.stringify(missingResult.errors)}`
  );

  // Malformed URL
  const malformedUrlConfig = {
    ...createValidProductionEnv(),
    UPSTASH_REDIS_REST_URL: "not-a-valid-http-url"
  };
  const malformedResult = validateProductionEnvironment(malformedUrlConfig);
  assert.equal(malformedResult.isValid, false);
  assert.ok(
    malformedResult.errors.some((err) => err.includes("UPSTASH_REDIS_REST_URL") && err.includes("url")),
    `Expected invalid URL error for Redis URL, got: ${JSON.stringify(malformedResult.errors)}`
  );
});

test("missing Upstash Redis token is rejected", () => {
  const config = createValidProductionEnv();
  delete (config as Record<string, unknown>).UPSTASH_REDIS_REST_TOKEN;

  const result = validateProductionEnvironment(config);
  assert.equal(result.isValid, false);
  assert.ok(
    result.errors.some((err) => err.startsWith("UPSTASH_REDIS_REST_TOKEN:")),
    `Expected missing Redis token error, got: ${JSON.stringify(result.errors)}`
  );
});

test("missing SMTP host, port, or sender address is rejected", () => {
  for (const field of ["SMTP_HOST", "SMTP_PORT", "SMTP_FROM"] as const) {
    const config = createValidProductionEnv();
    delete (config as Record<string, unknown>)[field];

    const result = validateProductionEnvironment(config);
    assert.equal(result.isValid, false);
    assert.ok(
      result.errors.some((err) => err.startsWith(`${field}:`)),
      `Expected missing error for ${field}, got: ${JSON.stringify(result.errors)}`
    );
  }
});

test("invalid SMTP port (< 1 or > 65535) is rejected", () => {
  for (const invalidPort of [0, -1, 70000, 99999]) {
    const config = { ...createValidProductionEnv(), SMTP_PORT: invalidPort };
    const result = validateProductionEnvironment(config);
    assert.equal(result.isValid, false, `Port ${invalidPort} should be rejected`);
    assert.ok(
      result.errors.some((err) => err.startsWith("SMTP_PORT:")),
      `Expected error on SMTP_PORT for ${invalidPort}, got: ${JSON.stringify(result.errors)}`
    );
  }
});

test("invalid SMTP sender email format is rejected", () => {
  const config = { ...createValidProductionEnv(), SMTP_FROM: "invalid-email-address-no-at" };

  const result = validateProductionEnvironment(config);
  assert.equal(result.isValid, false);
  assert.ok(
    result.errors.some((err) => err.includes("SMTP_FROM") && err.includes("email")),
    `Expected invalid email error for SMTP_FROM, got: ${JSON.stringify(result.errors)}`
  );
});

test("SMTP username and password mismatch is rejected in both directions", () => {
  // User provided, password missing
  const userOnly = createValidProductionEnv();
  delete (userOnly as Record<string, unknown>).SMTP_PASSWORD;
  const userResult = validateProductionEnvironment(userOnly);
  assert.equal(userResult.isValid, false);
  assert.ok(
    userResult.errors.some((err) =>
      err.includes("SMTP_USER and SMTP_PASSWORD must either both be configured or both be omitted")
    ),
    `Expected pairing error when password is missing, got: ${JSON.stringify(userResult.errors)}`
  );

  // Password provided, user missing
  const passOnly = createValidProductionEnv();
  delete (passOnly as Record<string, unknown>).SMTP_USER;
  const passResult = validateProductionEnvironment(passOnly);
  assert.equal(passResult.isValid, false);
  assert.ok(
    passResult.errors.some((err) =>
      err.includes("SMTP_USER and SMTP_PASSWORD must either both be configured or both be omitted")
    ),
    `Expected pairing error when user is missing, got: ${JSON.stringify(passResult.errors)}`
  );
});

test("validation error output never leaks supplied secret or token values", () => {
  const sensitiveToken = "super-secret-upstash-token-abc999";
  const sensitivePassword = "my-private-smtp-password-xyz123";
  const malformedRedisUrlWithPassword = "http://bad-user:secret-in-url@bad";

  const invalidConfig = {
    NODE_ENV: "production",
    JWT_SECRET: "short", // Invalid length
    UPSTASH_REDIS_REST_URL: malformedRedisUrlWithPassword, // Invalid URL
    UPSTASH_REDIS_REST_TOKEN: sensitiveToken, // Present but other fields invalid
    SMTP_HOST: "", // Invalid empty
    SMTP_PORT: 99999, // Invalid port
    SMTP_FROM: "bad-email", // Invalid email
    SMTP_USER: "user-without-pass",
    SMTP_PASSWORD: "" // Empty -> mismatch
  };

  const result = validateProductionEnvironment(invalidConfig);
  assert.equal(result.isValid, false);

  const serializedErrors = result.errors.join(" ");

  assert.equal(
    serializedErrors.includes(sensitiveToken),
    false,
    "Validation errors must not expose UPSTASH_REDIS_REST_TOKEN"
  );
  assert.equal(
    serializedErrors.includes(sensitivePassword),
    false,
    "Validation errors must not expose SMTP_PASSWORD"
  );
  assert.equal(
    serializedErrors.includes("secret-in-url"),
    false,
    "Validation errors must not expose credentials in URL"
  );
});

test("assertProductionEnvironment is a no-op when NODE_ENV is not production", () => {
  // Empty config with development NODE_ENV must not throw
  assert.doesNotThrow(() => {
    assertProductionEnvironment({ NODE_ENV: "development" });
  });

  // Empty config with test NODE_ENV must not throw
  assert.doesNotThrow(() => {
    assertProductionEnvironment({ NODE_ENV: "test" });
  });
});

test("assertProductionEnvironment throws FATAL error on invalid configuration in production", () => {
  const invalidProdConfig = {
    NODE_ENV: "production",
    JWT_SECRET: WEAK_DEFAULT_JWT_SECRET
  };

  assert.throws(
    () => {
      assertProductionEnvironment(invalidProdConfig);
    },
    (err: unknown) => {
      assert.ok(err instanceof Error);
      assert.ok(err.message.startsWith("FATAL: Production environment validation failed:"));
      assert.ok(err.message.includes("JWT_SECRET"));
      assert.ok(err.message.includes("UPSTASH_REDIS_REST_URL"));
      assert.ok(err.message.includes("SMTP_HOST"));
      return true;
    }
  );
});
