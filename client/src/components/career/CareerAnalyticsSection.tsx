import { useQuery } from "@tanstack/react-query";
import { fetcher } from "@/services/api";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  Legend
} from "recharts";
import {
  Briefcase,
  Users,
  CheckCircle2,
  XCircle,
  TrendingUp,
  Percent,
  Layers,
  MapPin,
  Clock,
  Sparkles
} from "lucide-react";

const GOLD_PALETTE = ["#C9A227", "#8B7319", "#3b82f6", "#10b981", "#f59e0b", "#6366f1"];
const STATUS_COLORS: Record<string, string> = {
  SUBMITTED: "#3b82f6",
  UNDER_REVIEW: "#f59e0b",
  INTERVIEW: "#8b5cf6",
  APPROVED: "#10b981",
  REJECTED: "#ef4444"
};

interface AnalyticsData {
  metrics: {
    openPositions: number;
    totalJobs: number;
    totalApplications: number;
    approvedTransfers: number;
    rejectedApplications: number;
    underReview: number;
    averageMatchScore: number;
  };
  charts: {
    applicationsByDepartment: { department: string; count: number }[];
    applicationsByCity: { city: string; count: number }[];
    applicationStatusDistribution: { status: string; label: string; count: number }[];
    matchScoreDistribution: { range: string; count: number }[];
    internalMobilityTrend: { month: string; applications: number }[];
    topRequestedPositions: { title: string; property: string; count: number }[];
  };
}

export function CareerAnalyticsSection() {
  const { data, isLoading } = useQuery({
    queryKey: ["career-analytics"],
    queryFn: () => fetcher<AnalyticsData>("/career/analytics")
  });

  if (isLoading) {
    return (
      <div className="p-8 text-center text-sm text-slate-400">
        Loading mobility intelligence &amp; analytics…
      </div>
    );
  }

  const metrics = data?.metrics || {
    openPositions: 0,
    totalJobs: 0,
    totalApplications: 0,
    approvedTransfers: 0,
    rejectedApplications: 0,
    underReview: 0,
    averageMatchScore: 0
  };

  const charts = data?.charts || {
    applicationsByDepartment: [],
    applicationsByCity: [],
    applicationStatusDistribution: [],
    matchScoreDistribution: [],
    internalMobilityTrend: [],
    topRequestedPositions: []
  };

  return (
    <div className="space-y-8">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-xs flex items-center gap-3">
          <div className="flex size-11 items-center justify-center rounded-xl bg-amber-50 text-[#C9A227]">
            <Briefcase className="size-5" />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Open Positions</p>
            <p className="text-xl font-extrabold text-gray-900">{metrics.openPositions}</p>
          </div>
        </div>

        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-xs flex items-center gap-3">
          <div className="flex size-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <Users className="size-5" />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Applications</p>
            <p className="text-xl font-extrabold text-gray-900">{metrics.totalApplications}</p>
          </div>
        </div>

        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-xs flex items-center gap-3">
          <div className="flex size-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="size-5" />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Approved</p>
            <p className="text-xl font-extrabold text-gray-900">{metrics.approvedTransfers}</p>
          </div>
        </div>

        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-xs flex items-center gap-3">
          <div className="flex size-11 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
            <XCircle className="size-5" />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Rejected</p>
            <p className="text-xl font-extrabold text-gray-900">{metrics.rejectedApplications}</p>
          </div>
        </div>

        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-xs flex items-center gap-3 col-span-2 sm:col-span-1">
          <div className="flex size-11 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
            <Percent className="size-5" />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Avg Skill Match</p>
            <p className="text-xl font-extrabold text-gray-900">{metrics.averageMatchScore}%</p>
          </div>
        </div>
      </div>

      {/* 6 Recharts Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: Applications by Department */}
        <div className="rounded-3xl border border-gray-100 bg-white p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Layers className="size-4 text-[#C9A227]" />
              <h4 className="font-bold text-gray-900 text-sm">Applications by Department</h4>
            </div>
            <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Live DB Data</span>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.applicationsByDepartment} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="department" tick={{ fontSize: 11, fill: "#64748b" }} interval={0} angle={-15} textAnchor="end" />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#64748b" }} />
                <Tooltip
                  contentStyle={{ backgroundColor: "#1e293b", color: "#fff", borderRadius: 12, border: "none", fontSize: 12 }}
                />
                <Bar dataKey="count" fill="#C9A227" radius={[6, 6, 0, 0]} name="Applications" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Applications by City */}
        <div className="rounded-3xl border border-gray-100 bg-white p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MapPin className="size-4 text-blue-600" />
              <h4 className="font-bold text-gray-900 text-sm">Applications by City Destination</h4>
            </div>
            <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Destinations</span>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.applicationsByCity} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="city" tick={{ fontSize: 11, fill: "#64748b" }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#64748b" }} />
                <Tooltip
                  contentStyle={{ backgroundColor: "#1e293b", color: "#fff", borderRadius: 12, border: "none", fontSize: 12 }}
                />
                <Bar dataKey="count" fill="#3b82f6" radius={[6, 6, 0, 0]} name="Applicants" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 3: Application Status Distribution */}
        <div className="rounded-3xl border border-gray-100 bg-white p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="size-4 text-purple-600" />
              <h4 className="font-bold text-gray-900 text-sm">Application Status Pipeline</h4>
            </div>
            <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Workflow</span>
          </div>
          <div className="h-60 w-full flex items-center justify-center">
            {charts.applicationStatusDistribution.every((s) => s.count === 0) ? (
              <p className="text-xs text-gray-400">No applications in pipeline yet</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={charts.applicationStatusDistribution.filter((s) => s.count > 0)}
                    dataKey="count"
                    nameKey="label"
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    innerRadius={45}
                    paddingAngle={4}
                  >
                    {charts.applicationStatusDistribution.map((entry) => (
                      <Cell key={entry.status} fill={STATUS_COLORS[entry.status] || "#94a3b8"} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ backgroundColor: "#1e293b", color: "#fff", borderRadius: 12, border: "none", fontSize: 12 }}
                  />
                  <Legend wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Chart 4: Match Score Distribution */}
        <div className="rounded-3xl border border-gray-100 bg-white p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="size-4 text-emerald-600" />
              <h4 className="font-bold text-gray-900 text-sm">Match Score Distribution</h4>
            </div>
            <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Skill Alignment</span>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.matchScoreDistribution} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="range" tick={{ fontSize: 11, fill: "#64748b" }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#64748b" }} />
                <Tooltip
                  contentStyle={{ backgroundColor: "#1e293b", color: "#fff", borderRadius: 12, border: "none", fontSize: 12 }}
                />
                <Bar dataKey="count" fill="#10b981" radius={[6, 6, 0, 0]} name="Positions" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 5: Internal Mobility Trend */}
        <div className="rounded-3xl border border-gray-100 bg-white p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TrendingUp className="size-4 text-[#8B7319]" />
              <h4 className="font-bold text-gray-900 text-sm">Internal Mobility Application Trend</h4>
            </div>
            <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">6 Months</span>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={charts.internalMobilityTrend} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
                <defs>
                  <linearGradient id="mobilityGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#C9A227" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#C9A227" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#64748b" }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#64748b" }} />
                <Tooltip
                  contentStyle={{ backgroundColor: "#1e293b", color: "#fff", borderRadius: 12, border: "none", fontSize: 12 }}
                />
                <Area type="monotone" dataKey="applications" stroke="#C9A227" strokeWidth={2.5} fillOpacity={1} fill="url(#mobilityGrad)" name="Applications" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 6: Top Requested Positions */}
        <div className="rounded-3xl border border-gray-100 bg-white p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Briefcase className="size-4 text-indigo-600" />
              <h4 className="font-bold text-gray-900 text-sm">Top Requested Internal Openings</h4>
            </div>
            <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Demand</span>
          </div>
          <div className="space-y-3 pt-2">
            {charts.topRequestedPositions.length === 0 ? (
              <p className="text-xs text-gray-400 py-8 text-center">No transfer applications submitted yet</p>
            ) : (
              charts.topRequestedPositions.map((pos, idx) => (
                <div key={idx} className="flex items-center justify-between p-3 rounded-2xl bg-gray-50/80 border border-gray-100">
                  <div className="flex items-center gap-3">
                    <span className="flex size-7 items-center justify-center rounded-lg bg-[#C9A227]/10 text-[#8B7319] font-bold text-xs">
                      #{idx + 1}
                    </span>
                    <div>
                      <p className="text-xs font-bold text-gray-900">{pos.title}</p>
                      <p className="text-[11px] text-gray-500">{pos.property}</p>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 font-bold text-xs">
                    {pos.count} {pos.count === 1 ? "applicant" : "applicants"}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
