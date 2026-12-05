import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { employees, news, recognitions, surveys } from "@story/shared";

const prisma = new PrismaClient();

const lmsCourses = [
  ["lms-wellbeing", "Wellbeing and Burnout Signals", "Wellbeing", "Foundation", "1h 25m", "Recognise early burnout signals, hold supportive conversations, and connect colleagues with the right hotel resources."],
  ["lms-coaching", "Manager Coaching Studio", "Leadership", "Intermediate", "3h 30m", "Build practical coaching habits for clear expectations, developmental feedback, and confident one-to-ones."],
  ["lms-recovery", "Luxury Service Recovery", "Guest Experience", "Advanced", "2h 10m", "Turn service breakdowns into lasting loyalty through empathetic recovery and decisive follow-through."],
  ["lms-guest-experience", "Luxury Guest Experience", "Guest Experience", "Intermediate", "2h 45m", "Deliver intuitive, personalised guest moments across every stage of the luxury stay."],
  ["lms-conflict", "Conflict Resolution", "Communication", "Foundation", "1h 50m", "Resolve workplace tension with calm listening, clear boundaries, and constructive agreements."],
  ["lms-communication", "Professional Communication", "Communication", "Foundation", "1h 40m", "Write, speak, and hand over information with clarity, discretion, and hospitality warmth."],
  ["lms-safety", "Hotel Safety Procedures", "Compliance", "Foundation", "2h 00m", "Apply essential safety, incident response, and evacuation procedures in a hotel environment."],
  ["lms-leadership", "Leadership Excellence", "Leadership", "Advanced", "4h 00m", "Lead high-performing hospitality teams through standards, trust, accountability, and service vision."],
  ["lms-performance", "Team Performance Coaching", "Leadership", "Intermediate", "2h 30m", "Use goals, observation, and coaching conversations to improve team performance sustainably."],
  ["lms-wellness", "Employee Wellness Program", "Wellbeing", "Foundation", "1h 15m", "Create daily wellbeing practices that support energy, resilience, and excellent guest service."]
] as const;

async function main() {
  const seedPassword = process.env.SEED_SYNTHETIC_PASSWORD;
  if (process.env.NODE_ENV === "production" || process.env.ALLOW_SYNTHETIC_SEED !== "true") {
    throw new Error("Synthetic seed is disabled unless ALLOW_SYNTHETIC_SEED=true outside production.");
  }
  if (!seedPassword || seedPassword.length < 16) {
    throw new Error("SEED_SYNTHETIC_PASSWORD must be explicitly supplied with at least 16 characters.");
  }
  const databaseUrl = process.env.DATABASE_URL;
  const parsedDatabaseUrl = databaseUrl ? new URL(databaseUrl) : null;
  if (
    !parsedDatabaseUrl || !["postgres:", "postgresql:"].includes(parsedDatabaseUrl.protocol) ||
    !["localhost", "127.0.0.1", "::1"].includes(parsedDatabaseUrl.hostname)
  ) {
    throw new Error("Synthetic seed requires an explicitly configured loopback PostgreSQL database.");
  }

  console.log("Seeding Story Connect database...");
  const passwordHash = await bcrypt.hash(seedPassword, 12);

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

  await prisma.course.deleteMany({ where: { id: { in: ["course-001", "course-002", "course-003"] } } });

  for (const [id, title, category, level, duration, description] of lmsCourses) {
    await prisma.course.upsert({
      where: { id },
      create: {
        id, title, category, duration, level, description,
        image: "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=85",
        instructor: "Story Connect Hospitality Academy",
        status: "PUBLISHED",
        lessons: {
          create: [
            { title: "Introduction and learning outcomes", type: "VIDEO", url: "https://example.com/training/introduction", order: 1 },
            { title: "Practice guide", type: "DOCUMENT", url: "https://example.com/training/guide", order: 2 },
            { title: "Hospitality scenario", type: "ARTICLE", url: "https://example.com/training/scenario", order: 3 }
          ]
        },
        quizQuestions: {
          create: [
            {
              prompt: `What is the central outcome of ${title}?`,
              options: JSON.stringify(["Apply the course principles in daily hospitality work", "Skip established service standards", "Avoid feedback and reflection"]),
              answer: "Apply the course principles in daily hospitality work"
            }
          ]
        }
      },
      update: { title, category, duration, level, description, status: "PUBLISHED", instructor: "Story Connect Hospitality Academy" }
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

  // ── Seed Internal Jobs ──
  const seedJobs = [
    {
      id: "job-paris-01",
      title: "Hotel Manager",
      department: "Management",
      city: "Paris",
      propertyName: "Le Majestic Paris",
      description: "Oversee operational excellence, guest satisfaction, and financial performance across all departments for our premier 5-star flagship property.",
      requirements: JSON.stringify(["Leadership", "Guest Experience", "Budgeting", "Operations", "Opera PMS"]),
      preferredSkills: JSON.stringify(["VIP Hospitality", "French Fluency", "P&L Mastery"]),
      salaryRange: "€95,000 - €120,000",
      employmentType: "Permanent",
      relocationSupported: true,
      imageUrl: "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80",
      status: "OPEN",
      createdById: authorEmp?.id
    },
    {
      id: "job-dubai-02",
      title: "Experience Director",
      department: "Guest Relations",
      city: "Dubai",
      propertyName: "The Azure Atoll",
      description: "Direct luxury guest journey curation, VIP concierge engagements, and signature resort touchpoints in our island sanctuary.",
      requirements: JSON.stringify(["Guest Experience", "VIP Hospitality", "Leadership", "Service Recovery"]),
      preferredSkills: JSON.stringify(["Event Planning", "Resort Operations", "Arabic/English"]),
      salaryRange: "AED 35,000 - AED 45,000/mo (Tax-Free)",
      employmentType: "Seasonal / Perm",
      relocationSupported: true,
      imageUrl: "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=800&q=80",
      status: "OPEN",
      createdById: authorEmp?.id
    },
    {
      id: "job-london-03",
      title: "Strategy Associate",
      department: "Corporate HQ",
      city: "London",
      propertyName: "Corporate HQ - London",
      description: "Collaborate directly with the Executive Committee on brand expansion, asset acquisitions, and regional hospitality performance analytics.",
      requirements: JSON.stringify(["Market Analysis", "Budgeting", "Strategic Expansion", "Operations"]),
      preferredSkills: JSON.stringify(["Financial Modeling", "Presentation Skills", "Hospitality Tech"]),
      salaryRange: "£65,000 - £80,000 + Equity",
      employmentType: "Hybrid",
      relocationSupported: false,
      imageUrl: "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=800&q=80",
      status: "OPEN",
      createdById: authorEmp?.id
    },
    {
      id: "job-geneva-04",
      title: "Director of Guest Relations",
      department: "Front Office",
      city: "Geneva",
      propertyName: "Grand Hotel Geneva",
      description: "Lead the concierge, front desk, and guest services team to deliver Michelin-standard personalized hospitality on Lake Geneva.",
      requirements: JSON.stringify(["Guest Experience", "Opera PMS", "Leadership", "Service Recovery"]),
      preferredSkills: JSON.stringify(["German/French", "VIP Protocol", "Team Coaching"]),
      salaryRange: "CHF 110,000 - CHF 135,000",
      employmentType: "Executive Placement",
      relocationSupported: true,
      imageUrl: "https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=800&q=80",
      status: "OPEN",
      createdById: authorEmp?.id
    }
  ];

  for (const j of seedJobs) {
    await prisma.internalJob.upsert({
      where: { id: j.id },
      create: j,
      update: j
    });
  }

  // ── Seed Employee Skills ──
  const allEmployees = await prisma.employee.findMany();
  for (const emp of allEmployees) {
    const existingCount = await prisma.employeeSkill.count({ where: { employeeId: emp.id } });
    if (existingCount === 0) {
      const skillsToSeed = [
        { skillName: "Guest Experience", level: 4 },
        { skillName: "Leadership", level: 3 },
        { skillName: "Opera PMS", level: 4 },
        { skillName: "Operations", level: 3 },
        { skillName: "Service Recovery", level: 4 },
        { skillName: "VIP Hospitality", level: 3 }
      ];
      for (const s of skillsToSeed) {
        await prisma.employeeSkill.create({
          data: {
            employeeId: emp.id,
            skillName: s.skillName,
            level: s.level
          }
        });
      }
    }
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
