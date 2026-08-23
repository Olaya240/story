import { useState } from "react";
import {
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import {
  Award,
  BarChart3,
  BookOpen,
  ChevronRight,
  CircleCheck,
  ClipboardList,
  Flame,
  MapPin,
  Plus,
  RefreshCw,
  Star,
  Target,
  TrendingUp,
  Users,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  LineChart,
  Line,
  CartesianGrid,
} from "recharts";
import { fetcher, api } from "@/services/api";
import { useAuth } from "@/contexts/AuthContext";
import { PageShell } from "@/components/ui/PageShell";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { toast } from "sonner";
import GoalManagerTab from "@/components/performance/GoalManagerTab";
import ReviewsTab from "@/components/performance/ReviewsTab";
import CareerRoadmapTab from "@/components/performance/CareerRoadmapTab";
import CompetencyTab from "@/components/performance/CompetencyTab";
import PromotionsTab from "@/components/performance/PromotionsTab";

type Tab = "overview" | "goals" | "reviews" | "roadmap" | "competencies" | "promotions" | "analytics";

const GOAL_PIE_COLORS = ["#e2e8f0", "#C9A227", "#22c55e", "#f59e0b"];
const REVIEW_COLORS = ["#C9A227", "#64748b"];
const PROMO_COLORS: Record<string, string> = {
  NOMINATED: "#C9A227",
  UNDER_REVIEW: "#3b82f6",
  APPROVED: "#22c55e",
  REJECTED: "#ef4444",
};

export default function PerformancePage() {
  const { user } = useAuth();
  const isManager = ["ADMINISTRATOR", "HR_MANAGER", "DEPARTMENT_MANAGER"].includes(user?.role ?? "");
  const [activeTab, setActiveTab] = useState<Tab>("overview");

  const { data: profileData, isLoading: profileLoading } = useQuery({
    queryKey: ["performance-profile"],
    queryFn: () => fetcher<{ data: any }>("/performance/career-profile"),
  });

  const { data: analyticsData, isLoading: analyticsLoading } = useQuery({
    queryKey: ["performance-analytics"],
    queryFn: () => fetcher<any>("/performance/analytics"),
    enabled: isManager && activeTab === "analytics",
  });

  const profile = profileData?.data;
  const analytics = analyticsData;

  const tabs: { id: Tab; label: string; icon: React.ReactNode; managerOnly?: boolean }[] = [
    { id: "overview" as Tab, label: "Overview", icon: <BarChart3 className="size-3.5" /> },
    { id: "goals" as Tab, label: "Goals", icon: <Target className="size-3.5" /> },
    { id: "reviews" as Tab, label: "Reviews", icon: <ClipboardList className="size-3.5" /> },
    { id: "roadmap" as Tab, label: "Career Roadmap", icon: <MapPin className="size-3.5" /> },
    { id: "competencies" as Tab, label: "Competencies", icon: <BookOpen className="size-3.5" /> },
    { id: "promotions" as Tab, label: "Promotions", icon: <Award className="size-3.5" /> },
    { id: "analytics" as Tab, label: "Analytics", icon: <TrendingUp className="size-3.5" />, managerOnly: true },
  ].filter((t) => !t.managerOnly || isManager);

  return (
    <PageShell
      eyebrow="Career & Performance"
      title="Performance & Growth Hub"
      description="Track goals, review cycles, career progress, and your path to promotion."
      actions={
        <div className="flex flex-wrap gap-2">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition cursor-pointer ${
                activeTab === t.id
                  ? "bg-[#201c10] text-white shadow-xs"
                  : "bg-white/80 text-slate-600 hover:bg-white dark:bg-white/[0.06] dark:text-slate-300"
              }`}
            >
              <span className={activeTab === t.id ? "text-[#C9A227]" : "text-slate-400"}>{t.icon}</span>
              {t.label}
            </button>
          ))}
        </div>
      }
    >
      {/* ── OVERVIEW ── */}
      {activeTab === "overview" && (
        <div className="space-y-8">
          {/* KPI Strip */}
          {profileLoading ? (
            <div className="text-sm text-slate-400 p-8 text-center">Loading profile…</div>
          ) : profile ? (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <KpiCard
                  label="Performance Score"
                  value={`${profile.avgPerformanceScore || profile.performanceScore || 0}/10`}
                  icon={<Star className="size-4 text-[#C9A227]" />}
                  sub="Latest review cycle"
                />
                <KpiCard
                  label="Active Goals"
                  value={String(profile.activeGoals?.length ?? 0)}
                  icon={<Target className="size-4 text-sky-500" />}
                  sub="In progress"
                />
                <KpiCard
                  label="Certifications"
                  value={String(profile.certCount ?? 0)}
                  icon={<Award className="size-4 text-violet-500" />}
                  sub="Earned total"
                />
                <KpiCard
                  label="Promotion Ready"
                  value={profile.promotionReadiness ? "Yes" : "Not Yet"}
                  icon={<Flame className={`size-4 ${profile.promotionReadiness ? "text-emerald-500" : "text-slate-400"}`} />}
                  sub={profile.promotionReadiness ? "Eligible for nomination" : "Keep building skills"}
                />
              </div>

              {/* Career Snapshot */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-8 space-y-4">
                  {/* Active Goals Preview */}
                  <Card className="p-5">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <Target className="size-4 text-[#C9A227]" /> Active Goals
                      </h3>
                      <button
                        type="button"
                        onClick={() => setActiveTab("goals")}
                        className="text-xs text-[#C9A227] hover:underline font-semibold flex items-center gap-0.5"
                      >
                        Manage <ChevronRight className="size-3" />
                      </button>
                    </div>
                    {(profile.activeGoals ?? []).length === 0 ? (
                      <p className="text-xs text-slate-400 text-center py-4">No active goals. Create one to get started.</p>
                    ) : (
                      <div className="space-y-3">
                        {profile.activeGoals.slice(0, 4).map((g: any) => (
                          <GoalRow key={g.id} goal={g} />
                        ))}
                      </div>
                    )}
                  </Card>

                  {/* Latest Review */}
                  {profile.latestReview && (
                    <Card className="p-5">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3 flex items-center gap-2">
                        <ClipboardList className="size-4 text-[#C9A227]" /> Latest Review — {profile.latestReview.cycleName}
                      </h3>
                      <div className="grid grid-cols-3 gap-4">
                        <div className="text-center">
                          <div className="text-2xl font-bold text-slate-900 dark:text-white">
                            {profile.latestReview.finalScore ?? "—"}
                          </div>
                          <div className="text-xs text-slate-400 mt-0.5">Final Score</div>
                        </div>
                        <div className="text-center">
                          <div className={`text-sm font-semibold mt-1 ${
                            profile.latestReview.status === "COMPLETED" ? "text-emerald-600" :
                            profile.latestReview.status === "PENDING_MANAGER" ? "text-amber-600" :
                            "text-slate-400"
                          }`}>
                            {profile.latestReview.status.replace("_", " ")}
                          </div>
                          <div className="text-xs text-slate-400 mt-0.5">Status</div>
                        </div>
                        <div className="text-center">
                          <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 mt-1">
                            {profile.latestReview.reviewedAt
                              ? new Date(profile.latestReview.reviewedAt).toLocaleDateString()
                              : "Pending"}
                          </div>
                          <div className="text-xs text-slate-400 mt-0.5">Completed</div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab("reviews")}
                        className="mt-4 text-xs text-[#C9A227] hover:underline font-semibold flex items-center gap-0.5"
                      >
                        View all reviews <ChevronRight className="size-3" />
                      </button>
                    </Card>
                  )}
                </div>

                {/* Sidebar */}
                <aside className="lg:col-span-4 space-y-4">
                  {/* Career Path */}
                  <Card className="p-5">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">Career Target</h3>
                    {profile.currentCareer ? (
                      <div className="space-y-2">
                        <div className="text-xs text-slate-500">Current</div>
                        <div className="font-semibold text-slate-900 dark:text-white text-sm">{profile.currentCareer.currentTitle}</div>
                        <div className="flex items-center gap-1 text-[#C9A227]"><ChevronRight className="size-3.5" /></div>
                        <div className="text-xs text-slate-500">Target</div>
                        <div className="font-semibold text-slate-900 dark:text-white text-sm">{profile.currentCareer.targetTitle}</div>
                        {profile.currentCareer.promotionReady && (
                          <div className="mt-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 w-fit">
                            ✓ Promotion Ready
                          </div>
                        )}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-400">No career path configured yet.</p>
                    )}
                    <button
                      type="button"
                      onClick={() => setActiveTab("roadmap")}
                      className="mt-3 text-xs text-[#C9A227] hover:underline font-semibold flex items-center gap-0.5"
                    >
                      View roadmap <ChevronRight className="size-3" />
                    </button>
                  </Card>

                  {/* Missing Skills */}
                  <Card className="p-5">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">Skills Gap</h3>
                    {(profile.missingSkills ?? []).length === 0 ? (
                      <div className="text-xs text-emerald-600 font-semibold">✓ All required skills covered!</div>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {profile.missingSkills.slice(0, 8).map((skill: string) => (
                          <span
                            key={skill}
                            className="rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-medium text-rose-700 dark:bg-rose-950/40 dark:text-rose-300"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    )}
                  </Card>
                </aside>
              </div>
            </>
          ) : (
            <Card className="p-12 text-center">
              <Users className="size-10 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-500 text-sm">Career profile not available. Contact HR to set up your profile.</p>
            </Card>
          )}
        </div>
      )}

      {activeTab === "goals" && <GoalManagerTab />}
      {activeTab === "reviews" && <ReviewsTab />}
      {activeTab === "roadmap" && <CareerRoadmapTab />}
      {activeTab === "competencies" && <CompetencyTab />}
      {activeTab === "promotions" && <PromotionsTab />}

      {/* ── ANALYTICS ── */}
      {activeTab === "analytics" && isManager && (
        <div className="space-y-8">
          {analyticsLoading ? (
            <div className="p-12 text-center text-sm text-slate-400">Loading analytics…</div>
          ) : analytics ? (
            <>
              {/* Summary KPIs */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <KpiCard label="Goal Completion Rate" value={`${analytics.summary.goalCompletionRate}%`} icon={<CircleCheck className="size-4 text-emerald-500" />} sub={`${analytics.summary.completedGoals} of ${analytics.summary.totalGoals} goals`} />
                <KpiCard label="Avg Performance Score" value={`${analytics.summary.avgPerformanceScore}/10`} icon={<Star className="size-4 text-[#C9A227]" />} sub={`${analytics.summary.completedReviews} reviews completed`} />
                <KpiCard label="Promotion Rate" value={`${analytics.summary.promotionRate}%`} icon={<TrendingUp className="size-4 text-violet-500" />} sub={`${analytics.summary.approvedPromotions} of ${analytics.summary.totalPromotions} nominations`} />
                <KpiCard label="Active Reviews" value={String(analytics.summary.totalReviews - analytics.summary.completedReviews)} icon={<ClipboardList className="size-4 text-sky-500" />} sub="Pending completion" />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Reviews by Cycle */}
                <Card className="p-5">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4">Avg Score by Review Cycle</h3>
                  <ResponsiveContainer width="100%" height={220}>
                    <BarChart data={analytics.reviewsByCycle} barSize={28}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                      <XAxis dataKey="cycle" tick={{ fontSize: 10 }} />
                      <YAxis domain={[0, 10]} tick={{ fontSize: 10 }} />
                      <Tooltip />
                      <Bar dataKey="avgScore" fill="#C9A227" radius={[4, 4, 0, 0]} name="Avg Score" />
                    </BarChart>
                  </ResponsiveContainer>
                </Card>

                {/* Goal Status Pie */}
                <Card className="p-5">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4">Goal Status Distribution</h3>
                  <ResponsiveContainer width="100%" height={220}>
                    <PieChart>
                      <Pie
                        data={analytics.goalsByStatus}
                        dataKey="count"
                        nameKey="status"
                        cx="50%"
                        cy="50%"
                        outerRadius={80}
                        label={({ status, count }) => `${status}: ${count}`}
                        labelLine={false}
                      >
                        {analytics.goalsByStatus.map((_: any, idx: number) => (
                          <Cell key={idx} fill={GOAL_PIE_COLORS[idx % GOAL_PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend formatter={(v) => <span className="text-xs">{v}</span>} />
                    </PieChart>
                  </ResponsiveContainer>
                </Card>

                {/* Promotion Pipeline */}
                <Card className="p-5">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4">Promotion Pipeline</h3>
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={analytics.promotionsByStatus} barSize={36} layout="vertical">
                      <XAxis type="number" tick={{ fontSize: 10 }} />
                      <YAxis dataKey="status" type="category" tick={{ fontSize: 10 }} width={100} />
                      <Tooltip />
                      <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                        {analytics.promotionsByStatus.map((p: any, i: number) => (
                          <Cell key={i} fill={PROMO_COLORS[p.status] || "#C9A227"} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </Card>

                {/* Top Performers */}
                <Card className="p-5">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4">Top Performers</h3>
                  <div className="space-y-3">
                    {analytics.topPerformers.map((p: any, i: number) => (
                      <div key={p.employeeId} className="flex items-center gap-3">
                        <span className="text-xs font-bold text-slate-400 w-5 text-right">{i + 1}</span>
                        <div className="size-8 rounded-full bg-[#FAF5E6] flex items-center justify-center text-sm font-bold text-[#8B7319] shrink-0">
                          {p.name[0]}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">{p.name}</div>
                          <div className="text-[11px] text-slate-400 truncate">{p.department}</div>
                        </div>
                        <div className="text-sm font-bold text-[#C9A227]">{p.finalScore}/10</div>
                      </div>
                    ))}
                  </div>
                </Card>
              </div>
            </>
          ) : null}
        </div>
      )}
    </PageShell>
  );
}

// ── Small Sub-components ──────────────────────────────────────────────────────

function KpiCard({ label, value, icon, sub }: { label: string; value: string; icon: React.ReactNode; sub: string }) {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">{label}</span>
        {icon}
      </div>
      <div className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{value}</div>
      <div className="text-[11px] text-slate-400 mt-1">{sub}</div>
    </Card>
  );
}

function GoalRow({ goal }: { goal: any }) {
  const overdue = goal.progress < 100 && new Date(goal.dueDate) < new Date();
  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs font-medium text-slate-900 dark:text-white truncate max-w-[70%]">{goal.title}</span>
        <span className={`text-[11px] font-semibold ${overdue ? "text-rose-500" : "text-slate-400"}`}>
          {overdue ? "Overdue" : `${goal.progress}%`}
        </span>
      </div>
      <div className="h-1.5 rounded-full bg-slate-100 dark:bg-white/10 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all ${overdue ? "bg-rose-400" : "bg-[#C9A227]"}`}
          style={{ width: `${goal.progress}%` }}
        />
      </div>
    </div>
  );
}
