import { useQuery } from "@tanstack/react-query";
import {
  Award,
  Building2,
  Calendar,
  ChevronRight,
  Clock,
  GraduationCap,
  Heart,
  Users,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { fetcher } from "@/services/api";

// ── Types ───────────────────────────────────────────────────────────────────

interface DepartmentInfo {
  id: string;
  name: string;
  property: string;
}

interface ManagerInfo {
  id: string;
  name: string;
  title: string;
  email: string;
  avatar: string | null;
  role: string;
}

interface ManagerKpis {
  teamMembersCount: number;
  activeMembersCount: number;
  avgSatisfactionScore: number | null;
  avgSatisfactionOutOfFive: number | null;
  avgTrainingCompletion: number | null;
  activeCoursesInProgress: number;
  pendingApprovalsCount: number;
  departmentRecognitionsCount: number;
}

interface TeamMember {
  id: string;
  name: string;
  title: string;
  email: string;
  avatar: string | null;
  initials: string;
  status: string;
  satisfaction: number;
  trainingCompletion: number | null;
  activeCoursesCount: number;
  department: string;
  startDate: string;
}

interface PendingTask {
  id: string;
  type: "PERFORMANCE_REVIEW";
  title: string;
  candidateName: string;
  candidateTitle: string;
  candidateAvatar: string | null;
  status: string;
  link: string;
  createdAt: string;
}

interface RecentRecognition {
  id: string;
  badge: string;
  category: string;
  message: string;
  reactions: number;
  from: {
    id: string;
    name: string;
    avatar: string | null;
    initials: string;
  };
  to: {
    id: string;
    name: string;
    avatar: string | null;
    initials: string;
  };
  createdAt: string;
}

interface ManagerDashboardResponse {
  department: DepartmentInfo;
  manager: ManagerInfo;
  kpis: ManagerKpis;
  teamMembers: TeamMember[];
  pendingTasks: PendingTask[];
  recentRecognitions: RecentRecognition[];
}

function MemberAvatar({ name, avatar, initials }: { name: string; avatar: string | null; initials: string }) {
  if (avatar) {
    return <img src={avatar} alt={name} className="size-10 rounded-full object-cover border border-black/5 dark:border-white/10 shrink-0" />;
  }
  return (
    <div className="size-10 rounded-full bg-gradient-to-br from-[#C9A227]/20 to-[#C9A227]/40 text-[#856300] dark:text-[#E6C35C] font-bold text-xs flex items-center justify-center border border-[#C9A227]/30 shrink-0">
      {initials}
    </div>
  );
}

export function ManagerDashboardView() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const { data, isLoading, isError, error, refetch } = useQuery<ManagerDashboardResponse>({
    queryKey: ["manager-dashboard", user?.id],
    queryFn: () => fetcher<ManagerDashboardResponse>("/manager/dashboard"),
    staleTime: 30_000,
  });

  if (isLoading) {
    return (
      <div className="max-w-[1280px] mx-auto space-y-6 pb-12 animate-pulse">
        <div className="h-44 rounded-3xl bg-stone-900/60" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-32 rounded-2xl bg-white dark:bg-white/[0.04] border border-black/5" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 h-96 rounded-2xl bg-white dark:bg-white/[0.04] border border-black/5" />
          <div className="lg:col-span-4 h-96 rounded-2xl bg-white dark:bg-white/[0.04] border border-black/5" />
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="max-w-[1280px] mx-auto p-8 rounded-3xl border border-red-200 bg-red-50 text-red-700 dark:bg-red-950/20 dark:border-red-800 text-center space-y-3">
        <p className="font-bold text-base">Unable to load Department Manager Dashboard</p>
        <p className="text-xs text-red-600 dark:text-red-400">
          {(error as any)?.response?.data?.message || "Please check your network connection and manager authorization."}
        </p>
        <button
          type="button"
          onClick={() => refetch()}
          className="px-3 py-2 rounded-lg bg-red-700 text-white text-xs font-semibold hover:bg-red-800"
        >
          Try again
        </button>
      </div>
    );
  }

  const { department, manager, kpis, teamMembers, pendingTasks, recentRecognitions } = data;
  const managerDisplayName = manager.name || user?.name || "Manager";
  const firstName = managerDisplayName.split(" ")[0] || "Manager";

  return (
    <div className="max-w-[1280px] mx-auto space-y-6 pb-12">
      {/* ── Header Banner ── */}
      <div className="bg-gradient-to-r from-stone-950 via-stone-900 to-stone-800 text-white rounded-3xl p-6 sm:p-8 shadow-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-6 border border-[#C9A227]/20 relative overflow-hidden">
        <div className="absolute -right-16 -bottom-16 size-72 rounded-full bg-[#C9A227]/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 space-y-2">
          <span className="px-3 py-1 rounded-full bg-[#C9A227]/20 text-[#C9A227] border border-[#C9A227]/30 text-[10px] font-bold uppercase tracking-wider inline-flex items-center gap-1.5">
            <Building2 className="w-3.5 h-3.5" /> {department.name} Operations Command
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            {department.name} Team Operations, {firstName}
          </h1>
          <p className="text-xs sm:text-sm text-stone-300 max-w-xl">
            {department.property} · Department-scoped team, training, and review data.
          </p>
        </div>

        {/* Manager Quick Actions */}
        <div className="flex flex-wrap items-center gap-2 shrink-0 relative z-10">
          <button
            onClick={() => navigate("/app/recognition")}
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-[#C9A227] to-[#E6C35C] hover:from-[#B8921F] hover:to-[#D4B14A] text-stone-950 font-bold text-xs transition-all shadow-md active:scale-95"
          >
            <Award className="w-3.5 h-3.5" />
            Recognize Colleague
          </button>
          <button
            onClick={() => navigate("/app/training")}
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs transition-all border border-white/10"
          >
            <GraduationCap className="w-3.5 h-3.5 text-amber-300" />
            Training Catalog
          </button>
          <button
            onClick={() => navigate("/app/employees")}
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs transition-all border border-white/10"
          >
            <Users className="w-3.5 h-3.5 text-amber-300" />
            Team Directory
          </button>
        </div>
      </div>

      {/* ── 4 Manager KPI Cards (100% DB-driven) ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Team Members */}
        <div className="bg-white rounded-2xl border border-black/[0.06] dark:border-white/[0.08] dark:bg-white/[0.03] p-5 shadow-xs flex flex-col justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Team Headcount</span>
            <div className="flex items-baseline justify-between mt-2">
              <p className="text-3xl font-extrabold text-ink dark:text-white">{kpis.teamMembersCount}</p>
              <span className="text-xs font-bold text-[#C9A227]">{department.name}</span>
            </div>
          </div>
          <p className="text-[11px] text-slate-400 mt-2 font-medium">
            {kpis.activeMembersCount} active employee{kpis.activeMembersCount !== 1 ? "s" : ""} registered
          </p>
        </div>

        {/* Team Performance */}
        <div className="bg-white rounded-2xl border border-black/[0.06] dark:border-white/[0.08] dark:bg-white/[0.03] p-5 shadow-xs flex flex-col justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Team Satisfaction</span>
            <div className="flex items-baseline justify-between mt-2">
              <p className="text-3xl font-extrabold text-[#755b00] dark:text-[#E6C35C]">
                {kpis.avgSatisfactionOutOfFive ?? "—"} <span className="text-sm font-normal text-slate-400">/ 5.0</span>
              </p>
              {kpis.avgSatisfactionScore !== null && <span className="text-xs font-bold text-emerald-600">{kpis.avgSatisfactionScore}%</span>}
            </div>
          </div>
          <p className="text-[11px] text-slate-400 mt-2 font-medium">
            Department satisfaction average
          </p>
        </div>

        {/* Team Training Progress */}
        <div className="bg-white rounded-2xl border border-black/[0.06] dark:border-white/[0.08] dark:bg-white/[0.03] p-5 shadow-xs flex flex-col justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Training Progress</span>
            <div className="flex items-baseline justify-between mt-2">
              <p className="text-3xl font-extrabold text-ink dark:text-white">
                {kpis.avgTrainingCompletion === null ? "—" : `${kpis.avgTrainingCompletion}%`}
              </p>
              <span className="text-xs font-bold text-blue-600">LMS Academy</span>
            </div>
          </div>
          <p className="text-[11px] text-slate-400 mt-2 font-medium">
            Average across recorded enrollments · {kpis.activeCoursesInProgress} active enrollment{kpis.activeCoursesInProgress !== 1 ? "s" : ""}
          </p>
        </div>

        {/* Pending Approvals */}
        <div className="bg-white rounded-2xl border border-black/[0.06] dark:border-white/[0.08] dark:bg-white/[0.03] p-5 shadow-xs flex flex-col justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Pending Approvals</span>
            <div className="flex items-baseline justify-between mt-2">
              <p className="text-3xl font-extrabold text-amber-600">{kpis.pendingApprovalsCount}</p>
              <span className={`text-xs font-semibold px-2 py-0.5 rounded-md ${
                kpis.pendingApprovalsCount > 0 ? "bg-amber-50 text-amber-700 dark:bg-amber-950/30" : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30"
              }`}>
                {kpis.pendingApprovalsCount > 0 ? "Manager review due" : "All clear"}
              </span>
            </div>
          </div>
          <p className="text-[11px] text-slate-400 mt-2 font-medium">
            {kpis.pendingApprovalsCount > 0 ? "Manager assessments awaiting completion" : "No assigned manager assessments"}
          </p>
        </div>
      </div>

      {/* ── Row 2: Team Members Shift Readiness Table & Actionable Tasks ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Direct Reports Table */}
        <div className="lg:col-span-8 bg-white dark:bg-white/[0.03] rounded-2xl p-6 border border-black/[0.06] dark:border-white/[0.08] shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-black/[0.04] dark:border-white/[0.06] pb-3">
            <div>
              <h3 className="font-bold text-ink dark:text-white text-base">Department Team &amp; Progress</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                {teamMembers.length} member{teamMembers.length !== 1 ? "s" : ""} in {department.name} Department
              </p>
            </div>
            <button
              onClick={() => navigate("/app/employees")}
              className="text-xs text-[#C9A227] hover:underline font-semibold flex items-center gap-1"
            >
              All Directory <ChevronRight className="size-3.5" />
            </button>
          </div>

          <div className="divide-y divide-black/[0.04] dark:divide-white/[0.04]">
            {teamMembers.length === 0 && (
              <div className="py-12 text-center text-xs text-slate-400 italic">
                No employees registered in this department yet.
              </div>
            )}

            {teamMembers.map((member) => (
              <div
                key={member.id}
                className="py-3 flex items-center justify-between gap-4 hover:bg-slate-50/60 dark:hover:bg-white/[0.02] p-2 rounded-xl transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <MemberAvatar name={member.name} avatar={member.avatar} initials={member.initials} />
                  <div className="min-w-0">
                    <p className="font-bold text-ink dark:text-white text-xs truncate">{member.name}</p>
                    <p className="text-[11px] text-slate-400 truncate">{member.title || "Hospitality Professional"}</p>
                  </div>
                </div>

                {/* Employment status; no shift data exists in the current schema. */}
                <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                  member.status === "Active"
                    ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                    : "bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
                }`}>
                  {member.status}
                </span>

                {/* Learning Progress */}
                <div className="hidden sm:block w-28">
                  <div className="flex justify-between text-[10px] font-semibold text-slate-500 mb-1">
                    <span>Training</span>
                    <span className="font-bold text-ink dark:text-white">
                      {member.trainingCompletion === null ? "—" : `${member.trainingCompletion}%`}
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-white/10 overflow-hidden">
                    {member.trainingCompletion !== null && (
                      <div className="h-full bg-[#C9A227] rounded-full" style={{ width: `${member.trainingCompletion}%` }} />
                    )}
                  </div>
                </div>

                {/* Satisfaction */}
                <div className="hidden md:block text-right">
                  <div className="text-[10px] text-slate-400">Satisfaction</div>
                  <div className="text-xs font-bold text-ink dark:text-white">{member.satisfaction}%</div>
                </div>

                {/* Quick Recognize */}
                <button
                  onClick={() => navigate("/app/recognition")}
                  className="px-3 py-1.5 rounded-lg border border-amber-200 text-[#755b00] bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/30 dark:border-amber-800/60 dark:text-amber-300 text-xs font-semibold transition-colors shrink-0 flex items-center gap-1"
                >
                  <Award className="w-3.5 h-3.5" />
                  Recognize
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Pending Manager Tasks & Briefings */}
        <div className="lg:col-span-4 space-y-6">
          {/* Pending Tasks */}
          <div className="bg-white dark:bg-white/[0.03] rounded-2xl p-6 border border-black/[0.06] dark:border-white/[0.08] shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-black/[0.04] dark:border-white/[0.06] pb-3">
              <h3 className="font-bold text-ink dark:text-white text-base flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-600" />
                Actionable Tasks
              </h3>
              <span className="text-xs font-bold text-slate-400">{pendingTasks.length} pending</span>
            </div>

            <div className="space-y-2.5 text-xs">
              {pendingTasks.length === 0 && (
                <div className="p-4 rounded-xl border border-dashed border-black/10 dark:border-white/10 text-center text-slate-400 italic">
                  No pending approvals or reviews for {department.name}. All tasks are up to date!
                </div>
              )}

              {pendingTasks.map((task) => (
                <div
                  key={task.id}
                  className="p-3.5 rounded-xl border border-black/[0.05] bg-slate-50/50 dark:bg-white/[0.02] dark:border-white/5 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-ink dark:text-white truncate">{task.title}</p>
                    <p className="text-slate-400 text-[11px] truncate">Employee: {task.candidateName}</p>
                  </div>
                  <button
                    onClick={() => navigate(task.link)}
                    className="px-3 py-1.5 rounded-lg bg-stone-900 text-white dark:bg-white dark:text-stone-900 font-bold text-[10px] shrink-0 hover:opacity-90 transition-opacity"
                  >
                    Review
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Shift Briefings (Truthful state) */}
          <div className="bg-white dark:bg-white/[0.03] rounded-2xl p-6 border border-black/[0.06] dark:border-white/[0.08] shadow-xs space-y-4">
            <h3 className="font-bold text-ink dark:text-white text-base flex items-center gap-2">
              <Calendar className="w-4 h-4 text-blue-600" />
              Shift Briefings &amp; Huddles
            </h3>

            <div className="p-4 rounded-xl border border-dashed border-black/10 dark:border-white/10 text-center space-y-1.5">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">No scheduled briefings</p>
              <p className="text-[11px] text-slate-400">
                No scheduling or briefing records are available in the current database.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* ── Row 3: Recent Department Recognitions Stream ── */}
      <div className="bg-white dark:bg-white/[0.03] rounded-2xl p-6 border border-black/[0.06] dark:border-white/[0.08] shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-black/[0.04] dark:border-white/[0.06] pb-3">
          <h3 className="font-bold text-ink dark:text-white text-base flex items-center gap-2">
            <Award className="w-4 h-4 text-[#C9A227]" />
            Recent {department.name} Recognitions
          </h3>
          <button
            onClick={() => navigate("/app/recognition")}
            className="text-xs text-[#C9A227] hover:underline font-semibold flex items-center gap-1"
          >
            Recognition Wall →
          </button>
        </div>

        {recentRecognitions.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-400 italic">
            No recognitions shared in this department recently. Be the first to celebrate a colleague's excellence!
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {recentRecognitions.map((rec) => (
              <div
                key={rec.id}
                className="p-4 rounded-2xl border border-black/[0.05] bg-slate-50/50 dark:bg-white/[0.02] dark:border-white/5 space-y-2"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-ink dark:text-white">
                    {rec.from.name} → {rec.to.name}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-[#FAF5E6] dark:bg-amber-950/40 text-[#8B7319] dark:text-[#E6C35C] font-bold text-[10px]">
                    {rec.badge}
                  </span>
                </div>
                <p className="text-xs italic text-slate-600 dark:text-slate-300 line-clamp-2">
                  "{rec.message}"
                </p>
                <div className="text-[10px] text-slate-400 flex items-center justify-between pt-1">
                  <span>{new Date(rec.createdAt).toLocaleDateString()}</span>
                  <span className="flex items-center gap-1 text-rose-500 font-semibold">
                    <Heart className="size-3 fill-current" /> {rec.reactions}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
