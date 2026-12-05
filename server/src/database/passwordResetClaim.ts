import type { Prisma } from "@prisma/client";

export const claimPasswordResetToken = (transaction: Prisma.TransactionClient, tokenId: string) =>
  transaction.$executeRaw`UPDATE "PasswordResetToken" SET "usedAt" = CURRENT_TIMESTAMP WHERE "id" = ${tokenId} AND "usedAt" IS NULL AND "expiresAt" > CURRENT_TIMESTAMP`;
