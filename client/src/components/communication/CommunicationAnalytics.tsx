import { useQuery } from "@tanstack/react-query";
import {
  Award,
  BarChart3,
  CheckCircle2,
  Heart,
  MessageSquare,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { fetcher } from "@/services/api";
import { Card } from "@/components/ui/Card";

export interface CommunicationAnalyticsData {
  summary: {
    totalPosts: number;
    totalAnnouncements: number;
    totalReactions: number;
    totalComments: number;
    totalRecognitions: number;
    engagementRate: number;
  };
  departmentActivity: { department: string; posts: number }[];
  reactionBreakdown: { type: string; count: number }[];
  topEmployees: {
    id: string;
    name: string;
    avatar?: string | null;
    title: string;
    department: string;
    activityScore: number;
  }[];
  recentAnnouncements: {
    id: string;
    title: string;
    priority: string;
    createdAt: string;
  }[];
}

const GOLD = "#C9A227";
const NAVY = "#1C2B4A";
const DEPT_COLORS = ["#C9A227", "#1C2B4A", "#2E7D6B", "#C65F5F", "#6A7FDB", "#D97706"];

const REACTION_COLORS: Record<string, string> = {
  LIKE: "#2563eb",
  CELEBRATE: "#d97706",
  LOVE: "#e11d48",
  SUPPORT: "#059669",
  INSIGHTFUL: "#7c3aed",
};

export function CommunicationAnalytics() {
  const { data, isLoading } = useQuery({
    queryKey: ["communication-analytics"],
    queryFn: () => fetcher<CommunicationAnalyticsData>("/communication/analytics"),
  });

  if (isLoading) {
    return <div className="p-8 text-center text-sm text-slate-400">Loading communication analytics…</div>;
  }

  if (!data) {
    return <div className="p-8 text-center text-sm text-slate-400">No communication data found.</div>;
  }

  const { summary, departmentActivity, reactionBreakdown, topEmployees } = data;

  const reactionPieData = reactionBreakdown.map((r) => ({
    name: r.type,
    value: r.count,
    color: REACTION_COLORS[r.type] || GOLD,
  }));

  return (
    <div className="space-y-6">
      {/* KPI Cards Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-5 flex items-center gap-4">
          <div className="flex size-12 items-center justify-center rounded-2xl bg-amber-500/10 text-[#C9A227]">
            <MessageSquare className="size-6" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Published Posts</p>
            <p className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{summary.totalPosts}</p>
            <span className="text-[11px] font-semibold text-emerald-600">Company &amp; Dept feed</span>
          </div>
        </Card>

        <Card className="p-5 flex items-center gap-4">
          <div className="flex size-12 items-center justify-center rounded-2xl bg-rose-500/10 text-rose-600">
            <Heart className="size-6" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Total Reactions</p>
            <p className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{summary.totalReactions}</p>
            <span className="text-[11px] font-semibold text-[#C9A227]">5 reaction categories</span>
          </div>
        </Card>

        <Card className="p-5 flex items-center gap-4">
          <div className="flex size-12 items-center justify-center rounded-2xl bg-sky-500/10 text-sky-600">
            <TrendingUp className="size-6" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Engagement Rate</p>
            <p className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{summary.engagementRate}</p>
            <span className="text-[11px] font-semibold text-sky-600">Interactions / Post</span>
          </div>
        </Card>

        <Card className="p-5 flex items-center gap-4">
          <div className="flex size-12 items-center justify-center rounded-2xl bg-purple-500/10 text-purple-600">
            <Award className="size-6" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Recognitions Given</p>
            <p className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{summary.totalRecognitions}</p>
            <span className="text-[11px] font-semibold text-purple-600">Kudos celebrations</span>
          </div>
        </Card>
      </div>

      {/* Charts Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Most Active Departments */}
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">Department Activity</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Posts contributed by hotel team</p>
            </div>
            <span className="text-xs font-semibold text-[#C9A227] bg-amber-500/10 px-2.5 py-1 rounded-full">
              Live Feed Data
            </span>
          </div>
          {departmentActivity.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={departmentActivity} layout="vertical" margin={{ top: 10, right: 20, left: 20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.06)" horizontal={false} />
                <XAxis type="number" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#94a3b8" }} />
                <YAxis dataKey="department" type="category" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#64748b" }} width={90} />
                <Tooltip
                  contentStyle={{ borderRadius: 12, border: "1px solid rgba(0,0,0,0.08)", fontSize: 12 }}
                  formatter={(v: any) => [v, "Posts"]}
                />
                <Bar dataKey="posts" radius={[0, 6, 6, 0]}>
                  {departmentActivity.map((_, idx) => (
                    <Cell key={`cell-${idx}`} fill={DEPT_COLORS[idx % DEPT_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-48 items-center justify-center text-xs text-slate-400">No activity yet.</div>
          )}
        </Card>

        {/* Reaction Sentiment Mix */}
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">Reaction Sentiment Mix</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Breakdown of peer interactions</p>
            </div>
          </div>
          {reactionPieData.length > 0 ? (
            <div className="flex flex-col sm:flex-row items-center gap-4">
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie
                    data={reactionPieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={75}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {reactionPieData.map((entry, index) => (
                      <Cell key={`cell-pie-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid rgba(0,0,0,0.08)", fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 dark:text-slate-400 min-w-[140px]">
                {reactionPieData.map((item) => (
                  <div key={item.name} className="flex items-center gap-1.5">
                    <span className="size-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                    <span className="capitalize">{item.name.toLowerCase()} ({item.value})</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex h-48 items-center justify-center text-xs text-slate-400">No reactions yet.</div>
          )}
        </Card>
      </div>

      {/* Top Active Employees Leaderboard */}
      <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">Most Active Contributors</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">Team members driving culture and engagement</p>
          </div>
          <Sparkles className="size-4 text-[#C9A227]" />
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {topEmployees.map((emp, idx) => (
            <div
              key={emp.id}
              className="flex items-center gap-3 rounded-2xl border border-black/[0.06] dark:border-white/[0.08] bg-slate-50/70 dark:bg-white/[0.02] p-3"
            >
              <span className="flex size-6 items-center justify-center rounded-full bg-amber-500/10 text-xs font-bold text-[#8B7319]">
                #{idx + 1}
              </span>
              <img
                src={emp.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(emp.name)}&background=C9A227&color=fff`}
                alt={emp.name}
                className="size-10 rounded-full object-cover ring-1 ring-slate-200 shrink-0"
              />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{emp.name}</p>
                <p className="text-[11px] text-slate-400 truncate">{emp.department}</p>
              </div>
              <span className="text-xs font-extrabold text-[#C9A227] bg-[#FAF5E6] dark:bg-amber-950/40 px-2 py-0.5 rounded-full">
                {emp.activityScore} pts
              </span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
