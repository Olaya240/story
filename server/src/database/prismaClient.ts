import { PrismaClient } from "@prisma/client";
import { env } from "../config/env.js";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    // Suppress noisy query logs — error/warn only
    log: env.NODE_ENV === "production" ? ["error"] : ["warn", "error"]
    // connect_timeout=1 is set in DATABASE_URL in .env
    // This makes Prisma fail-fast when PostgreSQL is offline,
    // so in-memory fallbacks activate in ~1s instead of 4s.
  });

if (env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
