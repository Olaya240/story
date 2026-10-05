import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const WEAK_DEFAULT_JWT_SECRET = "story-connect-local-development-secret";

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

const envSchema = z.object({
  PORT: z.coerce.number().default(4000),
  CLIENT_ORIGIN: z.string().default("http://localhost:5173"),
  JWT_SECRET: z.string().min(24).default(WEAK_DEFAULT_JWT_SECRET),
  UPSTASH_REDIS_REST_URL: z.preprocess(emptyToUndefined, z.string().url().optional()),
  UPSTASH_REDIS_REST_TOKEN: z.preprocess(emptyToUndefined, z.string().min(1).optional()),
  SMTP_HOST: z.preprocess(emptyToUndefined, z.string().min(1).optional()),
  SMTP_PORT: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).max(65535).optional()),
  SMTP_SECURE: z.preprocess(
    normalizeBooleanString,
    z.enum(["true", "false"]).default("false").transform((value) => value === "true")
  ),
  SMTP_FROM: z.preprocess(emptyToUndefined, z.string().email().optional()),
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
