import {
  analyticsSeries,
  departmentPerformance,
} from "@story/shared";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  PieChart,
  Pie,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

/* ── Employee Growth (bar, monthly) ──────────────────────────── */
const growthData = [
  { month: "May",  count: 1180 },
  { month: "Jun",  count: 1220 },
  { month: "Jul",  count: 1228 },
  { month: "Aug",  count: 1340 },
  { month: "Sep",  count: 1400 },
  { month: "Oct",  count: 1482 },
];

const growthColors = ["#E8E4DC","#DED9CE","#D4CCBF","#C9BEA7","#BEB08C","#C9A227"];

export function EmployeeGrowthChart({ period = "Last 6 Months" }: { period?: string }) {
  return (
    <div className="bg-white rounded-xl border border-gray-100 p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-base font-semibold text-gray-900">Employee Growth</h3>
        <button className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 transition-colors">
          {period}
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>
      </div>
      <ResponsiveContainer width="100%" height={200}>
        <BarChart data={growthData} barCategoryGap="28%">
          <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" vertical={false} />
          <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#9CA3AF" }} />
          <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#9CA3AF" }} width={40} />
          <Tooltip
            contentStyle={{ borderRadius: 8, border: "1px solid #E5E7EB", fontSize: 12, boxShadow: "0 4px 12px rgba(0,0,0,0.08)" }}
            cursor={{ fill: "rgba(0,0,0,0.03)" }}
          />
          <Bar dataKey="count" radius={[4, 4, 0, 0]}>
            {growthData.map((_, i) => (
              <Cell key={i} fill={growthColors[i] ?? "#C9A227"} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ── Satisfaction Trend (line, weekly) ───────────────────────── */
const trendData = [
  { week: "Week 1", actual: 76, target: 80 },
  { week: "Week 2", actual: 78, target: 80 },
  { week: "Week 3", actual: 77, target: 80 },
  { week: "Week 4", actual: 80, target: 80 },
];

export function SatisfactionTrendChart() {
  return (
    <div className="bg-white rounded-xl border border-gray-100 p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-base font-semibold text-gray-900">Satisfaction Trend</h3>
        <div className="flex items-center gap-3 text-xs text-gray-500">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#C9A227]" />
            Actual
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#E5E7EB]" />
            Target
          </span>
        </div>
      </div>
      <ResponsiveContainer width="100%" height={200}>
        <LineChart data={trendData}>
          <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" vertical={false} />
          <XAxis dataKey="week" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#9CA3AF" }} />
          <YAxis domain={[60, 100]} tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#9CA3AF" }} width={30} />
          <Tooltip
            contentStyle={{ borderRadius: 8, border: "1px solid #E5E7EB", fontSize: 12, boxShadow: "0 4px 12px rgba(0,0,0,0.08)" }}
          />
          <Line type="monotone" dataKey="target" stroke="#D1D5DB" strokeWidth={2} strokeDasharray="5 4" dot={false} />
          <Line type="monotone" dataKey="actual" stroke="#C9A227" strokeWidth={2.5} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ── Active Trainings Donut ──────────────────────────────────── */
export function ActiveTrainingsDonut({ percent = 84, sessions = 126 }: { percent?: number; sessions?: number }) {
  const data = [
    { value: percent },
    { value: 100 - percent },
  ];
  return (
    <div className="relative flex items-center justify-center w-24 h-24">
      <PieChart width={96} height={96}>
        <Pie
          data={data}
          cx={44}
          cy={44}
          innerRadius={32}
          outerRadius={44}
          startAngle={90}
          endAngle={-270}
          dataKey="value"
          strokeWidth={0}
        >
          <Cell fill="#C9A227" />
          <Cell fill="#F3F4F6" />
        </Pie>
      </PieChart>
      <div className="absolute inset-0 flex items-center justify-center">
        <GraduationCapIcon />
      </div>
    </div>
  );
}

function GraduationCapIcon() {
  return (
    <svg className="w-6 h-6 text-[#C9A227]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M12 14l9-5-9-5-9 5 9 5z" />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
    </svg>
  );
}

/* ── Satisfaction Arc Gauge ──────────────────────────────────── */
export function SatisfactionGauge({ score = 4.8, max = 5.0 }: { score?: number; max?: number }) {
  const percent = (score / max) * 100;
  const data = [
    { value: percent },
    { value: 100 - percent },
  ];
  return (
    <div className="relative flex items-center justify-center w-28 h-14 overflow-hidden">
      <PieChart width={112} height={112} style={{ marginTop: -56 }}>
        <Pie
          data={data}
          cx={52}
          cy={100}
          startAngle={180}
          endAngle={0}
          innerRadius={38}
          outerRadius={52}
          dataKey="value"
          strokeWidth={0}
        >
          <Cell fill="#C9A227" />
          <Cell fill="#F3F4F6" />
        </Pie>
      </PieChart>
    </div>
  );
}

/* ── Legacy charts (kept for Analytics page) ─────────────────── */
const departmentColors = ["#1C2B4A", "#C9A84C", "#2E7D6B", "#C65F5F", "#6A7FDB"];

export function ExperienceTrendChart() {
  return (
    <div className="bg-white rounded-xl border border-gray-100 p-5 h-72">
      <h3 className="mb-4 text-base font-semibold text-gray-900">Experience trend</h3>
      <ResponsiveContainer width="100%" height="85%">
        <AreaChart data={analyticsSeries}>
          <defs>
            <linearGradient id="goldFill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="5%" stopColor="#C9A227" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#C9A227" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" />
          <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#9CA3AF" }} />
          <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#9CA3AF" }} />
          <Tooltip contentStyle={{ borderRadius: 8, border: "1px solid #E5E7EB", fontSize: 12 }} />
          <Area type="monotone" dataKey="satisfaction" stroke="#C9A227" strokeWidth={2.5} fill="url(#goldFill)" />
          <Area type="monotone" dataKey="recognition" stroke="#1C2B4A" strokeWidth={2} fill="transparent" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DepartmentBarChart() {
  return (
    <div className="bg-white rounded-xl border border-gray-100 p-5 h-72">
      <h3 className="mb-4 text-base font-semibold text-gray-900">Department performance</h3>
      <ResponsiveContainer width="100%" height="85%">
        <BarChart data={departmentPerformance}>
          <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" />
          <XAxis dataKey="department" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#9CA3AF" }} />
          <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#9CA3AF" }} />
          <Tooltip contentStyle={{ borderRadius: 8, border: "1px solid #E5E7EB", fontSize: 12 }} />
          <Bar dataKey="score" radius={[5, 5, 0, 0]}>
            {departmentPerformance.map((_, index) => (
              <Cell key={index} fill={departmentColors[index % departmentColors.length]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

const surveyPieData = [
  { name: "Highly Engaged", value: 62, color: "#C9A227" },
  { name: "Satisfied",      value: 26, color: "#1C2B4A" },
  { name: "Neutral",        value: 8,  color: "#9CA3AF" },
  { name: "Needs Attention",value: 4,  color: "#E5E7EB" },
];

export function SurveyPieChart() {
  return (
    <div className="bg-white rounded-xl border border-gray-100 p-5">
      <h3 className="mb-4 text-base font-semibold text-gray-900">Survey engagement breakdown</h3>
      <ResponsiveContainer width="100%" height={220}>
        <PieChart>
          <Pie
            data={surveyPieData}
            cx="50%"
            cy="50%"
            innerRadius={50}
            outerRadius={80}
            dataKey="value"
            paddingAngle={4}
          >
            {surveyPieData.map((entry, index) => (
              <Cell key={index} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip contentStyle={{ borderRadius: 8, border: "1px solid #E5E7EB", fontSize: 12 }} />
        </PieChart>
      </ResponsiveContainer>
      <div className="flex flex-wrap items-center justify-center gap-4 mt-2 text-xs text-gray-600">
        {surveyPieData.map((item) => (
          <div key={item.name} className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
            <span>{item.name} ({item.value}%)</span>
          </div>
        ))}
      </div>
    </div>
  );
}

