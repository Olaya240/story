import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const defaultDepartments = [
  { name: "Executive Leadership", code: "EXEC" },
  { name: "Human Resources", code: "HR" },
  { name: "Rooms Operations", code: "ROOMS" },
  { name: "Food & Beverage", code: "FB" },
  { name: "Finance & Accounting", code: "FIN" },
  { name: "Spa & Wellness", code: "SPA" },
  { name: "Engineering & Facilities", code: "ENG" }
];

const foundationalCourses = [
  { id: "lms-safety", title: "Hotel Safety Procedures", category: "Compliance", level: "Foundation", duration: "2h 00m", description: "Apply essential safety, incident response, and evacuation procedures in a luxury hotel environment." },
  { id: "lms-guest-experience", title: "Luxury Guest Experience", category: "Guest Experience", level: "Intermediate", duration: "2h 45m", description: "Deliver intuitive, personalised guest moments across every stage of the luxury stay." },
  { id: "lms-recovery", title: "Luxury Service Recovery", category: "Guest Experience", level: "Advanced", duration: "2h 10m", description: "Turn service breakdowns into lasting loyalty through empathetic recovery and decisive follow-through." },
  { id: "lms-communication", title: "Professional Hospitality Communication", category: "Communication", level: "Foundation", duration: "1h 40m", description: "Write, speak, and hand over information with clarity, discretion, and hospitality warmth." },
  { id: "lms-wellbeing", title: "Wellbeing and Burnout Signals", category: "Wellbeing", level: "Foundation", duration: "1h 25m", description: "Recognise early burnout signals, hold supportive conversations, and connect colleagues with the right resources." },
  { id: "lms-leadership", title: "Leadership Excellence", category: "Leadership", level: "Advanced", duration: "4h 00m", description: "Lead high-performing hospitality teams through standards, trust, accountability, and service vision." }
];

async function safeUpsertDepartment(dept: { name: string; code: string }) {
  // 1. Try finding by unique code first
  let existing = await prisma.department.findUnique({
    where: { code: dept.code }
  });

  if (existing) {
    if (existing.name !== dept.name) {
      const nameConflict = await prisma.department.findUnique({
        where: { name: dept.name }
      });
      if (!nameConflict) {
        existing = await prisma.department.update({
          where: { id: existing.id },
          data: { name: dept.name }
        });
      }
    }
    return existing;
  }

  // 2. Try finding by unique name if code was different or unset
  existing = await prisma.department.findUnique({
    where: { name: dept.name }
  });

  if (existing) {
    const codeConflict = await prisma.department.findUnique({
      where: { code: dept.code }
    });
    if (!codeConflict) {
      existing = await prisma.department.update({
        where: { id: existing.id },
        data: { code: dept.code }
      });
    }
    return existing;
  }

  // 3. Create fresh record if neither exists
  return await prisma.department.create({
    data: {
      name: dept.name,
      code: dept.code
    }
  });
}

async function main() {
  console.log("══════════════════════════════════════════════════════════════");
  console.log("STORY CONNECT — PRODUCTION IDEMPOTENT BOOTSTRAP");
  console.log("══════════════════════════════════════════════════════════════\n");

  const adminEmail = process.env.INITIAL_ADMIN_EMAIL || "admin@hotels-story.com";
  const adminPassword = process.env.INITIAL_ADMIN_PASSWORD;

  // 1. Safe Provisioning of Core Departments
  console.log("1. Provisioning core departments (idempotent)...");
  const createdDepts: Record<string, string> = {};
  for (const dept of defaultDepartments) {
    const d = await safeUpsertDepartment(dept);
    createdDepts[dept.name] = d.id;
    if (d.code) createdDepts[d.code] = d.id;
  }

  // 2. Safe Provisioning of Initial Administrator
  console.log(`2. Verifying Administrator account: ${adminEmail}`);
  let existingUser = await prisma.user.findUnique({
    where: { email: adminEmail }
  });

  if (!existingUser) {
    if (!adminPassword || adminPassword.length < 16) {
      throw new Error("INITIAL_ADMIN_PASSWORD must be explicitly configured with at least 16 characters before creating the initial administrator.");
    }

    let adminEmployee = await prisma.employee.findUnique({
      where: { email: adminEmail }
    });

    if (!adminEmployee) {
      const execDeptId =
        createdDepts["Executive Leadership"] ||
        createdDepts["EXEC"] ||
        Object.values(createdDepts)[0];

      if (!execDeptId) {
        throw new Error("No departments available to attach administrator employee.");
      }

      adminEmployee = await prisma.employee.create({
        data: {
          name: "System Super Administrator",
          email: adminEmail,
          title: "Chief Information & Security Officer",
          location: "Story Connect Central Management",
          status: "Active",
          departmentId: execDeptId
        }
      });
    }

    const passwordHash = await bcrypt.hash(adminPassword, 12);
    existingUser = await prisma.user.create({
      data: {
        email: adminEmail,
        passwordHash,
        role: "ADMINISTRATOR",
        employeeId: adminEmployee.id
      }
    });

    await prisma.employeePoints.upsert({
      where: { employeeId: adminEmployee.id },
      create: { employeeId: adminEmployee.id, totalPoints: 0 },
      update: {}
    });
    console.log(`   - Created new Administrator user for ${adminEmail}`);
  } else {
    if (existingUser.role !== "ADMINISTRATOR") {
      await prisma.user.update({
        where: { id: existingUser.id },
        data: { role: "ADMINISTRATOR" }
      });
    }
    console.log(`   - Existing user found for ${adminEmail}; preserved credentials.`);
  }

  // 3. Provision Foundational Training Courses
  console.log("3. Initializing foundational LMS course catalogue...");
  for (const course of foundationalCourses) {
    await prisma.course.upsert({
      where: { id: course.id },
      create: {
        id: course.id,
        title: course.title,
        category: course.category,
        level: course.level,
        duration: course.duration,
        description: course.description
      },
      update: {
        title: course.title,
        category: course.category,
        level: course.level,
        duration: course.duration,
        description: course.description
      }
    });
  }

  console.log("\n✅ Production idempotent bootstrap complete!");
  console.log("   - 0 duplicate records created");
  console.log("   - 0 existing passwords modified");
  console.log(`   - Administrator verified: ${adminEmail}\n`);
}

main()
  .finally(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error("❌ Production bootstrap error:", error);
    await prisma.$disconnect();
    process.exit(1);
  });
