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

export const demoRepository = {
  dashboard() {
    return {
      metrics,
      employees,
      news: news.slice(0, 3),
      recognitions,
      courses,
      surveys,
      activities,
      analyticsSeries,
      departmentPerformance
    };
  },
  employees: () => employees,
  employee: (id: string) => employees.find((employee) => employee.id === id),
  news: () => news,
  recognitions: () => recognitions,
  courses: () => courses,
  surveys: () => surveys,
  analytics: () => ({ analyticsSeries, departmentPerformance, metrics }),
  notifications: () => [
    { id: "note-001", type: "Recognition", title: "Rehab recognized Youssef", unread: true, createdAt: "12 min ago" },
    { id: "note-002", type: "Training", title: "Service Recovery training due Friday", unread: true, createdAt: "1h ago" },
    { id: "note-003", type: "Survey", title: "June Employee Pulse closes soon", unread: false, createdAt: "Yesterday" }
  ]
};


