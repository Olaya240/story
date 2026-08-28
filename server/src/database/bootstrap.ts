import bcrypt from "bcryptjs";
import { prisma } from "./prismaClient.js";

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

export async function bootstrapProductionDatabase() {
  const adminEmail = process.env.INITIAL_ADMIN_EMAIL || "admin@hotels-story.com";
  const initialPassword = process.env.INITIAL_ADMIN_PASSWORD || "HospitalityAdmin2026!";
  const passwordHash = await bcrypt.hash(initialPassword, 12);

  // 1. Create Core Departments
  const createdDepts: Record<string, string> = {};
  for (const dept of defaultDepartments) {
    const d = await prisma.department.upsert({
      where: { name: dept.name },
      create: { name: dept.name, code: dept.code },
      update: { code: dept.code }
    });
    createdDepts[dept.name] = d.id;
  }

  // 2. Create Initial System Administrator
  const execDeptId: string = createdDepts["Executive Leadership"] || Object.values(createdDepts)[0] || "";

  const adminEmployee = await prisma.employee.upsert({
    where: { email: adminEmail },
    create: {
      name: "System Super Administrator",
      email: adminEmail,
      title: "Chief Information & Security Officer",
      location: "Story Connect Central Management",
      status: "Active",
      department: { connect: { id: execDeptId } }
    },
    update: {
      status: "Active",
      department: { connect: { id: execDeptId } }
    }
  });

  await prisma.user.upsert({
    where: { email: adminEmail },
    create: {
      email: adminEmail,
      passwordHash,
      role: "ADMINISTRATOR",
      employeeId: adminEmployee.id
    },
    update: {
      role: "ADMINISTRATOR",
      passwordHash
    }
  });

  // Initialize point ledger for admin
  await prisma.employeePoints.upsert({
    where: { employeeId: adminEmployee.id },
    create: { employeeId: adminEmployee.id, totalPoints: 0 },
    update: {}
  });

  // 3. Create Foundational Training Courses Catalogue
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

  return { success: true, adminEmail };
}
