import {
  activities,
  analyticsSeries,
  courses,
  departmentPerformance,
  employees,
  metrics,
  news,
  recognitions,
  surveys
} from "@story/shared";

let stateEmployees = [...employees];
let stateNews = [...news];
let stateRecognitions = [...recognitions];
let stateCourses = [...courses];
let stateSurveys = [...surveys];
let stateActivities = [...activities];
let stateNotifications = [
  { id: "note-001", type: "Recognition", title: "Rehab recognized Youssef", body: "Service Star badge awarded for Guest Delight.", unread: true, createdAt: "12 min ago" },
  { id: "note-002", type: "Training", title: "Luxury Service Recovery due Friday", body: "Please complete your mandatory course module.", unread: true, createdAt: "1h ago" },
  { id: "note-003", type: "Survey", title: "June Employee Pulse closes soon", body: "Your feedback matters. Takes 3 minutes.", unread: false, createdAt: "Yesterday" },
  { id: "note-004", type: "Promotion", title: "Career Promotion review approved", body: "Bassma Elmekkaoui was nominated for Rooms Lead.", unread: false, createdAt: "2 days ago" }
];

let stateAuditLogs: Array<{ id: string; action: string; resource: string; details: string; ipAddress: string; userId: string; createdAt: string }> = [
  { id: "audit-001", action: "USER_LOGIN", resource: "AUTH", details: "Successful login for Redoine El Fakir", ipAddress: "192.168.1.45", userId: "emp-001", createdAt: "2026-06-26 09:12:00" },
  { id: "audit-002", action: "UPDATE_PERMISSIONS", resource: "ADMIN", details: "Role permissions updated for Department Managers", ipAddress: "192.168.1.45", userId: "emp-001", createdAt: "2026-06-26 10:45:00" },
  { id: "audit-003", action: "CREATE_NEWS", resource: "COMMUNICATIONS", details: "Published announcement: Signature arrival ritual", ipAddress: "192.168.1.12", userId: "emp-003", createdAt: "2026-06-25 14:20:00" }
];

let stateGoals = [
  { id: "goal-001", employeeId: "emp-001", title: "Standardize luxury room service rituals", status: "IN_PROGRESS", progress: 75, dueDate: "2026-08-30" },
  { id: "goal-002", employeeId: "emp-003", title: "Complete Guest Experience Supervisor certification", status: "IN_PROGRESS", progress: 60, dueDate: "2026-09-15" },
  { id: "goal-003", employeeId: "emp-007", title: "Improve room readiness inspection velocity", status: "COMPLETED", progress: 100, dueDate: "2026-06-15" }
];

let statePromotions = [
  { id: "prom-001", employeeId: "emp-003", nominatorId: "emp-001", fromTitle: "Front Desk Agent", toTitle: "Front Desk Supervisor", status: "UNDER_REVIEW", notes: "Consistently high guest rating scores and strong peer leadership." },
  { id: "prom-002", employeeId: "emp-007", nominatorId: "emp-008", fromTitle: "Housekeeping Coordinator", toTitle: "Assistant Housekeeping Manager", status: "APPROVED", notes: "Exceptional quality audit records and team coordination." }
];

let stateAiSettings = {
  model: "gpt-4o-mini",
  temperature: 0.7,
  autoTrainingRecommendations: true,
  documentSummarizationMaxTokens: 1000,
  enabledModules: ["Policy Q&A", "Course Recommendation", "Announcement Generator", "Document Summary"]
};

export const demoRepository = {
  dashboard() {
    return {
      metrics,
      employees: stateEmployees,
      news: stateNews.slice(0, 5),
      recognitions: stateRecognitions,
      courses: stateCourses,
      surveys: stateSurveys,
      activities: stateActivities,
      notifications: stateNotifications,
      analyticsSeries,
      departmentPerformance
    };
  },
  employees: () => stateEmployees,
  employee: (id: string) => stateEmployees.find((e) => e.id === id),
  addEmployee: (emp: any) => {
    stateEmployees.unshift(emp);
    return emp;
  },
  updateEmployee: (id: string, updates: any) => {
    const idx = stateEmployees.findIndex((e) => e.id === id);
    if (idx !== -1) {
      stateEmployees[idx] = { ...stateEmployees[idx], ...updates };
      return stateEmployees[idx];
    }
    return null;
  },
  deleteEmployee: (id: string) => {
    stateEmployees = stateEmployees.filter((e) => e.id !== id);
  },

  news: () => stateNews,
  addNews: (item: any) => {
    stateNews.unshift(item);
    return item;
  },
  likeNews: (id: string) => {
    const item = stateNews.find((n) => n.id === id);
    if (item) item.likes += 1;
    return item;
  },

  recognitions: () => stateRecognitions,
  addRecognition: (item: any) => {
    stateRecognitions.unshift(item);
    return item;
  },

  courses: () => stateCourses,
  addCourse: (course: any) => {
    stateCourses.unshift(course);
    return course;
  },

  surveys: () => stateSurveys,
  addSurvey: (survey: any) => {
    stateSurveys.unshift(survey);
    return survey;
  },

  analytics: () => ({ analyticsSeries, departmentPerformance, metrics }),
  notifications: () => stateNotifications,
  markNotificationRead: (id: string) => {
    stateNotifications = stateNotifications.map((n) => (n.id === id ? { ...n, unread: false } : n));
    return stateNotifications;
  },
  markAllNotificationsRead: () => {
    stateNotifications = stateNotifications.map((n) => ({ ...n, unread: false }));
    return stateNotifications;
  },

  goals: () => stateGoals,
  addGoal: (goal: any) => {
    stateGoals.unshift(goal);
    return goal;
  },

  promotions: () => statePromotions,
  addPromotion: (prom: any) => {
    statePromotions.unshift(prom);
    return prom;
  },

  auditLogs: () => stateAuditLogs,
  addAuditLog: (log: any) => {
    stateAuditLogs.unshift(log);
  },

  aiSettings: () => stateAiSettings,
  updateAiSettings: (settings: any) => {
    stateAiSettings = { ...stateAiSettings, ...settings };
    return stateAiSettings;
  },

  globalSearch: (query: string) => {
    const q = query.toLowerCase();
    const matchedEmployees = stateEmployees.filter((e) => e.name.toLowerCase().includes(q) || e.title.toLowerCase().includes(q) || e.department.toLowerCase().includes(q));
    const matchedNews = stateNews.filter((n) => n.title.toLowerCase().includes(q) || n.excerpt.toLowerCase().includes(q) || n.category.toLowerCase().includes(q));
    const matchedCourses = stateCourses.filter((c) => c.title.toLowerCase().includes(q) || c.category.toLowerCase().includes(q));
    const matchedRecognitions = stateRecognitions.filter((r) => r.from.toLowerCase().includes(q) || r.to.toLowerCase().includes(q) || r.message.toLowerCase().includes(q));
    const matchedSurveys = stateSurveys.filter((s) => s.title.toLowerCase().includes(q) || s.type.toLowerCase().includes(q));

    return {
      employees: matchedEmployees,
      news: matchedNews,
      courses: matchedCourses,
      recognitions: matchedRecognitions,
      surveys: matchedSurveys
    };
  }
};
