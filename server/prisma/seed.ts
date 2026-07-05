import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { demoPassword, employees } from "@story/shared";

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash(demoPassword, 12);

  for (const employee of employees) {
    const department = await prisma.department.upsert({
      where: { name: employee.department },
      create: { name: employee.department },
      update: {}
    });

    const savedEmployee = await prisma.employee.upsert({
      where: { email: employee.email },
      create: {
        name: employee.name,
        email: employee.email,
        title: employee.title,
        location: employee.location,
        avatar: employee.avatar,
        satisfaction: employee.satisfaction,
        trainingCompletion: employee.trainingCompletion,
        recognitionScore: employee.recognitionScore,
        careerGoal: employee.careerGoal,
        startDate: new Date(employee.startDate),
        risk: employee.risk,
        departmentId: department.id,
        skills: { create: employee.skills.map((name) => ({ name })) }
      },
      update: {
        title: employee.title,
        location: employee.location,
        departmentId: department.id
      }
    });

    await prisma.user.upsert({
      where: { email: employee.email },
      create: {
        email: employee.email,
        passwordHash,
        role: employee.role,
        employeeId: savedEmployee.id
      },
      update: { role: employee.role, passwordHash }
    });
  }
}

main()
  .finally(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
