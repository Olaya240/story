import { Navigate, Route, Routes } from "react-router-dom";
import { AppLayout } from "@/layouts/AppLayout";
import { useAuth } from "@/contexts/AuthContext";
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
import TrainingPage from "@/pages/TrainingPage";

function ProtectedRoute() {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <AppLayout /> : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/app" element={<ProtectedRoute />}>
        <Route index element={<DashboardPage />} />
        <Route path="employees" element={<EmployeesPage />} />
        <Route path="employees/:id" element={<EmployeeDetailsPage />} />
        <Route path="news" element={<NewsPage />} />
        <Route path="recognition" element={<RecognitionPage />} />
        <Route path="training" element={<TrainingPage />} />
        <Route path="career" element={<CareerPage />} />
        <Route path="surveys" element={<SurveysPage />} />
        <Route path="analytics" element={<AnalyticsPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="help" element={<HelpCenterPage />} />
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
