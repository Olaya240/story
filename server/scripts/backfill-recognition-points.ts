import { backfillRecognitionPoints } from "../src/services/recognitionPointsService.js";
import { prisma } from "../src/database/prismaClient.js";

try {
  await backfillRecognitionPoints();
  console.log("Recognition point backfill completed.");
} finally {
  await prisma.$disconnect();
}
