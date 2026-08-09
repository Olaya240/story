import { useState } from "react";
import {
  Download,
  FileSpreadsheet,
  FileText,
  Filter,
  GraduationCap,
  Users,
  MoreVertical,
  Rocket,
  Smile,
  TrendingDown,
} from "lucide-react";

/* ─── Design Tokens ─────────────────────────────────────────────── */
const T = {
  primary:      "#755b00",
  primCont:     "#c9a227",
  onPrim:       "#ffffff",
  onPrimCont:   "#4b3a00",
  secondary:    "#5d5f5f",
  onSurface:    "#191c1d",
  onSurfVar:    "#4d4635",
  surfCont:     "#edeeef",
  surfContHi:   "#e7e8e9",
  surfContLow:  "#f3f4f5",
  outlineVar:   "#d1c5af",
  error:        "#ba1a1a",
};

const GLASS: React.CSSProperties = {
  background: "rgba(255, 255, 255, 0.70)",
  backdropFilter: "blur(20px)",
  WebkitBackdropFilter: "blur(20px)",
  border: "1px solid rgba(255, 255, 255, 0.30)",
  boxShadow: "0 8px 32px 0 rgba(0, 0, 0, 0.04)",
};

/* ─── Department Performance Data ─────────────────────────────── */
const DEPARTMENTS = [
  { name: "Concierge & Guest Relations", score: 98.5 },
  { name: "Food & Beverage (Fine Dining)", score: 92.0 },
  { name: "Housekeeping Excellence", score: 87.4 },
  { name: "Spa & Wellness Operations", score: 84.2 },
  { name: "Back-office & Administration", score: 79.8 },
];

/* ─── Trend Dual-Bar Data ────────────────────────────────────── */
const TREND_DATA = [
  { month: "Jan", retention: 80, turnover: 15 },
  { month: "Feb", retention: 85, turnover: 10 },
  { month: "Mar", retention: 82, turnover: 12 },
  { month: "Apr", retention: 90, turnover: 8 },
  { month: "May", retention: 88, turnover: 9 },
  { month: "Jun", retention: 95, turnover: 5 },
];

/* ─── Heatmap Grid Data ───────────────────────────────────────── */
const HEATMAP_ROWS = [
  {
    name: "The Grand Paris",
    cells: [0.90, 0.70, 0.80, 1.00, 0.90, 1.00],
  },
  {
    name: "Azure Bay Resort",
    cells: [0.40, 0.60, 0.30, 0.50, 0.40, 0.80],
  },
  {
    name: "London Royal Park",
    cells: [0.95, 0.85, 0.90, 0.75, 0.80, 0.95],
  },
  {
    name: "Swiss Alps Lodge",
    cells: [0.60, 0.20, 0.40, 0.50, 0.30, 0.70],
  },
  {
    name: "Dubai Oasis",
    cells: [1.00, 0.95, 0.80, 0.90, 1.00, 0.90],
  },
];

const HEATMAP_COLS = ["Culture", "Comp", "Work-Life", "Growth", "Leadership", "Safety"];

export default function AnalyticsPage() {
  const [period, setPeriod] = useState<"Q3" | "Q2" | "YTD">("Q3");

  return (
    <div
      className="min-h-screen pb-12 space-y-8"
      style={{ fontFamily: "Inter, sans-serif", color: T.onSurface }}
    >
      {/* ── Welcome & Global Filters ── */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-[32px] font-semibold leading-tight" style={{ color: T.onSurface }}>
            Organization Insights
          </h2>
          <p className="text-base mt-1" style={{ color: T.secondary }}>
            Real-time performance metrics across your global properties.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Period selector */}
          <div className="flex rounded-lg p-1" style={{ backgroundColor: T.surfContHi }}>
            {(["Q3", "Q2", "YTD"] as const).map((p) => {
              const label = p === "Q3" ? "Q3 2024" : p === "Q2" ? "Q2 2024" : "YTD";
              const isActive = period === p;
              return (
                <button
                  key={p}
                  onClick={() => setPeriod(p)}
                  className={`px-4 py-1.5 text-xs font-medium rounded-md transition-all ${
                    isActive
                      ? "bg-white shadow-sm font-semibold"
                      : "hover:text-slate-900"
                  }`}
                  style={{
                    color: isActive ? T.primary : T.secondary,
                  }}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {/* Filter button */}
          <button
            className="p-2.5 bg-white border rounded-lg shadow-sm hover:bg-slate-50 transition-colors"
            style={{ borderColor: "rgba(209,197,175,0.30)" }}
          >
            <Filter className="w-4 h-4" style={{ color: T.secondary }} />
          </button>
        </div>
      </div>

      {/* ── Metric Grid (4 Cards) ── */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Card 1: Retention Rate */}
        <div className="p-6 rounded-2xl" style={GLASS}>
          <div className="flex justify-between items-start mb-4">
            <div className="p-2 rounded-lg" style={{ backgroundColor: "rgba(117,91,0,0.10)" }}>
              <Users className="w-5 h-5" style={{ color: T.primary }} />
            </div>
            <span className="font-bold text-sm" style={{ color: T.primary }}>+2.4%</span>
          </div>
          <p className="text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: T.secondary }}>
            Retention Rate
          </p>
          <h3 className="text-3xl font-bold" style={{ color: T.onSurface }}>94.2%</h3>
          <div className="w-full h-1 rounded-full mt-4 overflow-hidden" style={{ backgroundColor: T.surfContHi }}>
            <div className="h-full rounded-full" style={{ width: "94.2%", backgroundColor: T.primary }} />
          </div>
        </div>

        {/* Card 2: Training ROI */}
        <div className="p-6 rounded-2xl" style={GLASS}>
          <div className="flex justify-between items-start mb-4">
            <div className="p-2 rounded-lg" style={{ backgroundColor: T.surfCont }}>
              <GraduationCap className="w-5 h-5" style={{ color: T.secondary }} />
            </div>
            <span className="font-bold text-sm" style={{ color: T.primary }}>+18%</span>
          </div>
          <p className="text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: T.secondary }}>
            Training ROI
          </p>
          <h3 className="text-3xl font-bold" style={{ color: T.onSurface }}>3.2x</h3>
          <div className="w-full h-1 rounded-full mt-4 overflow-hidden" style={{ backgroundColor: T.surfContHi }}>
            <div className="h-full rounded-full" style={{ width: "65%", backgroundColor: T.secondary }} />
          </div>
        </div>

        {/* Card 3: Satisfaction Score */}
        <div className="p-6 rounded-2xl" style={GLASS}>
          <div className="flex justify-between items-start mb-4">
            <div className="p-2 rounded-lg" style={{ backgroundColor: "rgba(117,91,0,0.10)" }}>
              <Smile className="w-5 h-5" style={{ color: T.primary }} />
            </div>
            <span className="font-bold text-sm" style={{ color: T.primary }}>+0.5</span>
          </div>
          <p className="text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: T.secondary }}>
            Satisfaction Score
          </p>
          <h3 className="text-3xl font-bold" style={{ color: T.onSurface }}>4.8/5</h3>
          <div className="w-full h-1 rounded-full mt-4 overflow-hidden" style={{ backgroundColor: T.surfContHi }}>
            <div className="h-full rounded-full" style={{ width: "88%", backgroundColor: T.primary }} />
          </div>
        </div>

        {/* Card 4: Turnover Rate */}
        <div className="p-6 rounded-2xl" style={GLASS}>
          <div className="flex justify-between items-start mb-4">
            <div className="p-2 rounded-lg" style={{ backgroundColor: "rgba(186,26,26,0.10)" }}>
              <TrendingDown className="w-5 h-5" style={{ color: T.error }} />
            </div>
            <span className="font-bold text-sm" style={{ color: T.error }}>-1.2%</span>
          </div>
          <p className="text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: T.secondary }}>
            Turnover Rate
          </p>
          <h3 className="text-3xl font-bold" style={{ color: T.onSurface }}>5.8%</h3>
          <div className="w-full h-1 rounded-full mt-4 overflow-hidden" style={{ backgroundColor: T.surfContHi }}>
            <div className="h-full rounded-full" style={{ width: "25%", backgroundColor: T.error }} />
          </div>
        </div>
      </div>

      {/* ── Middle Grid: Department Performance & Trend ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Departmental Performance (Gold Bar Charts) */}
        <div className="p-8 rounded-2xl flex flex-col" style={GLASS}>
          <div className="flex justify-between items-center mb-8">
            <div>
              <h4 className="text-2xl font-semibold" style={{ color: T.onSurface }}>
                Departmental Performance
              </h4>
              <p className="text-sm mt-1" style={{ color: T.secondary }}>
                Cross-functional efficiency index
              </p>
            </div>
            <button className="hover:opacity-70 transition-opacity">
              <MoreVertical className="w-5 h-5" style={{ color: T.secondary }} />
            </button>
          </div>

          <div className="flex-1 space-y-6">
            {DEPARTMENTS.map((dept) => (
              <div key={dept.name}>
                <div className="flex justify-between mb-2 text-sm font-medium">
                  <span style={{ color: T.onSurface }}>{dept.name}</span>
                  <span className="font-bold" style={{ color: T.primary }}>{dept.score}</span>
                </div>
                <div className="h-3 w-full rounded-full overflow-hidden" style={{ backgroundColor: T.surfCont }}>
                  <div
                    className="h-full rounded-full transition-all duration-1000"
                    style={{
                      width: `${dept.score}%`,
                      background: "linear-gradient(135deg, #C9A227 0%, #E2C05D 100%)",
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Turnover vs Retention Trend */}
        <div className="p-8 rounded-2xl flex flex-col relative overflow-hidden" style={GLASS}>
          <div className="flex justify-between items-center mb-2 z-10">
            <div>
              <h4 className="text-2xl font-semibold" style={{ color: T.onSurface }}>
                Turnover vs Retention
              </h4>
              <p className="text-sm mt-1" style={{ color: T.secondary }}>
                Rolling 12-month trend analysis
              </p>
            </div>
          </div>

          <div className="flex-1 mt-6 relative z-10 flex items-end justify-between gap-4 h-64">
            {TREND_DATA.map((item) => (
              <div key={item.month} className="flex-1 flex flex-col justify-end group h-full">
                <div className="flex items-end gap-1 h-full mb-2">
                  <div
                    className="w-1/2 rounded-t-sm transition-colors group-hover:brightness-110"
                    style={{
                      height: `${item.retention}%`,
                      backgroundColor: "rgba(117,91,0,0.40)",
                    }}
                  />
                  <div
                    className="w-1/2 rounded-t-sm transition-colors group-hover:brightness-110"
                    style={{
                      height: `${item.turnover * 4}%`,
                      backgroundColor: "rgba(93,95,95,0.20)",
                    }}
                  />
                </div>
                <span className="text-[10px] text-center uppercase tracking-tighter" style={{ color: T.secondary }}>
                  {item.month}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-6 flex gap-6 text-xs font-medium">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full" style={{ backgroundColor: T.primary }} />
              <span style={{ color: T.onSurface }}>Retention (%)</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full opacity-40" style={{ backgroundColor: T.secondary }} />
              <span style={{ color: T.secondary }}>Turnover (%)</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Heatmap of Employee Satisfaction ── */}
      <div className="p-8 rounded-3xl" style={GLASS}>
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <div>
            <h4 className="text-2xl font-semibold" style={{ color: T.onSurface }}>
              Property Satisfaction Heatmap
            </h4>
            <p className="text-sm mt-1" style={{ color: T.secondary }}>
              Employee engagement distributed by global property
            </p>
          </div>

          <div className="flex gap-2">
            <button
              className="flex items-center gap-2 px-4 py-2 border rounded-lg text-sm transition-colors hover:bg-slate-50"
              style={{ borderColor: "rgba(209,197,175,0.30)" }}
            >
              <FileText className="w-4 h-4" />
              Report PDF
            </button>
            <button
              className="flex items-center gap-2 px-4 py-2 border rounded-lg text-sm transition-colors hover:bg-slate-50"
              style={{ borderColor: "rgba(209,197,175,0.30)" }}
            >
              <FileSpreadsheet className="w-4 h-4" />
              Export Excel
            </button>
          </div>
        </div>

        {/* Heatmap Grid */}
        <div className="overflow-x-auto">
          <div className="min-w-[800px] grid grid-cols-7 gap-1">
            {/* Header */}
            <div className="col-span-1" />
            {HEATMAP_COLS.map((col) => (
              <div
                key={col}
                className="text-center text-[10px] uppercase tracking-wider font-semibold py-2"
                style={{ color: T.secondary }}
              >
                {col}
              </div>
            ))}

            {/* Rows */}
            {HEATMAP_ROWS.map((row) => (
              <div key={row.name} className="contents">
                <div className="text-xs font-semibold py-4 flex items-center" style={{ color: T.onSurface }}>
                  {row.name}
                </div>
                {row.cells.map((val, idx) => (
                  <div
                    key={idx}
                    className="h-12 rounded-sm m-[1px] transition-all hover:scale-95 cursor-pointer"
                    style={{
                      backgroundColor: T.primary,
                      opacity: val,
                    }}
                    title={`${row.name} - ${HEATMAP_COLS[idx]}: Math ${(val * 100).toFixed(0)}%`}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* Footer & Legend */}
        <div className="mt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="text-[10px] uppercase font-bold" style={{ color: T.secondary }}>
              Legend:
            </span>
            <div className="flex items-center gap-1">
              <div className="w-4 h-4 rounded-sm" style={{ backgroundColor: T.primary, opacity: 0.2 }} />
              <span className="text-[10px]" style={{ color: T.secondary }}>Below Average</span>
            </div>
            <div className="flex items-center gap-1 ml-4">
              <div className="w-4 h-4 rounded-sm" style={{ backgroundColor: T.primary, opacity: 0.6 }} />
              <span className="text-[10px]" style={{ color: T.secondary }}>Average</span>
            </div>
            <div className="flex items-center gap-1 ml-4">
              <div className="w-4 h-4 rounded-sm" style={{ backgroundColor: T.primary, opacity: 1.0 }} />
              <span className="text-[10px]" style={{ color: T.secondary }}>Exceptional</span>
            </div>
          </div>

          <p className="text-xs italic" style={{ color: T.secondary }}>
            Data refreshed 12 minutes ago
          </p>
        </div>
      </div>

      {/* ── Strategic Training Impact ── */}
      <div className="p-8 rounded-2xl overflow-hidden relative" style={GLASS}>
        <h4 className="text-2xl font-semibold mb-6" style={{ color: T.onSurface }}>
          Strategic Training Impact
        </h4>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative z-10">
          {/* Card 1: Cost of Upskilling */}
          <div
            className="p-6 rounded-xl border"
            style={{
              backgroundColor: "rgba(243,244,245,0.50)",
              borderColor: "rgba(255,255,255,0.20)",
            }}
          >
            <p className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: T.secondary }}>
              Cost of Upskilling
            </p>
            <h5 className="text-2xl font-bold mb-4" style={{ color: T.onSurface }}>
              $1.2M <span className="text-xs font-normal" style={{ color: T.secondary }}>/ Annual</span>
            </h5>
            <div className="space-y-3 text-xs">
              <div className="flex justify-between">
                <span style={{ color: T.secondary }}>E-Learning Platforms</span>
                <span className="font-medium" style={{ color: T.onSurface }}>$450k</span>
              </div>
              <div className="flex justify-between">
                <span style={{ color: T.secondary }}>In-person Workshops</span>
                <span className="font-medium" style={{ color: T.onSurface }}>$750k</span>
              </div>
            </div>
          </div>

          {/* Card 2: Direct Value Gains */}
          <div
            className="p-6 rounded-xl border"
            style={{
              backgroundColor: "rgba(243,244,245,0.50)",
              borderColor: "rgba(255,255,255,0.20)",
            }}
          >
            <p className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: T.secondary }}>
              Direct Value Gains
            </p>
            <h5 className="text-2xl font-bold mb-4" style={{ color: T.primary }}>
              $3.84M <span className="text-xs font-normal" style={{ color: T.secondary }}>/ Estimated</span>
            </h5>
            <div className="space-y-3 text-xs">
              <div className="flex justify-between">
                <span style={{ color: T.secondary }}>Increased Sales Ops</span>
                <span className="font-medium" style={{ color: T.onSurface }}>+$1.8M</span>
              </div>
              <div className="flex justify-between">
                <span style={{ color: T.secondary }}>Error Reduction</span>
                <span className="font-medium" style={{ color: T.onSurface }}>+$2.04M</span>
              </div>
            </div>
          </div>

          {/* Card 3: Rocket Highlight */}
          <div
            className="p-6 rounded-xl shadow-lg flex flex-col justify-center items-center text-center"
            style={{ backgroundColor: T.primary, color: T.onPrim }}
          >
            <Rocket className="w-10 h-10 mb-2" />
            <p className="text-xs uppercase tracking-wider font-semibold opacity-80">
              Net Efficiency Growth
            </p>
            <h5 className="text-4xl font-extrabold mt-1">+22.4%</h5>
            <p className="text-xs mt-2 opacity-80">Post-Training Assessment Average</p>
          </div>
        </div>
      </div>
    </div>
  );
}
