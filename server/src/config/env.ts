import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

export const WEAK_DEFAULT_JWT_SECRET = "story-connect-local-development-secret";

const emptyToUndefined = (value: unknown) =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

const normalizeBooleanString = (value: unknown) => {
  if (typeof value === "string") {
    const trimmed = value.trim().toLowerCase();
    if (trimmed === "" || trimmed === "false") return "false";
    if (trimmed === "true") return "true";
    return value;
  }
  if (typeof value === "boolean") return value ? "true" : "false";
  return value;
};

// Reusable base validators — single source of truth for both development and production
const jwtSecretValidator = z.string().min(24);
const redisUrlValidator = z.string().url();
const redisTokenValidator = z.string().min(1);
const smtpHostValidator = z.string().min(1);
const smtpPortValidator = z.coerce.number().int().min(1).max(65535);
const smtpFromValidator = z.string().email();

const envSchema = z.object({
  PORT: z.coerce.number().default(4000),
  CLIENT_ORIGIN: z.string().default("http://localhost:5173"),
  JWT_SECRET: jwtSecretValidator.default(WEAK_DEFAULT_JWT_SECRET),
  UPSTASH_REDIS_REST_URL: z.preprocess(emptyToUndefined, redisUrlValidator.optional()),
  UPSTASH_REDIS_REST_TOKEN: z.preprocess(emptyToUndefined, redisTokenValidator.optional()),
  SMTP_HOST: z.preprocess(emptyToUndefined, smtpHostValidator.optional()),
  SMTP_PORT: z.preprocess(emptyToUndefined, smtpPortValidator.optional()),
  SMTP_SECURE: z.preprocess(
    normalizeBooleanString,
    z.enum(["true", "false"]).default("false").transform((value) => value === "true")
  ),
  SMTP_FROM: z.preprocess(emptyToUndefined, smtpFromValidator.optional()),
  SMTP_USER: z.preprocess(emptyToUndefined, z.string().optional()),
  SMTP_PASSWORD: z.preprocess(emptyToUndefined, z.string().optional()),
  NODE_ENV: z.string().default("development")
});

export const env = envSchema.parse(process.env);

if (env.NODE_ENV === "production" && env.JWT_SECRET === WEAK_DEFAULT_JWT_SECRET) {
  throw new Error(
    "FATAL: JWT_SECRET must be set to a strong, unique value in production. " +
    "The default development secret is not permitted in production environments."
  );
}

// Strict schema for production runtime — reuses the exact same base validators
export const productionRequiredEnvSchema = z
  .object({
    JWT_SECRET: z.preprocess(
      emptyToUndefined,
      jwtSecretValidator.refine((secret) => secret !== WEAK_DEFAULT_JWT_SECRET, {
        message: "JWT_SECRET must not use the default development secret in production"
      })
    ),
    UPSTASH_REDIS_REST_URL: z.preprocess(emptyToUndefined, redisUrlValidator),
    UPSTASH_REDIS_REST_TOKEN: z.preprocess(emptyToUndefined, redisTokenValidator),
    SMTP_HOST: z.preprocess(emptyToUndefined, smtpHostValidator),
    SMTP_PORT: z.preprocess(emptyToUndefined, smtpPortValidator),
    SMTP_FROM: z.preprocess(emptyToUndefined, smtpFromValidator),
    SMTP_USER: z.preprocess(emptyToUndefined, z.string().optional()),
    SMTP_PASSWORD: z.preprocess(emptyToUndefined, z.string().optional())
  })
  .refine(
    (data) => Boolean(data.SMTP_USER) === Boolean(data.SMTP_PASSWORD),
    {
      message: "SMTP_USER and SMTP_PASSWORD must either both be configured or both be omitted",
      path: ["SMTP_USER"]
    }
  );

export type ProductionEnvironmentValidationResult = {
  isValid: boolean;
  errors: string[];
};

export const validateProductionEnvironment = (
  targetEnv: unknown = env
): ProductionEnvironmentValidationResult => {
  const parseResult = productionRequiredEnvSchema.safeParse(targetEnv);
  if (parseResult.success) {
    return { isValid: true, errors: [] };
  }

  // Format only field paths and rule violation messages; never echo sensitive input values
  const errors = parseResult.error.issues.map((issue) => {
    const fieldPath = issue.path.join(".") || "configuration";
    return `${fieldPath}: ${issue.message}`;
  });

  return { isValid: false, errors };
};

export const assertProductionEnvironment = (
  targetEnv: { NODE_ENV?: string } & Record<string, unknown> = env
): void => {
  if (targetEnv.NODE_ENV !== "production") return;

  const result = validateProductionEnvironment(targetEnv);
  if (!result.isValid) {
    throw new Error(
      `FATAL: Production environment validation failed: ${result.errors.join("; ")}`
    );
  }
};
