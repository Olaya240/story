import { useAuth } from "@/contexts/AuthContext";
import { AdminDashboardView } from "@/components/dashboard/AdminDashboardView";
import { HrManagerDashboardView } from "@/components/dashboard/HrManagerDashboardView";
import { ManagerDashboardView } from "@/components/dashboard/ManagerDashboardView";
import { EmployeeDashboardView } from "@/components/dashboard/EmployeeDashboardView";

export default function DashboardPage() {
  const { user } = useAuth();

  switch (user?.role) {
    case "ADMINISTRATOR":
      return <AdminDashboardView />;
    case "HR_MANAGER":
      return <HrManagerDashboardView />;
    case "DEPARTMENT_MANAGER":
      return <ManagerDashboardView />;
    case "EMPLOYEE":
    default:
      return <EmployeeDashboardView />;
  }
}
