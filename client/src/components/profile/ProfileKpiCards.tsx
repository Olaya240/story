/**
 * ProfileKpiCards.tsx
 * 100% database-driven KPI cards for all 4 roles.
 * Data fetched from GET /api/profile/kpis — zero seed-file imports.
 */
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  Award,
  BookOpen,
  CheckCircle,
  GraduationCap,
  Loader2,
  Shield,
  Star,
  Target,
  TrendingUp,
  Users,
} from "lucide-react";
import type { AuthUser } from "@story/shared";
import { fetcher } from "@/services/api";
import { cn } from "@/utils/cn";

// ── Types ────────────────────────────────────────────────────────────────────

type KpiTone = "gold" | "green" | "blue" | "rose" | "purple" | "slate";

interface KpiItem {
  label: string;
  value: string | number;
  sub?: string;
  icon: React.ReactNode;
  tone: KpiTone;
}

// API response shapes per role
interface AdminKpis  { role: "ADMINISTRATOR"; kpis: { employeeCount: number; courseCount: number; surveyCount: number; recognitionCount: number } }
interface HrKpis     { role: "HR_MANAGER";    kpis: { employeeCount: number; courseCount: number; surveyCount: number; recognitionCount: number } }
interface ManagerKpis { role: "DEPARTMENT_MANAGER"; kpis: { teamSize: number; avgSatisfaction: number; avgTrainingCompletion: number; recognitionCount: number } }
interface EmployeeKpis { role: "EMPLOYEE"; kpis: { trainingCompletion: number; certificateCount: number; recognitionScore: number; goalProgress: number; goalCount: number } }
type KpisResponse = AdminKpis | HrKpis | ManagerKpis | EmployeeKpis;

// ── Styling map ───────────────────────────────────────────────────────────────

const toneStyles: Record<KpiTone, { bg: string; icon: string; val: string }> = {
  gold:   { bg: "bg-[#C9A227]/10",   icon: "text-[#C9A227]",   val: "text-[#8B7319]" },
  green:  { bg: "bg-emerald-500/10", icon: "text-emerald-600", val: "text-emerald-700" },
  blue:   { bg: "bg-blue-500/10",    icon: "text-blue-600",    val: "text-blue-700" },
  rose:   { bg: "bg-rose-500/10",    icon: "text-rose-600",    val: "text-rose-700" },
  purple: { bg: "bg-purple-500/10",  icon: "text-purple-600",  val: "text-purple-700" },
  slate:  { bg: "bg-slate-200/60",   icon: "text-slate-500",   val: "text-slate-700" },
};

// ── KpiCard atom ─────────────────────────────────────────────────────────────

function KpiCard({ item, index }: { item: KpiItem; index: number }) {
  const s = toneStyles[item.tone];
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: index * 0.07 }}
      className="flex flex-col gap-3 rounded-[18px] border border-black/[0.05] bg-white p-5 shadow-[0_2px_12px_rgba(15,23,42,.05)] hover:shadow-[0_6px_24px_rgba(15,23,42,.10)] transition-shadow duration-200 dark:bg-white/[0.04] dark:border-white/[0.08]"
    >
      <div className={cn("flex size-10 items-center justify-center rounded-xl shrink-0", s.bg)}>
        <span className={s.icon}>{item.icon}</span>
      </div>
      <div>
        <p className={cn("text-2xl font-bold leading-none tracking-tight", s.val)}>{item.value}</p>
        <p className="text-[12px] font-semibold text-ink mt-1.5 leading-tight dark:text-white">{item.label}</p>
        {item.sub && <p className="text-[11px] text-slate-400 mt-0.5 font-medium">{item.sub}</p>}
      </div>
    </motion.div>
  );
}

// ── Skeleton ──────────────────────────────────────────────────────────────────

function KpiSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <div
          key={i}
          className="flex flex-col gap-3 rounded-[18px] border border-black/[0.05] bg-white p-5 animate-pulse dark:bg-white/[0.04]"
        >
          <div className="size-10 rounded-xl bg-slate-100 dark:bg-white/10" />
          <div className="space-y-2">
            <div className="h-6 w-16 rounded bg-slate-100 dark:bg-white/10" />
            <div className="h-3 w-24 rounded bg-slate-100 dark:bg-white/10" />
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Role-specific KPI builders ────────────────────────────────────────────────

function buildAdminKpis(kpis: AdminKpis["kpis"]): KpiItem[] {
  return [
    { label: "Total Employees",     value: kpis.employeeCount,   sub: "Active headcount",     icon: <Users className="size-5" />,       tone: "green" },
    { label: "Published Courses",   value: kpis.courseCount,     sub: "LMS catalog",          icon: <BookOpen className="size-5" />,    tone: "blue" },
    { label: "Active Surveys",      value: kpis.surveyCount,     sub: "Open for responses",   icon: <CheckCircle className="size-5" />, tone: "gold" },
    { label: "Recognitions",        value: kpis.recognitionCount, sub: "Total platform",      icon: <Award className="size-5" />,       tone: "purple" },
  ];
}

function buildHrKpis(kpis: HrKpis["kpis"]): KpiItem[] {
  return [
    { label: "Employés gérés",     value: kpis.employeeCount,    sub: "Tous départements",   icon: <Users className="size-5" />,       tone: "green" },
    { label: "Formations actives", value: kpis.courseCount,      sub: "Modules disponibles", icon: <BookOpen className="size-5" />,    tone: "blue" },
    { label: "Sondages actifs",    value: kpis.surveyCount,      sub: "En cours",            icon: <CheckCircle className="size-5" />, tone: "gold" },
    { label: "Reconnaissances",    value: kpis.recognitionCount, sub: "Plateforme",          icon: <Award className="size-5" />,       tone: "purple" },
  ];
}

function buildManagerKpis(kpis: ManagerKpis["kpis"], dept: string): KpiItem[] {
  return [
    { label: "Mon équipe",          value: kpis.teamSize,               sub: dept,              icon: <Users className="size-5" />,       tone: "gold" },
    { label: "Satisfaction équipe", value: `${kpis.avgSatisfaction}%`,  sub: "Score moyen",     icon: <TrendingUp className="size-5" />,  tone: "green" },
    { label: "Formations",          value: `${kpis.avgTrainingCompletion}%`, sub: "Complétion moy.", icon: <GraduationCap className="size-5" />, tone: "blue" },
    { label: "Reconnaissances",     value: kpis.recognitionCount,       sub: "Département",     icon: <Star className="size-5" />,        tone: "purple" },
  ];
}

function buildEmployeeKpis(kpis: EmployeeKpis["kpis"]): KpiItem[] {
  return [
    { label: "Formations",      value: `${kpis.trainingCompletion}%`, sub: "Complétion",       icon: <GraduationCap className="size-5" />, tone: "gold" },
    { label: "Certificats",     value: kpis.certificateCount,         sub: "Vérifiés",         icon: <CheckCircle className="size-5" />,  tone: "green" },
    { label: "Score reconnaissance", value: kpis.recognitionScore,   sub: "Sur 100",          icon: <Award className="size-5" />,        tone: "blue" },
    {
      label: "Objectifs",
      value: kpis.goalCount > 0 ? `${kpis.goalProgress}%` : "—",
      sub: kpis.goalCount > 0 ? `${kpis.goalCount} objectif${kpis.goalCount > 1 ? "s" : ""}` : "Aucun objectif",
      icon: <Target className="size-5" />,
      tone: "purple",
    },
  ];
}

// ── Main export ───────────────────────────────────────────────────────────────

export function ProfileKpiCards({ user }: { user: AuthUser }) {
  const { data, isLoading, isError } = useQuery<KpisResponse>({
    queryKey: ["profile-kpis", user.id],
    queryFn: () => fetcher<KpisResponse>("/profile/kpis"),
    staleTime: 60_000,
  });

  if (isLoading) return <KpiSkeleton />;

  if (isError || !data) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700 dark:bg-red-950/30 dark:border-red-800 dark:text-red-400">
        Impossible de charger les indicateurs. Veuillez rafraîchir la page.
      </div>
    );
  }

  let kpis: KpiItem[];
  switch (data.role) {
    case "ADMINISTRATOR":
      kpis = buildAdminKpis((data as AdminKpis).kpis);
      break;
    case "HR_MANAGER":
      kpis = buildHrKpis((data as HrKpis).kpis);
      break;
    case "DEPARTMENT_MANAGER":
      kpis = buildManagerKpis((data as ManagerKpis).kpis, user.department);
      break;
    case "EMPLOYEE":
    default:
      kpis = buildEmployeeKpis((data as EmployeeKpis).kpis);
  }

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
      {kpis.map((kpi, i) => (
        <KpiCard key={kpi.label} item={kpi} index={i} />
      ))}
    </div>
  );
}
