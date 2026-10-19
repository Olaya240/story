import { Router } from "express";
import { authorize } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import { aiQueryRateLimiter } from "../middlewares/rateLimiter.js";
import {
  createEmployee,
  createNews,
  deleteEmployee,
  getAiSettings,
  getAnalytics,
  getDashboard,
  getEmployee,
  globalSearch,
  idParams,
  likeNews,
  listAuditLogs,
  listEmployees,
  listNews,
  updateAiSettings,
  updateEmployee
} from "../controllers/moduleController.js";
import { getAdminDashboard, getHrDashboard } from "../controllers/enterpriseDashboardController.js";
import { getManagerDashboard } from "../controllers/managerDashboardController.js";
import { getAnalyticsOverview } from "../controllers/analyticsController.js";
import { createDepartment, deleteDepartment, listDepartments, updateDepartment } from "../controllers/departmentController.js";
import { listFixedRoles } from "../controllers/adminRolesController.js";
import {
  createRecognition,
  deleteRecognition,
  getMyRecognitionBadges,
  getMyRecognitionStats,
  getRecognitionAnalytics,
  getRecognitionLeaderboard,
  getRecognitionTransactions,
  listRecognitions,
  toggleRecognitionReaction
} from "../controllers/recognitionController.js";
import { createGoal, deleteGoal, listGoals, updateGoal } from "../controllers/goalController.js";
import { completeEnrollment, createLesson, createLmsCourse, deleteLesson, deleteLmsCourse, downloadCertificate, enrollInCourse, generateEnrollmentCertificate, getLmsCourse, listLessons, listLmsCourses, listMyCertificates, myLearning, submitQuiz, trainingAnalytics, updateEnrollmentProgress, updateLesson, updateLmsCourse } from "../controllers/lmsController.js";
import { createSurveyRecord, deleteSurveyRecord, exportSurvey, getSurveyDetails, listSurveyRecords, submitSurveyResponse, surveyAnalytics, updateSurveyRecord } from "../controllers/surveyController.js";
import {
  listPosts,
  getPost,
  createPost,
  updatePost,
  deletePost,
  toggleReaction,
  addComment,
  updateComment,
  deleteComment,
  listAnnouncements,
  createAnnouncement,
  updateAnnouncement,
  deleteAnnouncement,
  getCommunicationAnalytics
} from "../controllers/communicationController.js";
import {
  listGoals as listGoalsPerf,
  createGoal as createGoalPerf,
  updateGoal as updateGoalPerf,
  deleteGoal as deleteGoalPerf,
  listReviews,
  createReview,
  submitSelfAssessment,
  submitManagerAssessment,
  getReview,
  listCareerPaths,
  createCareerPath,
  getMyCareerProfile,
  listCompetencies,
  createCompetency,
  deleteCompetency,
  listPromotions,
  createPromotion,
  updatePromotion,
  getPerformanceAnalytics
} from "../controllers/performanceController.js";
import {
  executeAiQuery,
  listConversations,
  getConversation,
  createConversation,
  renameConversation,
  deleteConversation,
  listKnowledgeDocuments,
  getKnowledgeDocument,
  createKnowledgeDocument,
  deleteKnowledgeDocument,
  getAiAnalyticsOverview
} from "../controllers/aiSystemController.js";
import {
  listInternalJobs,
  getInternalJob,
  createInternalJob,
  updateInternalJob,
  deleteInternalJob,
  listInternalApplications,
  getInternalApplication,
  createInternalApplication,
  updateInternalApplication,
  withdrawInternalApplication,
  getCareerRecommendations,
  getCareerAnalytics,
  getCareerTimeline,
  createCareerMilestone,
  updateCareerMilestone,
  getCareerDevelopmentPlan,
  updateCareerDevelopmentPlan,
  listMentors,
  getMentorById,
  createMentorshipRequest,
  listMentorshipRequests,
  updateMentorshipRequest,
  listMentorshipSessions,
  createMentorshipSession,
  updateMentorshipSession,
  createMentorshipGoal,
  updateMentorshipGoal,
  getMentorshipAnalytics,
  createMentorshipFeedback,
  listMentorshipFeedback
} from "../controllers/careerController.js";

export const moduleRoutes = Router();

const managerRoles = ["ADMINISTRATOR", "HR_MANAGER", "DEPARTMENT_MANAGER"] as const;
const adminRoles = ["ADMINISTRATOR", "HR_MANAGER"] as const;

// ── Communication Module Routes ──
moduleRoutes.get("/posts", listPosts);
moduleRoutes.post("/posts", createPost);
moduleRoutes.get("/posts/:id", validate({ params: idParams }), getPost);
moduleRoutes.patch("/posts/:id", validate({ params: idParams }), updatePost);
moduleRoutes.delete("/posts/:id", validate({ params: idParams }), deletePost);

moduleRoutes.post("/posts/:id/reactions", validate({ params: idParams }), toggleReaction);
moduleRoutes.post("/posts/:id/comments", validate({ params: idParams }), addComment);
moduleRoutes.patch("/posts/:id/comments/:commentId", updateComment);
moduleRoutes.delete("/posts/:id/comments/:commentId", deleteComment);

moduleRoutes.get("/announcements", listAnnouncements);
moduleRoutes.post("/announcements", authorize(...managerRoles), createAnnouncement);
moduleRoutes.patch("/announcements/:id", authorize(...managerRoles), validate({ params: idParams }), updateAnnouncement);
moduleRoutes.delete("/announcements/:id", authorize(...managerRoles), validate({ params: idParams }), deleteAnnouncement);

moduleRoutes.get("/communication/analytics", getCommunicationAnalytics);

moduleRoutes.get("/dashboard", authorize(...adminRoles), getDashboard);
moduleRoutes.get("/dashboard/admin", authorize("ADMINISTRATOR"), getAdminDashboard);
moduleRoutes.get("/dashboard/hr", authorize(...adminRoles), getHrDashboard);
moduleRoutes.get("/manager/dashboard", authorize(...managerRoles), getManagerDashboard);

moduleRoutes.get("/employees", authorize(...managerRoles), listEmployees);
moduleRoutes.get("/employees/:id", authorize(...managerRoles), validate({ params: idParams }), getEmployee);
moduleRoutes.post("/employees", authorize(...adminRoles), createEmployee);
moduleRoutes.patch("/employees/:id", authorize(...adminRoles), validate({ params: idParams }), updateEmployee);
moduleRoutes.delete("/employees/:id", authorize(...adminRoles), validate({ params: idParams }), deleteEmployee);

moduleRoutes.get("/departments", listDepartments);
moduleRoutes.post("/departments", authorize("ADMINISTRATOR"), createDepartment);
moduleRoutes.patch("/departments/:id", authorize("ADMINISTRATOR"), validate({ params: idParams }), updateDepartment);
moduleRoutes.delete("/departments/:id", authorize("ADMINISTRATOR"), validate({ params: idParams }), deleteDepartment);
moduleRoutes.get("/admin/roles", authorize("ADMINISTRATOR"), listFixedRoles);

moduleRoutes.get("/news", listNews);
moduleRoutes.post("/news", authorize(...managerRoles), createNews);
moduleRoutes.post("/news/:id/like", validate({ params: idParams }), likeNews);

moduleRoutes.get("/recognitions", listRecognitions);
moduleRoutes.post("/recognitions", createRecognition);
moduleRoutes.delete("/recognitions/:id", validate({ params: idParams }), deleteRecognition);
moduleRoutes.post("/recognitions/:id/reactions", validate({ params: idParams }), toggleRecognitionReaction);
moduleRoutes.get("/recognition/leaderboard", getRecognitionLeaderboard);
moduleRoutes.get("/recognition/my-stats", getMyRecognitionStats);
moduleRoutes.get("/recognition/points", getMyRecognitionStats);
moduleRoutes.get("/recognition/badges", getMyRecognitionBadges);
moduleRoutes.get("/recognition/transactions", getRecognitionTransactions);
moduleRoutes.get("/recognition/analytics", authorize(...adminRoles), getRecognitionAnalytics);

moduleRoutes.get("/courses", listLmsCourses);
moduleRoutes.get("/learning/courses", listLmsCourses);
moduleRoutes.post("/courses", authorize(...adminRoles), createLmsCourse);
moduleRoutes.get("/courses/:id", validate({ params: idParams }), getLmsCourse);
moduleRoutes.patch("/courses/:id", authorize(...adminRoles), validate({ params: idParams }), updateLmsCourse);
moduleRoutes.delete("/courses/:id", authorize(...adminRoles), validate({ params: idParams }), deleteLmsCourse);
moduleRoutes.get("/courses/:id/lessons", validate({ params: idParams }), listLessons);
moduleRoutes.post("/courses/:id/lessons", authorize(...adminRoles), validate({ params: idParams }), createLesson);
moduleRoutes.patch("/courses/:id/lessons/:lessonId", authorize(...adminRoles), updateLesson);
moduleRoutes.delete("/courses/:id/lessons/:lessonId", authorize(...adminRoles), deleteLesson);
moduleRoutes.post("/courses/:id/enroll", validate({ params: idParams }), enrollInCourse);
moduleRoutes.post("/courses/:id/quiz/submit", validate({ params: idParams }), submitQuiz);
moduleRoutes.patch("/enrollments/:id/progress", validate({ params: idParams }), updateEnrollmentProgress);
moduleRoutes.post("/enrollments/:id/complete", validate({ params: idParams }), completeEnrollment);
moduleRoutes.post("/enrollments/:id/certificate", validate({ params: idParams }), generateEnrollmentCertificate);
moduleRoutes.get("/learning/me", myLearning);
moduleRoutes.get("/certificates/me", listMyCertificates);
moduleRoutes.get("/certificates/:id/download", validate({ params: idParams }), downloadCertificate);
moduleRoutes.get("/training/analytics", trainingAnalytics);

moduleRoutes.get("/surveys", listSurveyRecords);
moduleRoutes.post("/surveys", authorize(...managerRoles), createSurveyRecord);
moduleRoutes.get("/surveys/:id", validate({ params: idParams }), getSurveyDetails);
moduleRoutes.patch("/surveys/:id", authorize(...managerRoles), validate({ params: idParams }), updateSurveyRecord);
moduleRoutes.delete("/surveys/:id", authorize(...managerRoles), validate({ params: idParams }), deleteSurveyRecord);
moduleRoutes.post("/surveys/:id/responses", validate({ params: idParams }), submitSurveyResponse);
moduleRoutes.get("/surveys/:id/analytics", authorize(...managerRoles), validate({ params: idParams }), surveyAnalytics);
moduleRoutes.get("/surveys/:id/export/:format", authorize(...managerRoles), exportSurvey);

moduleRoutes.get("/goals", listGoals);
moduleRoutes.post("/goals", createGoal);
moduleRoutes.patch("/goals/:id", validate({ params: idParams }), updateGoal);
moduleRoutes.delete("/goals/:id", validate({ params: idParams }), deleteGoal);

// ── Career & Performance Module Routes ──
moduleRoutes.get("/performance/goals", listGoalsPerf);
moduleRoutes.post("/performance/goals", createGoalPerf);
moduleRoutes.patch("/performance/goals/:id", updateGoalPerf);
moduleRoutes.delete("/performance/goals/:id", deleteGoalPerf);

moduleRoutes.get("/performance/reviews", listReviews);
moduleRoutes.post("/performance/reviews", authorize(...managerRoles), createReview);
moduleRoutes.get("/performance/reviews/:id", getReview);
moduleRoutes.post("/performance/reviews/:id/self", submitSelfAssessment);
moduleRoutes.post("/performance/reviews/:id/manager", authorize(...managerRoles), submitManagerAssessment);

moduleRoutes.get("/performance/career-paths", listCareerPaths);
moduleRoutes.post("/performance/career-paths", authorize(...adminRoles), createCareerPath);
moduleRoutes.get("/performance/career-profile", getMyCareerProfile);

moduleRoutes.get("/performance/competencies", listCompetencies);
moduleRoutes.post("/performance/competencies", authorize(...adminRoles), createCompetency);
moduleRoutes.delete("/performance/competencies/:id", authorize(...adminRoles), deleteCompetency);

moduleRoutes.get("/performance/promotions", listPromotions);
moduleRoutes.post("/performance/promotions", authorize(...managerRoles), createPromotion);
moduleRoutes.patch("/performance/promotions/:id", authorize(...adminRoles), updatePromotion);

moduleRoutes.get("/performance/analytics", authorize(...managerRoles), getPerformanceAnalytics);

// ── Career Marketplace & Internal Mobility Routes ──
moduleRoutes.get("/career/jobs", listInternalJobs);
moduleRoutes.get("/career/jobs/:id", validate({ params: idParams }), getInternalJob);
moduleRoutes.post("/career/jobs", authorize(...managerRoles), createInternalJob);
moduleRoutes.patch("/career/jobs/:id", authorize(...managerRoles), validate({ params: idParams }), updateInternalJob);
moduleRoutes.delete("/career/jobs/:id", authorize(...adminRoles), validate({ params: idParams }), deleteInternalJob);

moduleRoutes.get("/career/applications", listInternalApplications);
moduleRoutes.get("/career/applications/:id", validate({ params: idParams }), getInternalApplication);
moduleRoutes.post("/career/applications", createInternalApplication);
moduleRoutes.patch("/career/applications/:id", authorize(...managerRoles), validate({ params: idParams }), updateInternalApplication);
moduleRoutes.delete("/career/applications/:id/withdraw", validate({ params: idParams }), withdrawInternalApplication);
moduleRoutes.delete("/career/applications/:id", validate({ params: idParams }), withdrawInternalApplication);

moduleRoutes.get("/career/recommendations", getCareerRecommendations);
moduleRoutes.get("/career/analytics", authorize(...managerRoles), getCareerAnalytics);

moduleRoutes.get("/career/timeline", getCareerTimeline);
moduleRoutes.post("/career/timeline", createCareerMilestone);
moduleRoutes.patch("/career/timeline/:id", validate({ params: idParams }), updateCareerMilestone);

moduleRoutes.get("/career/development-plan", getCareerDevelopmentPlan);
moduleRoutes.patch("/career/development-plan", updateCareerDevelopmentPlan);

// ── Mentorship Engine Routes ──
moduleRoutes.get("/career/mentors", listMentors);
moduleRoutes.get("/career/mentors/:id", validate({ params: idParams }), getMentorById);
moduleRoutes.post("/career/mentorship-requests", createMentorshipRequest);
moduleRoutes.get("/career/mentorship-requests", listMentorshipRequests);
moduleRoutes.patch("/career/mentorship-requests/:id", validate({ params: idParams }), updateMentorshipRequest);

moduleRoutes.get("/career/sessions", listMentorshipSessions);
moduleRoutes.post("/career/sessions", createMentorshipSession);
moduleRoutes.patch("/career/sessions/:id", validate({ params: idParams }), updateMentorshipSession);
moduleRoutes.get("/career/sessions/:id/feedback", validate({ params: idParams }), listMentorshipFeedback);
moduleRoutes.post("/career/sessions/:id/feedback", validate({ params: idParams }), createMentorshipFeedback);

moduleRoutes.post("/career/goals", createMentorshipGoal);
moduleRoutes.patch("/career/goals/:id", validate({ params: idParams }), updateMentorshipGoal);

moduleRoutes.get("/career/mentorship-analytics", getMentorshipAnalytics);

moduleRoutes.get("/analytics", authorize(...managerRoles), getAnalytics);
moduleRoutes.get("/analytics/overview", authorize(...managerRoles), getAnalyticsOverview);

moduleRoutes.post("/ai/query", aiQueryRateLimiter, executeAiQuery);

// ── AI & System Module Routes ──
moduleRoutes.get("/ai/conversations", listConversations);
moduleRoutes.post("/ai/conversations", createConversation);
moduleRoutes.get("/ai/conversations/:id", getConversation);
moduleRoutes.patch("/ai/conversations/:id", renameConversation);
moduleRoutes.delete("/ai/conversations/:id", deleteConversation);

moduleRoutes.get("/knowledge", listKnowledgeDocuments);
moduleRoutes.get("/knowledge/:id", getKnowledgeDocument);
moduleRoutes.post("/knowledge", authorize(...adminRoles), createKnowledgeDocument);
moduleRoutes.delete("/knowledge/:id", authorize(...adminRoles), deleteKnowledgeDocument);

moduleRoutes.get("/admin/ai/analytics/overview", authorize("ADMINISTRATOR"), getAiAnalyticsOverview);

moduleRoutes.get("/search", globalSearch);

moduleRoutes.get("/audit-logs", authorize("ADMINISTRATOR"), listAuditLogs);
moduleRoutes.get("/admin/audit-logs", authorize("ADMINISTRATOR"), listAuditLogs);
moduleRoutes.get("/admin/ai-settings", authorize("ADMINISTRATOR"), getAiSettings);
moduleRoutes.patch("/admin/ai-settings", authorize("ADMINISTRATOR"), updateAiSettings);

moduleRoutes.get("/dashboard/kpis", authorize(...adminRoles), getDashboard);
