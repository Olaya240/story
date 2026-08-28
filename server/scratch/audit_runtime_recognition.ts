import { PrismaClient } from "@prisma/client";
import { awardRecognitionPoints, reverseRecognitionPoints } from "../src/services/recognitionPointsService.js";

const prisma = new PrismaClient({
  log: ["query"],
});

async function main() {
  console.log("=== STEP 0: INITIAL STATE ===");
  // Find sender and receiver employees
  const employees = await prisma.employee.findMany({
    take: 2,
    include: { department: true },
  });

  if (employees.length < 2) {
    throw new Error("Need at least 2 employees to test recognition");
  }

  const sender = employees[0];
  const receiver = employees[1];

  console.log("Sender:", { id: sender.id, name: sender.name, dept: sender.department.name });
  console.log("Receiver:", { id: receiver.id, name: receiver.name, dept: receiver.department.name });

  // Initial state of receiver
  const initialPoints = await prisma.employeePoints.findUnique({ where: { employeeId: receiver.id } });
  const initialTxs = await prisma.employeePointTransaction.findMany({ where: { employeeId: receiver.id } });
  const initialBadges = await prisma.employeeBadge.findMany({ where: { employeeId: receiver.id } });

  console.log("\n[STATE BEFORE]");
  console.log("EmployeePoints:", initialPoints);
  console.log("EmployeePointTransactions:", initialTxs);
  console.log("EmployeeBadges:", initialBadges);

  console.log("\n=== STEP 1: CREATE RECOGNITION (TRANSACTIONAL) ===");
  const createdRecognition = await prisma.$transaction(async (tx) => {
    const rec = await tx.recognition.create({
      data: {
        badge: "Excellence",
        category: "Excellence",
        message: "Runtime audit test: Outstanding luxury concierge service!",
        reactions: 0,
        fromId: sender.id,
        toId: receiver.id,
      },
    });

    await awardRecognitionPoints(tx, rec.id, sender.id, receiver.id);
    return rec;
  });

  console.log("\n[RECOGNITION CREATED]");
  console.log(createdRecognition);

  console.log("\n=== STEP 2: STATE AFTER RECOGNITION CREATION ===");
  const pointsAfterCreate = await prisma.employeePoints.findUnique({ where: { employeeId: receiver.id } });
  const txAfterCreate = await prisma.employeePointTransaction.findMany({ where: { employeeId: receiver.id } });
  const badgesAfterCreate = await prisma.employeeBadge.findMany({ where: { employeeId: receiver.id } });
  const sumAfterCreate = await prisma.employeePointTransaction.aggregate({
    where: { employeeId: receiver.id },
    _sum: { points: true },
  });

  console.log("EmployeePoints row:", pointsAfterCreate);
  console.log("EmployeePointTransaction row:", txAfterCreate);
  console.log("EmployeeBadges awarded:", badgesAfterCreate);
  console.log("Verification totalPoints === SUM(points):", pointsAfterCreate?.totalPoints === sumAfterCreate._sum.points, `(${pointsAfterCreate?.totalPoints} === ${sumAfterCreate._sum.points})`);

  console.log("\n=== STEP 3: VERIFY DUPLICATE TRANSACTION PREVENTION (IDEMPOTENCY / CONSTRAINT) ===");
  try {
    const duplicateAwardResult = await prisma.$transaction(async (tx) => {
      return await awardRecognitionPoints(tx, createdRecognition.id, sender.id, receiver.id);
    });
    console.log("Duplicate award handled idempotently (returned false):", duplicateAwardResult === false);

    // Also attempt raw direct insert to test SQLite P2002 Unique Constraint on recognitionId
    let threwUniqueConstraint = false;
    try {
      await prisma.employeePointTransaction.create({
        data: {
          employeeId: receiver.id,
          recognitionId: createdRecognition.id,
          points: 15,
          reason: "DUPLICATE_ATTEMPT",
        },
      });
    } catch (err: any) {
      if (err.code === "P2002") {
        threwUniqueConstraint = true;
        console.log("Direct duplicate insert rejected by Prisma Unique Constraint (P2002):", true, `(field: ${err.meta?.target})`);
      }
    }
    if (!threwUniqueConstraint) {
      console.error("FAILED: Unique constraint on recognitionId was not enforced!");
    }
  } catch (err) {
    console.error("Duplicate test error:", err);
  }

  console.log("\n=== STEP 4: DELETE RECOGNITION (TRANSACTIONAL REVERSAL) ===");
  await prisma.$transaction(async (tx) => {
    await tx.recognition.delete({ where: { id: createdRecognition.id } });
    await reverseRecognitionPoints(tx, createdRecognition.id, receiver.id);
  });

  console.log("\n=== STEP 5: STATE AFTER RECOGNITION DELETION ===");
  const recAfterDelete = await prisma.recognition.findUnique({ where: { id: createdRecognition.id } });
  const pointsAfterDelete = await prisma.employeePoints.findUnique({ where: { employeeId: receiver.id } });
  const txAfterDelete = await prisma.employeePointTransaction.findMany({ where: { employeeId: receiver.id } });
  const badgesAfterDelete = await prisma.employeeBadge.findMany({ where: { employeeId: receiver.id } });
  const sumAfterDelete = await prisma.employeePointTransaction.aggregate({
    where: { employeeId: receiver.id },
    _sum: { points: true },
  });

  console.log("Recognition exists?:", recAfterDelete !== null);
  console.log("EmployeePoints row:", pointsAfterDelete);
  console.log("EmployeePointTransaction rows remaining:", txAfterDelete);
  console.log("EmployeeBadges remaining:", badgesAfterDelete);
  console.log("Verification totalPoints === SUM(points):", (pointsAfterDelete?.totalPoints ?? 0) === (sumAfterDelete._sum.points ?? 0), `(${pointsAfterDelete?.totalPoints ?? 0} === ${sumAfterDelete._sum.points ?? 0})`);

  console.log("\n=== AUDIT RUNTIME VERIFICATION COMPLETE ===");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
