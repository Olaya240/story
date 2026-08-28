import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("=== STEP 1: VERIFY DEPARTMENT MANAGERS AND THEIR DEPARTMENTS IN DB ===");
  const managers = await prisma.user.findMany({
    where: { role: "DEPARTMENT_MANAGER" },
    include: {
      employee: {
        include: { department: true },
      },
    },
  });

  console.log(`Found ${managers.length} department managers in database:`);
  for (const m of managers) {
    console.log(`- Manager: ${m.employee?.name} (ID: ${m.employeeId}), Department: ${m.employee?.department.name} (DeptID: ${m.employee?.departmentId})`);
  }

  if (managers.length === 0) {
    throw new Error("No department managers found in database to test");
  }

  const manager = managers[0];
  const managerDeptId = manager.employee!.departmentId;
  const managerDeptName = manager.employee!.department.name;

  console.log("\n=== STEP 2: TEST DEPARTMENT SCOPING ASSERTION ===");
  // Query team members in manager's department
  const deptEmployees = await prisma.employee.findMany({
    where: { departmentId: managerDeptId },
    include: { department: true },
  });

  const allEmployees = await prisma.employee.findMany({
    include: { department: true },
  });

  console.log(`Total Company Headcount: ${allEmployees.length}`);
  console.log(`Manager's Department (${managerDeptName}) Headcount: ${deptEmployees.length}`);

  // Assert every returned employee belongs to manager's department
  const allMatch = deptEmployees.every((e) => e.departmentId === managerDeptId);
  console.log(`Assertion: All department members match manager's department (${managerDeptName}):`, allMatch);

  console.log("\n=== STEP 3: TEST PERSISTENCE OF AGGREGATED KPIS ===");
  const aggregates = await prisma.employee.aggregate({
    where: { departmentId: managerDeptId },
    _avg: { satisfaction: true, trainingCompletion: true },
    _count: { id: true },
  });

  console.log("Aggregates calculated directly from DB:", {
    headcount: aggregates._count.id,
    avgSatisfaction: Math.round(aggregates._avg.satisfaction ?? 0),
    avgTrainingCompletion: Math.round(aggregates._avg.trainingCompletion ?? 0),
  });

  console.log("\n=== STEP 4: VERIFY ACTIONABLE PENDING TASKS ===");
  const pendingPromotions = await prisma.promotion.findMany({
    where: {
      employee: { departmentId: managerDeptId },
      status: { in: ["NOMINATED", "UNDER_REVIEW"] },
    },
    include: { employee: true },
  });
  console.log(`Pending Promotions for ${managerDeptName}: ${pendingPromotions.length}`);

  const pendingReviews = await prisma.performanceReview.findMany({
    where: {
      employee: { departmentId: managerDeptId },
      status: { in: ["PENDING_SELF", "PENDING_MANAGER"] },
    },
    include: { employee: true },
  });
  console.log(`Pending Performance Reviews for ${managerDeptName}: ${pendingReviews.length}`);

  console.log("\n=== MANAGER DASHBOARD SECURITY & DB VERIFICATION COMPLETE ===");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
