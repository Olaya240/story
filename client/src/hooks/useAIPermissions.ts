import { useAuth } from "@/contexts/AuthContext";
import type { AIFeatureKey } from "@/types/ai";
import type { Role } from "@story/shared";

export function useAIPermissions() {
  const { user } = useAuth();
  const role: Role = user?.role || "EMPLOYEE";

  const canAccess = (feature: AIFeatureKey): boolean => {
    if (role === "ADMINISTRATOR") return true;

    switch (feature) {
      case "ASK_HR_POLICY":
      case "RECOMMEND_COURSE":
      case "EXPLAIN_COURSE":
      case "LEARNING_PLAN":
      case "CAREER_ROADMAP":
      case "SUMMARIZE_PDF":
      case "GENERAL_AI":
        return true; // All roles can access core guidance & personal features

      case "GENERATE_RECOGNITION":
        return role === "HR_MANAGER" || role === "DEPARTMENT_MANAGER";

      case "GENERATE_ANNOUNCEMENT":
      case "ANALYZE_SURVEY":
      case "EMPLOYEE_SUMMARY":
        return role === "HR_MANAGER";

      default:
        return false;
    }
  };

  return { canAccess, role };
}
