import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const envSchema = z.object({
  PORT: z.coerce.number().default(4000),
  CLIENT_ORIGIN: z.string().url().default("http://localhost:5173"),
  JWT_SECRET: z.string().min(24).default("story-connect-local-development-secret"),
  NODE_ENV: z.string().default("development")
});

export const env = envSchema.parse(process.env);
