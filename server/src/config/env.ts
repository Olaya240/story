import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const WEAK_DEFAULT_JWT_SECRET = "story-connect-local-development-secret";

const envSchema = z.object({
  PORT: z.coerce.number().default(4000),
  CLIENT_ORIGIN: z.string().default("http://localhost:5173"),
  JWT_SECRET: z.string().min(24).default(WEAK_DEFAULT_JWT_SECRET),
  UPSTASH_REDIS_REST_URL: z.string().url().optional(),
  UPSTASH_REDIS_REST_TOKEN: z.string().min(1).optional(),
  SMTP_HOST: z.string().min(1).optional(),
  SMTP_PORT: z.coerce.number().int().min(1).max(65535).optional(),
  SMTP_SECURE: z.enum(["true", "false"]).default("false").transform((value) => value === "true"),
  SMTP_FROM: z.string().email().optional(),
  SMTP_USER: z.string().optional(),
  SMTP_PASSWORD: z.string().optional(),
  NODE_ENV: z.string().default("development")
});

export const env = envSchema.parse(process.env);

if (env.NODE_ENV === "production" && env.JWT_SECRET === WEAK_DEFAULT_JWT_SECRET) {
  throw new Error(
    "FATAL: JWT_SECRET must be set to a strong, unique value in production. " +
    "The default development secret is not permitted in production environments."
  );
}
