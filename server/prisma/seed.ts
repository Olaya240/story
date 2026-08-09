import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { demoPassword, employees, news, recognitions, courses, surveys, type Role } from "@story/shared";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Story Connect database...");
  const passwordHash = await bcrypt.hash(demoPassword, 12);

  const employeeIdMap: Record<string, string> = {};

  for (const employee of employees) {
    const department = await prisma.department.upsert({
      where: { name: employee.department },
      create: { name: employee.department, code: employee.department.slice(0, 3).toUpperCase() },
      update: {}
    });

    const savedEmployee = await prisma.employee.upsert({
      where: { email: employee.email },
      create: {
        id: employee.id,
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
        risk: employee.risk as any,
        departmentId: department.id,
        skills: { create: employee.skills.map((name) => ({ name })) }
      },
      update: {
        title: employee.title,
        location: employee.location,
        departmentId: department.id
      }
    });

    employeeIdMap[employee.name] = savedEmployee.id;

    await prisma.user.upsert({
      where: { email: employee.email },
      create: {
        email: employee.email,
        passwordHash,
        role: employee.role as any,
        employeeId: savedEmployee.id
      },
      update: { role: employee.role as any, passwordHash }
    });
  }

  const managerEmp = await prisma.employee.findFirst({ where: { email: "redoine.elfakir@hotels-story.com" } });
  if (managerEmp) {
    await prisma.employee.updateMany({
      where: { email: { not: "redoine.elfakir@hotels-story.com" } },
      data: { managerId: managerEmp.id }
    });
  }

  const authorEmp = managerEmp || (await prisma.employee.findFirst());
  if (authorEmp) {
    for (const item of news) {
      await prisma.news.upsert({
        where: { id: item.id },
        create: {
          id: item.id,
          title: item.title,
          category: item.category,
          excerpt: item.excerpt,
          body: item.body,
          image: item.image,
          pinned: item.pinned,
          likes: item.likes,
          authorId: authorEmp.id,
          comments: {
            create: [
              {
                body: "This is fantastic news for our guests and team!",
                authorId: authorEmp.id
              }
            ]
          }
        },
        update: {}
      });
    }
  }

  for (const rec of recognitions) {
    const fromId = employeeIdMap[rec.from] || authorEmp?.id;
    const toId = employeeIdMap[rec.to] || authorEmp?.id;
    if (fromId && toId) {
      await prisma.recognition.upsert({
        where: { id: rec.id },
        create: {
          id: rec.id,
          badge: rec.badge,
          category: rec.category,
          message: rec.message,
          reactions: rec.reactions,
          fromId,
          toId
        },
        update: {}
      });
    }
  }

  for (const c of courses) {
    await prisma.course.upsert({
      where: { id: c.id },
      create: {
        id: c.id,
        title: c.title,
        category: c.category,
        duration: c.duration,
        level: c.level,
        image: c.image,
        description: `Comprehensive training module on ${c.title} designed for luxury hospitality standards.`,
        lessons: {
          create: [
            { title: "Introduction & Core Principles", type: "Video", url: "https://vimeo.com/sample1", order: 1 },
            { title: "Standard Operating Procedures PDF", type: "PDF", url: "https://story-connect.com/docs/sop.pdf", order: 2 },
            { title: "Guest Recovery Mastery Case Study", type: "Video", url: "https://vimeo.com/sample2", order: 3 }
          ]
        },
        quizQuestions: {
          create: [
            {
              prompt: "What is the key priority during a guest recovery situation?",
              options: ["Listen empathetically & act immediately", "Blame other departments", "Ignore the request"],
              answer: "Listen empathetically & act immediately"
            }
          ]
        }
      },
      update: {}
    });
  }

  for (const s of surveys) {
    await prisma.survey.upsert({
      where: { id: s.id },
      create: {
        id: s.id,
        title: s.title,
        type: s.type,
        closesAt: new Date(s.closesAt),
        questions: {
          create: [
            { prompt: "How supported do you feel by your direct manager?", type: "Rating" },
            { prompt: "What improvement would make your work environment better?", type: "Text" }
          ]
        }
      },
      update: {}
    });
  }

  console.log("Database seeded successfully!");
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
