import { prisma } from "../database/prismaClient.js";
import { awardRecognitionPoints } from "./recognitionPointsService.js";

export interface BackfillResult {
  totalProcessed: number;
  newlyAwarded: number;
  alreadyProcessed: number;
  errors: string[];
}

/**
 * Operational backfill for legacy recognitions missing EmployeePointTransaction.
 * Must be invoked intentionally - NEVER on routine GET requests.
 */
export async function backfillRecognitionPoints(): Promise<BackfillResult> {
  const unprocessed = await prisma.recognition.findMany({
    where: { pointTransaction: null },
    select: { id: true, fromId: true, toId: true },
    orderBy: { createdAt: "asc" },
  });

  let newlyAwarded = 0;
  let alreadyProcessed = 0;
  const errors: string[] = [];

  for (const rec of unprocessed) {
    try {
      const awarded = await prisma.$transaction((tx) =>
        awardRecognitionPoints(tx, rec.id, rec.fromId, rec.toId)
      );
      if (awarded) {
        newlyAwarded++;
      } else {
        alreadyProcessed++;
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      errors.push("recognition " + rec.id + ": " + msg);
    }
  }

  return { totalProcessed: unprocessed.length, newlyAwarded, alreadyProcessed, errors };
}
