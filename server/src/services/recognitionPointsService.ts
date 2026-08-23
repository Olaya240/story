import { Prisma, type PrismaClient } from "@prisma/client";
import { recognitionCategories } from "@story/shared";
import { prisma } from "../database/prismaClient.js";

type Db = Prisma.TransactionClient | PrismaClient;

export { recognitionCategories };
export type RecognitionCategory = (typeof recognitionCategories)[number];

export const POINT_RULES = {
  PEER_RECOGNITION: 10,
  DEPARTMENT_RECOGNITION: 15,
  CROSS_DEPARTMENT_RECOGNITION: 20,
} as const;

export const recognitionBadgeRules = [
  { badgeType: "FIRST_RECOGNITION", minimumRecognitions: 1, minimumPoints: 0, title: "First Spark", description: "Received your first colleague recognition award" },
  { badgeType: "FIVE_RECOGNITIONS", minimumRecognitions: 5, minimumPoints: 0, title: "High Five", description: "Received 5 peer recognitions across the platform" },
  { badgeType: "TEN_RECOGNITIONS", minimumRecognitions: 10, minimumPoints: 0, title: "Culture Champion", description: "Recognized 10 times for exceptional hospitality" },
  { badgeType: "FIFTY_POINTS", minimumRecognitions: 0, minimumPoints: 50, title: "Bronze Star", description: "Accumulated 50 lifetime recognition points" },
  { badgeType: "ONE_HUNDRED_POINTS", minimumRecognitions: 0, minimumPoints: 100, title: "Silver Star", description: "Accumulated 100 lifetime recognition points" },
  { badgeType: "TWO_HUNDRED_FIFTY_POINTS", minimumRecognitions: 0, minimumPoints: 250, title: "Gold Luminary", description: "Accumulated 250 lifetime recognition points" },
  { badgeType: "FIVE_HUNDRED_POINTS", minimumRecognitions: 0, minimumPoints: 500, title: "Diamond Legend", description: "Accumulated 500 lifetime recognition points" },
] as const;

export type RecognitionBadgeType = (typeof recognitionBadgeRules)[number]["badgeType"];

function isUniqueRecognitionTransactionError(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

/**
 * Reconciles an employee's total points and automatically awards/revokes badges
 * based on deterministic database counts and transaction aggregates.
 */
export async function reconcileRecognitionState(db: Db, employeeId: string): Promise<void> {
  const [recognitionCount, pointTotal] = await Promise.all([
    db.recognition.count({ where: { toId: employeeId } }),
    db.employeePointTransaction.aggregate({
      where: { employeeId },
      _sum: { points: true },
    }),
  ]);

  const totalPoints = pointTotal._sum.points ?? 0;

  // Upsert total points in EmployeePoints
  await db.employeePoints.upsert({
    where: { employeeId },
    create: { employeeId, totalPoints },
    update: { totalPoints },
  });

  // Calculate qualifying badges
  const qualifying = recognitionBadgeRules.filter(
    (rule) => recognitionCount >= rule.minimumRecognitions && totalPoints >= rule.minimumPoints
  );

  // Automatically award newly unlocked badges
  await Promise.all(
    qualifying.map((rule) =>
      db.employeeBadge.upsert({
        where: {
          employeeId_badgeType: {
            employeeId,
            badgeType: rule.badgeType,
          },
        },
        create: {
          employeeId,
          badgeType: rule.badgeType,
        },
        update: {},
      })
    )
  );

  // Clean up any revoked badges if recognitions were deleted
  await db.employeeBadge.deleteMany({
    where: {
      employeeId,
      badgeType: { notIn: qualifying.map((rule) => rule.badgeType) },
    },
  });
}

/**
 * Calculates deterministic point awards based on relationship between sender & recipient:
 * - Same department: +15 points
 * - Cross-department: +20 points
 * - Fallback / standard peer: +10 points
 */
export function calculateRecognitionPoints(
  fromDeptId: string | null | undefined,
  toDeptId: string | null | undefined
): { points: number; reason: string } {
  if (fromDeptId && toDeptId) {
    if (fromDeptId === toDeptId) {
      return { points: POINT_RULES.DEPARTMENT_RECOGNITION, reason: "DEPARTMENT_RECOGNITION" };
    }
    return { points: POINT_RULES.CROSS_DEPARTMENT_RECOGNITION, reason: "CROSS_DEPARTMENT_RECOGNITION" };
  }
  return { points: POINT_RULES.PEER_RECOGNITION, reason: "PEER_RECOGNITION" };
}

/**
 * Idempotently awards exactly one transaction for a recognition within caller's transaction.
 */
export async function awardRecognitionPoints(
  db: Db,
  recognitionId: string,
  fromId: string,
  toId: string
): Promise<boolean> {
  const [fromEmp, toEmp] = await Promise.all([
    db.employee.findUnique({ where: { id: fromId }, select: { departmentId: true } }),
    db.employee.findUnique({ where: { id: toId }, select: { departmentId: true } }),
  ]);

  const { points, reason } = calculateRecognitionPoints(
    fromEmp?.departmentId,
    toEmp?.departmentId
  );

  try {
    await db.employeePointTransaction.create({
      data: {
        employeeId: toId,
        recognitionId,
        points,
        reason,
      },
    });
  } catch (error) {
    if (isUniqueRecognitionTransactionError(error)) {
      return false; // Transaction already exists, idempotent exit
    }
    throw error;
  }

  await reconcileRecognitionState(db, toId);
  return true;
}

/**
 * Safely removes a point transaction and recalculates the user's points & badges.
 */
export async function reverseRecognitionPoints(
  db: Db,
  recognitionId: string,
  employeeId: string
): Promise<void> {
  await db.employeePointTransaction.deleteMany({ where: { recognitionId } });
  await reconcileRecognitionState(db, employeeId);
}

/**
 * Operational backfill to reconcile points for any legacy recognitions.
 */
export async function backfillRecognitionPoints(): Promise<void> {
  const recognitions = await prisma.recognition.findMany({
    select: { id: true, fromId: true, toId: true },
  });
  for (const rec of recognitions) {
    await prisma.$transaction((tx) =>
      awardRecognitionPoints(tx, rec.id, rec.fromId, rec.toId)
    );
  }
}
