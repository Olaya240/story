import type { RequestHandler } from "express";
import { z } from "zod";
import { prisma } from "../database/prismaClient.js";
import { ApiError } from "../middlewares/error.js";

const courseInput = z.object({ title: z.string().trim().min(2).max(160), description: z.string().trim().min(10).max(4000), category: z.string().trim().min(2).max(80), level: z.string().trim().min(2).max(40), duration: z.string().trim().min(2).max(40), thumbnailUrl: z.string().url().optional().nullable(), instructor: z.string().trim().min(2).max(120).optional(), status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).optional() });
const lessonInput = z.object({ title: z.string().trim().min(2).max(160), type: z.enum(["VIDEO", "DOCUMENT", "ARTICLE", "QUIZ"]), videoUrl: z.string().url().or(z.string().startsWith("/")).optional().default(""), order: z.number().int().min(1) });
const progressInput = z.object({ progress: z.number().int().min(0).max(100) });
const quizInput = z.object({ answers: z.record(z.string(), z.string()) });
const id = z.string().min(1);
const staffRoles = ["ADMINISTRATOR", "HR_MANAGER"];

type CourseAccessUser = NonNullable<Express.Request["user"]>;
type CourseDepartmentScope = { departments: { department: { name: string } }[] };

function canAccessCourse(course: CourseDepartmentScope, user: CourseAccessUser) {
  return staffRoles.includes(user.role) || course.departments.length === 0 ||
    course.departments.some(({ department }) => department.name === user.department);
}

function courseScopeWhere(user: CourseAccessUser) {
  return { OR: [
    { departments: { none: {} } },
    { departments: { some: { department: { name: user.department } } } }
  ] };
}

function requireUser(req: Express.Request) { if (!req.user) throw new ApiError(401, "Authentication required"); return req.user; }
function requireLmsStaff(req: Express.Request) { const user = requireUser(req); if (!staffRoles.includes(user.role)) throw new ApiError(403, "Only administrators and HR managers can manage courses"); return user; }
function courseDto(course: { id: string; title: string; description: string | null; category: string; duration: string; level: string; instructor: string | null; image: string | null; status: string; ratingSum: number; ratingCount: number; lessons?: unknown[]; quizQuestions?: unknown[]; enrollments?: { id: string; progress: number; completed: boolean }[] }) {
  const enrollment = course.enrollments?.[0];
  return { id: course.id, title: course.title, description: course.description, category: course.category, duration: course.duration, level: course.level, instructor: course.instructor, thumbnailUrl: course.image, status: course.status, rating: course.ratingCount ? Math.round((course.ratingSum / course.ratingCount) * 10) / 10 : null, lessonCount: course.lessons?.length ?? 0, quizQuestionCount: course.quizQuestions?.length ?? 0, enrollment: enrollment ? { id: enrollment.id, progress: enrollment.progress, completed: enrollment.completed } : null };
}

export const listLmsCourses: RequestHandler = async (req, res, next) => {
  try {
    const user = requireUser(req);
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const category = typeof req.query.category === "string" ? req.query.category : undefined;
    const where: any = {
      ...(staffRoles.includes(user.role) ? {} : { status: "PUBLISHED" }),
      ...(category ? { category } : {})
    };
    const filters: any[] = [];
    if (search) filters.push({ OR: [
      { title: { contains: search } },
      { description: { contains: search } },
      { category: { contains: search } }
    ] });
    if (!staffRoles.includes(user.role)) filters.push(courseScopeWhere(user));
    if (filters.length) where.AND = filters;
    const courses = await prisma.course.findMany({
      where,
      include: { lessons: true, quizQuestions: true, enrollments: { where: { employeeId: user.id }, select: { id: true, progress: true, completed: true } } },
      orderBy: { createdAt: "desc" }
    });
    res.json({ data: courses.map(courseDto) });
  } catch (error) { next(error); }
};

export const getLmsCourse: RequestHandler = async (req, res, next) => {
  try {
    const user = requireUser(req);
    const course = await prisma.course.findUnique({
      where: { id: id.parse(req.params.id) },
      include: {
        lessons: { orderBy: { order: "asc" } },
        quizQuestions: { select: { id: true, prompt: true, options: true } },
        enrollments: { where: { employeeId: user.id }, select: { id: true, progress: true, completed: true } },
        departments: { include: { department: true } }
      }
    });
    if (!course || (course.status !== "PUBLISHED" && !staffRoles.includes(user.role)) || !canAccessCourse(course, user)) {
      throw new ApiError(404, "Course not found");
    }
    res.json({ course: courseDto(course), lessons: course.lessons.map((lesson) => ({ id: lesson.id, title: lesson.title, type: lesson.type, videoUrl: lesson.url, order: lesson.order })), quiz: course.quizQuestions.map((question) => ({ id: question.id, question: question.prompt, options: JSON.parse(question.options) })) });
  } catch (error) { next(error); }
};

export const createLmsCourse: RequestHandler = async (req, res, next) => { try { requireLmsStaff(req); const input = courseInput.parse(req.body); const course = await prisma.course.create({ data: { title: input.title, description: input.description, category: input.category, level: input.level, duration: input.duration, image: input.thumbnailUrl ?? null, instructor: input.instructor ?? "Hotel Executive Academy", status: input.status ?? "PUBLISHED" } }); res.status(201).json({ course: courseDto(course) }); } catch (error) { next(error); } };
export const updateLmsCourse: RequestHandler = async (req, res, next) => { try { requireLmsStaff(req); const input = courseInput.partial().refine((data) => Object.keys(data).length > 0).parse(req.body); const { thumbnailUrl, ...courseData } = input; const course = await prisma.course.update({ where: { id: id.parse(req.params.id) }, data: { ...courseData, ...(thumbnailUrl !== undefined ? { image: thumbnailUrl } : {}) } }); res.json({ course: courseDto(course) }); } catch (error) { next(error); } };
export const deleteLmsCourse: RequestHandler = async (req, res, next) => { try { requireLmsStaff(req); await prisma.course.delete({ where: { id: id.parse(req.params.id) } }); res.status(204).send(); } catch (error) { next(error); } };

export const createLesson: RequestHandler = async (req, res, next) => { try { requireLmsStaff(req); const courseId = id.parse(req.params.id); const input = lessonInput.parse(req.body); const lesson = await prisma.lesson.create({ data: { courseId, title: input.title, type: input.type, url: input.videoUrl, order: input.order } }); res.status(201).json({ lesson: { id: lesson.id, title: lesson.title, type: lesson.type, videoUrl: lesson.url, order: lesson.order } }); } catch (error) { next(error); } };
export const listLessons: RequestHandler = async (req, res, next) => {
  try {
    const user = requireUser(req);
    const course = await prisma.course.findUnique({
      where: { id: id.parse(req.params.id) },
      select: { id: true, status: true, departments: { select: { department: { select: { name: true } } } } }
    });
    if (!course || (course.status !== "PUBLISHED" && !staffRoles.includes(user.role)) || !canAccessCourse(course, user)) {
      throw new ApiError(404, "Course not found");
    }
    const lessons = await prisma.lesson.findMany({ where: { courseId: course.id }, orderBy: { order: "asc" } });
    res.json({ data: lessons.map((lesson) => ({ id: lesson.id, title: lesson.title, type: lesson.type, videoUrl: lesson.url, order: lesson.order })) });
  } catch (error) { next(error); }
};
export const updateLesson: RequestHandler = async (req, res, next) => { try { requireLmsStaff(req); const input = lessonInput.partial().refine((data) => Object.keys(data).length > 0).parse(req.body); const lesson = await prisma.lesson.update({ where: { id: id.parse(req.params.lessonId) }, data: { title: input.title, type: input.type, url: input.videoUrl, order: input.order } }); res.json({ lesson: { id: lesson.id, title: lesson.title, type: lesson.type, videoUrl: lesson.url, order: lesson.order } }); } catch (error) { next(error); } };
export const deleteLesson: RequestHandler = async (req, res, next) => { try { requireLmsStaff(req); await prisma.lesson.delete({ where: { id: id.parse(req.params.lessonId) } }); res.status(204).send(); } catch (error) { next(error); } };

export const enrollInCourse: RequestHandler = async (req, res, next) => {
  try {
    const user = requireUser(req);
    const courseId = id.parse(req.params.id);
    const course = await prisma.course.findUnique({
      where: { id: courseId },
      include: { departments: { include: { department: true } } }
    });
    if (!course || course.status !== "PUBLISHED" || !canAccessCourse(course, user)) {
      throw new ApiError(404, "Published course not found");
    }
    const enrollment = await prisma.enrollment.upsert({
      where: { employeeId_courseId: { employeeId: user.id, courseId } },
      create: { employeeId: user.id, courseId },
      update: {}
    });
    res.status(201).json({ enrollment });
  } catch (error) { next(error); }
};

async function findOwnedEnrollment(req: Express.Request, enrollmentId: string) {
  const user = requireUser(req);
  const enrollment = await prisma.enrollment.findUnique({
    where: { id: enrollmentId },
    include: {
      employee: { include: { department: true } },
      course: { include: { departments: { include: { department: true } } } }
    }
  });
  if (!enrollment) throw new ApiError(404, "Enrollment not found");
  if (!canAccessCourse(enrollment.course, user)) throw new ApiError(404, "Enrollment not found");
  const allowed = enrollment.employeeId === user.id || staffRoles.includes(user.role) ||
    (user.role === "DEPARTMENT_MANAGER" && enrollment.employee.department.name === user.department);
  if (!allowed) throw new ApiError(403, "You do not have permission to manage this enrollment");
  return enrollment;
}
async function issueCertificate(employeeId: string, courseId: string) { const existing = await prisma.certificate.findFirst({ where: { employeeId, courseId } }); if (existing) return existing; const certificate = await prisma.certificate.create({ data: { title: "Story Connect Learning Certificate", employeeId, courseId } }); return prisma.certificate.update({ where: { id: certificate.id }, data: { certificateUrl: `/api/certificates/${certificate.id}/download` } }); }
export const updateEnrollmentProgress: RequestHandler = async (req, res, next) => { try { const enrollment = await findOwnedEnrollment(req, id.parse(req.params.id)); const { progress } = progressInput.parse(req.body); const completed = progress === 100; const updated = await prisma.enrollment.update({ where: { id: enrollment.id }, data: { progress, completed } }); const certificate = completed ? await issueCertificate(enrollment.employeeId, enrollment.courseId) : null; res.json({ enrollment: updated, certificate }); } catch (error) { next(error); } };
export const completeEnrollment: RequestHandler = async (req, res, next) => { try { const enrollment = await findOwnedEnrollment(req, id.parse(req.params.id)); const updated = await prisma.enrollment.update({ where: { id: enrollment.id }, data: { progress: 100, completed: true } }); const certificate = await issueCertificate(enrollment.employeeId, enrollment.courseId); res.json({ enrollment: updated, certificate }); } catch (error) { next(error); } };
export const generateEnrollmentCertificate: RequestHandler = async (req, res, next) => { try { const enrollment = await findOwnedEnrollment(req, id.parse(req.params.id)); if (!enrollment.completed) throw new ApiError(409, "Course completion is required before generating a certificate"); const certificate = await issueCertificate(enrollment.employeeId, enrollment.courseId); res.status(201).json({ certificate }); } catch (error) { next(error); } };
export const myLearning: RequestHandler = async (req, res, next) => {
  try {
    const user = requireUser(req);
    const [enrollments, certificates] = await Promise.all([
      prisma.enrollment.findMany({
        where: { employeeId: user.id },
        include: { course: { include: { lessons: true, quizQuestions: true, departments: { include: { department: true } } } } },
        orderBy: { updatedAt: "desc" }
      }),
      prisma.certificate.findMany({ where: { employeeId: user.id } })
    ]);
    const certificatesByCourse = new Map(certificates.map((certificate) => [certificate.courseId, certificate]));
    const visibleEnrollments = enrollments.filter((item) => canAccessCourse(item.course, user));
    res.json({ data: visibleEnrollments.map((item) => {
      const certificate = certificatesByCourse.get(item.courseId);
      return { ...courseDto({ ...item.course, enrollments: [{ id: item.id, progress: item.progress, completed: item.completed }] }), enrolledAt: item.enrolledAt.toISOString(), certificate: certificate ? { id: certificate.id, url: certificate.certificateUrl } : null };
    }) });
  } catch (error) { next(error); }
};
export const submitQuiz: RequestHandler = async (req, res, next) => {
  try {
    const user = requireUser(req);
    const courseId = id.parse(req.params.id);
    const { answers } = quizInput.parse(req.body);
    const course = await prisma.course.findUnique({
      where: { id: courseId },
      select: { status: true, departments: { select: { department: { select: { name: true } } } } }
    });
    if (!course || (course.status !== "PUBLISHED" && !staffRoles.includes(user.role)) || !canAccessCourse(course, user)) {
      throw new ApiError(404, "Course not found");
    }
    const questions = await prisma.quizQuestion.findMany({ where: { courseId } });
    if (!questions.length) throw new ApiError(400, "This course does not have a quiz");
    const correct = questions.filter((question) => answers[question.id] === question.answer).length;
    const score = Math.round((correct / questions.length) * 100);
    const attempt = await prisma.quizAttempt.create({ data: { employeeId: user.id, courseId, score, answers: JSON.stringify(answers) } });
    let certificate = null;
    if (score >= 80) {
      const enrollment = await prisma.enrollment.upsert({
        where: { employeeId_courseId: { employeeId: user.id, courseId } },
        create: { employeeId: user.id, courseId, progress: 100, completed: true },
        update: { progress: 100, completed: true }
      });
      certificate = await issueCertificate(enrollment.employeeId, courseId);
    }
    res.status(201).json({ attempt: { id: attempt.id, score, correctAnswers: correct, totalQuestions: questions.length, passed: score >= 80 }, certificate });
  } catch (error) { next(error); }
};
export const listMyCertificates: RequestHandler = async (req, res, next) => { try { const user = requireUser(req); const certificates = await prisma.certificate.findMany({ where: { employeeId: user.id }, include: { course: true }, orderBy: { issuedAt: "desc" } }); res.json({ data: certificates.map((certificate) => ({ id: certificate.id, title: certificate.title, issuedAt: certificate.issuedAt.toISOString(), certificateUrl: certificate.certificateUrl, course: { id: certificate.course?.id, title: certificate.course?.title } })) }); } catch (error) { next(error); } };
export const downloadCertificate: RequestHandler = async (req, res, next) => { try { const user = requireUser(req); const certificate = await prisma.certificate.findUnique({ where: { id: id.parse(req.params.id) }, include: { employee: true, course: true } }); if (!certificate) throw new ApiError(404, "Certificate not found"); if (certificate.employeeId !== user.id && !staffRoles.includes(user.role)) throw new ApiError(403, "You do not have permission to download this certificate"); res.type("html").attachment(`story-connect-${certificate.id}.html`).send(`<!doctype html><html><body style="font-family:Arial;text-align:center;padding:80px"><h1>Story Connect</h1><h2>Learning Certificate</h2><p>This certifies that <strong>${certificate.employee.name}</strong> has successfully completed</p><h2>${certificate.course?.title ?? "Training course"}</h2><p>Issued ${certificate.issuedAt.toDateString()}</p></body></html>`); } catch (error) { next(error); } };
export const trainingAnalytics: RequestHandler = async (req, res, next) => { try { const user = requireUser(req); const employeeWhere = user.role === "DEPARTMENT_MANAGER" ? { department: { name: user.department } } : staffRoles.includes(user.role) ? {} : { id: user.id }; const employees = await prisma.employee.findMany({ where: employeeWhere, select: { id: true } }); const ids = employees.map((employee) => employee.id); const [courses, enrolled, completed] = await Promise.all([prisma.course.count({ where: { status: "PUBLISHED" } }), prisma.enrollment.count({ where: { employeeId: { in: ids } } }), prisma.enrollment.count({ where: { employeeId: { in: ids }, completed: true } })]); res.json({ courses, enrolled, completed, completionRate: enrolled ? Math.round((completed / enrolled) * 100) : 0 }); } catch (error) { next(error); } };
