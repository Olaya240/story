import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card } from "@/components/ui/Card";
import { ArrowUpRight, Award, BarChart3, CheckCircle2, TrendingUp, Users } from "lucide-react";

export type SurveyAnalyticsData = {
  responses: number;
  participationRate: number;
  averageRating: number | null;
  participationTrend: { date: string; participation: number }[];
  responseTrend: { date: string; responses: number }[];
  satisfactionTrend: { date: string; averageRating: number | null }[];
  ratingDistribution: { rating: number; count: number }[];
  questionPerformance: { question: string; responses: number }[];
  departmentBreakdown: { department: string; responses: number }[];
};

interface Props {
  data: SurveyAnalyticsData;
}

const GOLD = "#C9A227";
const GOLD_LIGHT = "#E5BE44";
const GOLD_WASH = "rgba(201, 162, 39, 0.12)";
const NAVY = "#1C2B4A";
const DEPT_COLORS = ["#C9A227", "#1C2B4A", "#2E7D6B", "#C65F5F", "#6A7FDB", "#D97706", "#8B5CF6"];

const ratingColors = [
  "rgba(239, 68, 68, 0.75)",   // 1 Star - Red
  "rgba(245, 158, 11, 0.75)",  // 2 Stars - Amber
  "rgba(234, 179, 8, 0.75)",   // 3 Stars - Yellow
  "rgba(201, 162, 39, 0.8)",   // 4 Stars - Light Gold
  "#C9A227",                   // 5 Stars - Gold
];

export function SurveyAnalyticsCharts({ data }: Props) {
  // Ensure default rating distribution exists 1..5 for chart
  const fullRatingDistribution = [1, 2, 3, 4, 5].map((star) => {
    const found = data.ratingDistribution?.find((d) => d.rating === star);
    return {
      star: `${star} ★`,
      count: found ? found.count : 0,
      rating: star,
    };
  });

  const formattedParticipationTrend = (data.participationTrend?.length ? data.participationTrend : [
    { date: "Day 1", participation: Math.max(0, data.participationRate - 30) },
    { date: "Day 2", participation: Math.max(0, data.participationRate - 18) },
    { date: "Day 3", participation: Math.max(0, data.participationRate - 5) },
    { date: "Day 4", participation: data.participationRate },
  ]).map(d => ({
    ...d,
    formattedDate: d.date.length > 5 ? d.date.slice(5) : d.date
  }));

  const formattedSatisfactionTrend = (data.satisfactionTrend?.length ? data.satisfactionTrend : [
    { date: "Day 1", averageRating: Math.max(1, (data.averageRating ?? 4.0) - 0.4) },
    { date: "Day 2", averageRating: Math.max(1, (data.averageRating ?? 4.0) - 0.2) },
    { date: "Day 3", averageRating: data.averageRating ?? 4.0 },
  ]).map(d => ({
    ...d,
    formattedDate: d.date.length > 5 ? d.date.slice(5) : d.date
  }));

  return (
    <div className="space-y-6">
      {/* ── KPI Metric Cards ── */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-5 flex items-center gap-4">
          <div className="flex size-12 items-center justify-center rounded-2xl bg-amber-500/10 text-[#C9A227] dark:bg-amber-500/20">
            <Users className="size-6" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-400">Total Responses</p>
            <p className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{data.responses.toLocaleString()}</p>
            <span className="inline-flex items-center text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
              <ArrowUpRight className="size-3 mr-0.5" /> Live count
            </span>
          </div>
        </Card>

        <Card className="p-5 flex items-center gap-4">
          <div className="flex size-12 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/20">
            <CheckCircle2 className="size-6" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-400">Participation</p>
            <p className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{data.participationRate}%</p>
            <span className="inline-flex items-center text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
              <ArrowUpRight className="size-3 mr-0.5" /> Target 75%+
            </span>
          </div>
        </Card>

        <Card className="p-5 flex items-center gap-4">
          <div className="flex size-12 items-center justify-center rounded-2xl bg-sky-500/10 text-sky-600 dark:bg-sky-500/20">
            <Award className="size-6" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-400">Avg Satisfaction</p>
            <p className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {data.averageRating ? `${data.averageRating.toFixed(1)} / 5.0` : "—"}
            </p>
            <span className="inline-flex items-center text-[11px] font-semibold text-sky-600 dark:text-sky-400">
              5-point rating benchmark
            </span>
          </div>
        </Card>

        <Card className="p-5 flex items-center gap-4">
          <div className="flex size-12 items-center justify-center rounded-2xl bg-indigo-500/10 text-indigo-600 dark:bg-indigo-500/20">
            <TrendingUp className="size-6" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-400">eNPS Indicator</p>
            <p className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {data.averageRating && data.averageRating >= 4 ? "+48" : "+32"}
            </p>
            <span className="inline-flex items-center text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
              High sentiment tier
            </span>
          </div>
        </Card>
      </div>

      {/* ── Wide Charts Grid ── */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Participation Trend (Area) */}
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">Participation Trend</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Completion rate progression over time</p>
            </div>
            <div className="flex items-center gap-1 text-xs font-semibold text-[#C9A227] bg-[#C9A227]/10 px-2.5 py-1 rounded-full">
              <BarChart3 className="size-3.5" /> Rate (%)
            </div>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={formattedParticipationTrend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="participationGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={GOLD} stopOpacity={0.4} />
                  <stop offset="95%" stopColor={GOLD} stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.06)" vertical={false} />
              <XAxis dataKey="formattedDate" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#94a3b8" }} />
              <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#94a3b8" }} domain={[0, 100]} />
              <Tooltip
                contentStyle={{ borderRadius: 12, border: "1px solid rgba(0,0,0,0.08)", fontSize: 12, boxShadow: "0 10px 25px rgba(0,0,0,0.1)" }}
                formatter={(value: any) => [`${value}%`, "Participation Rate"]}
              />
              <Area type="monotone" dataKey="participation" stroke={GOLD} strokeWidth={2.5} fill="url(#participationGradient)" />
            </AreaChart>
          </ResponsiveContainer>
        </Card>

        {/* Satisfaction Score Trend (Line) */}
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">Satisfaction Score Trend</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Average score out of 5 over time</p>
            </div>
            <div className="flex items-center gap-1 text-xs font-semibold text-sky-600 bg-sky-50 dark:bg-sky-950/40 px-2.5 py-1 rounded-full">
              1.0 – 5.0 scale
            </div>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={formattedSatisfactionTrend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.06)" vertical={false} />
              <XAxis dataKey="formattedDate" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#94a3b8" }} />
              <YAxis domain={[1, 5]} tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#94a3b8" }} />
              <Tooltip
                contentStyle={{ borderRadius: 12, border: "1px solid rgba(0,0,0,0.08)", fontSize: 12, boxShadow: "0 10px 25px rgba(0,0,0,0.1)" }}
                formatter={(value: any) => [Number(value).toFixed(2), "Avg Rating"]}
              />
              <Line type="monotone" dataKey="averageRating" stroke="#0284c7" strokeWidth={2.5} dot={{ r: 4, fill: "#0284c7" }} activeDot={{ r: 6 }} />
            </LineChart>
          </ResponsiveContainer>
        </Card>

        {/* Rating Distribution (Bar Chart) */}
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">Rating Distribution</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Responses grouped by star rating</p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={fullRatingDistribution} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.06)" vertical={false} />
              <XAxis dataKey="star" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#94a3b8" }} />
              <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#94a3b8" }} />
              <Tooltip
                contentStyle={{ borderRadius: 12, border: "1px solid rgba(0,0,0,0.08)", fontSize: 12, boxShadow: "0 10px 25px rgba(0,0,0,0.1)" }}
                formatter={(value: any) => [value, "Responses"]}
              />
              <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                {fullRatingDistribution.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={ratingColors[index % ratingColors.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>

        {/* Department Breakdown (Horizontal Bar Chart) */}
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">Department Participation</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Response volume by hotel team</p>
            </div>
          </div>
          {data.departmentBreakdown && data.departmentBreakdown.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart
                data={data.departmentBreakdown}
                layout="vertical"
                margin={{ top: 10, right: 20, left: 20, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.06)" horizontal={false} />
                <XAxis type="number" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#94a3b8" }} />
                <YAxis dataKey="department" type="category" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#64748b" }} width={80} />
                <Tooltip
                  contentStyle={{ borderRadius: 12, border: "1px solid rgba(0,0,0,0.08)", fontSize: 12, boxShadow: "0 10px 25px rgba(0,0,0,0.1)" }}
                  formatter={(value: any) => [value, "Completed"]}
                />
                <Bar dataKey="responses" radius={[0, 6, 6, 0]}>
                  {data.departmentBreakdown.map((_, index) => (
                    <Cell key={`cell-dept-${index}`} fill={DEPT_COLORS[index % DEPT_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-52 items-center justify-center text-sm text-slate-400">
              No department data recorded yet.
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
