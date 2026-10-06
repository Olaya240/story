import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { AppLayout } from "@/layouts/AppLayout";
import { useAuth } from "@/contexts/AuthContext";
import { RoleGuard } from "@/components/auth/RoleGuard";
import AdminPage from "@/pages/AdminPage";
import AdminRolesPage from "@/pages/AdminRolesPage";
import AdminDepartmentsPage from "@/pages/AdminDepartmentsPage";
import AdminAuditLogsPage from "@/pages/AdminAuditLogsPage";
import AdminAiSettingsPage from "@/pages/AdminAiSettingsPage";
import AdminAiAnalyticsPage from "@/pages/AdminAiAnalyticsPage";
import AiAssistantPage from "@/pages/AiAssistantPage";
import AnalyticsPage from "@/pages/AnalyticsPage";
import CareerPage from "@/pages/CareerPage";
import DashboardPage from "@/pages/DashboardPage";
import EmployeeDetailsPage from "@/pages/EmployeeDetailsPage";
import EmployeesPage from "@/pages/EmployeesPage";
import HelpCenterPage from "@/pages/HelpCenterPage";
import LandingPage from "@/pages/LandingPage";
import LoginPage from "@/pages/LoginPage";
import NewsPage from "@/pages/NewsPage";
import NotFoundPage from "@/pages/NotFoundPage";
import NotificationsPage from "@/pages/NotificationsPage";
import ProfilePage from "@/pages/ProfilePage";
import RecognitionPage from "@/pages/RecognitionPage";
import SettingsPage from "@/pages/SettingsPage";
import SurveysPage from "@/pages/SurveysPage";
import SurveyDetailsPage from "@/pages/SurveyDetailsPage";
import TrainingPage from "@/pages/TrainingPage";
import CourseDetailPage from "@/pages/CourseDetailPage";
import RegisterPage from "@/pages/RegisterPage";
import ForgotPasswordPage from "@/pages/ForgotPasswordPage";
import GoalsPage from "@/pages/GoalsPage";
import PerformancePage from "@/pages/PerformancePage";
import KnowledgeBasePage from "@/pages/KnowledgeBasePage";

function ProtectedRoute() {
  const { isInitializing, isAuthenticated } = useAuth();
  const location = useLocation();

  if (isInitializing) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#14171A] text-white">
        <div className="size-10 rounded-2xl bg-[#C9A227]/15 border border-[#C9A227]/40 flex items-center justify-center mb-4">
          <Loader2 className="size-5 text-[#C9A227] animate-spin" />
        </div>
        <p className="text-xs uppercase tracking-[0.2em] text-[#C9A227] font-semibold">Story Connect</p>
        <p className="text-xs text-white/40 mt-1">Verifying authenticated session…</p>
      </div>
    );
  }

  return isAuthenticated ? <AppLayout /> : <Navigate to="/login" replace state={{ from: location }} />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ForgotPasswordPage />} />

      <Route path="/app" element={<ProtectedRoute />}>
        {/* Dynamic Role-Based Dashboard Dispatcher */}
        <Route index element={<DashboardPage />} />
        <Route path="dashboard" element={<Navigate to="/app" replace />} />

        {/* Directory & Team Management */}
        <Route
          path="employees"
          element={
            <RoleGuard allowedRoles={["ADMINISTRATOR", "HR_MANAGER", "DEPARTMENT_MANAGER"]}>
              <EmployeesPage />
            </RoleGuard>
          }
        />
        <Route
          path="employees/:id"
          element={
            <RoleGuard allowedRoles={["ADMINISTRATOR", "HR_MANAGER", "DEPARTMENT_MANAGER"]}>
              <EmployeeDetailsPage />
            </RoleGuard>
          }
        />

        {/* Super Admin Specific Governance Pages */}
        <Route
          path="roles"
          element={
            <RoleGuard allowedRoles={["ADMINISTRATOR"]}>
              <AdminRolesPage />
            </RoleGuard>
          }
        />
        <Route
          path="departments"
          element={
            <RoleGuard allowedRoles={["ADMINISTRATOR"]}>
              <AdminDepartmentsPage />
            </RoleGuard>
          }
        />
        <Route
          path="audit-logs"
          element={
            <RoleGuard allowedRoles={["ADMINISTRATOR"]}>
              <AdminAuditLogsPage />
            </RoleGuard>
          }
        />
        <Route
          path="ai-settings"
          element={
            <RoleGuard allowedRoles={["ADMINISTRATOR"]}>
              <AdminAiSettingsPage />
            </RoleGuard>
          }
        />
        <Route
          path="ai-analytics"
          element={
            <RoleGuard allowedRoles={["ADMINISTRATOR"]}>
              <AdminAiAnalyticsPage />
            </RoleGuard>
          }
        />

        {/* Communications & News */}
        <Route
          path="news"
          element={
            <RoleGuard allowedRoles={["ADMINISTRATOR", "HR_MANAGER", "DEPARTMENT_MANAGER", "EMPLOYEE"]}>
              <NewsPage />
            </RoleGuard>
          }
        />

        {/* Recognition & Culture */}
        <Route path="recognition" element={<RecognitionPage />} />

        {/* Learning & Training */}
        <Route path="training" element={<TrainingPage />} />
        <Route path="training/mastering-vip" element={<Navigate to="/app/training" replace />} />
        <Route path="training/:id" element={<CourseDetailPage />} />

        {/* Career Development */}
        <Route
          path="career"
          element={
            <RoleGuard allowedRoles={["EMPLOYEE", "DEPARTMENT_MANAGER", "HR_MANAGER"]}>
              <CareerPage />
            </RoleGuard>
          }
        />

        {/* Career & Performance Module */}
        <Route
          path="performance"
          element={
            <RoleGuard allowedRoles={["EMPLOYEE", "DEPARTMENT_MANAGER", "HR_MANAGER", "ADMINISTRATOR"]}>
              <PerformancePage />
            </RoleGuard>
          }
        />

        {/* AI Assistant */}
        <Route path="ai-assistant" element={<AiAssistantPage />} />
        <Route path="knowledge" element={<KnowledgeBasePage />} />

        {/* Surveys */}
        <Route
          path="surveys"
          element={
            <RoleGuard allowedRoles={["ADMINISTRATOR", "HR_MANAGER", "DEPARTMENT_MANAGER", "EMPLOYEE"]}>
              <SurveysPage />
            </RoleGuard>
          }
        />
        <Route path="surveys/:id" element={<SurveyDetailsPage />} />

        {/* Enterprise Analytics */}
        <Route
          path="analytics"
          element={
            <RoleGuard allowedRoles={["ADMINISTRATOR", "HR_MANAGER"]}>
              <AnalyticsPage />
            </RoleGuard>
          }
        />

        {/* Super Admin Control */}
        <Route
          path="admin"
          element={
            <RoleGuard allowedRoles={["ADMINISTRATOR"]}>
              <AdminPage />
            </RoleGuard>
          }
        />

        {/* Platform Settings */}
        <Route
          path="settings"
          element={
            <RoleGuard allowedRoles={["ADMINISTRATOR", "HR_MANAGER", "DEPARTMENT_MANAGER", "EMPLOYEE"]}>
              <SettingsPage />
            </RoleGuard>
          }
        />

        {/* Common Pages */}
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="help" element={<HelpCenterPage />} />
        <Route path="goals" element={<RoleGuard allowedRoles={["EMPLOYEE", "DEPARTMENT_MANAGER", "HR_MANAGER", "ADMINISTRATOR"]}><GoalsPage /></RoleGuard>} />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
