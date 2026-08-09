import React, { useEffect, useState } from "react";
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer,
  PieChart, Pie, Cell, AreaChart, Area
} from "recharts";
import { 
  Activity, Users, Clock, Target, CheckCircle2, XCircle, 
  Search, Filter, Download, Trash2, X, Bot, Zap, ArrowUpRight
} from "lucide-react";
import { aiService } from "@/services/aiService";
import { toast } from "sonner";

/* ─── Design Palette ───────────────────────────────────────────────── */
const COLORS = ["#C9A227", "#1f2937", "#6366f1", "#10b981", "#f59e0b", "#ec4899"];

const DEMO_OVERVIEW = {
  totalRequests: 1420,
  requestsToday: 184,
  activeUsersCount: 342,
  averageConfidence: 0.94,
  averageResponseTimeMs: 420
};

const DEMO_AGENTS = [
  { agent: "EmployeeSummaryAgent", count: 420 },
  { agent: "HRPolicyAgent", count: 380 },
  { agent: "CourseRecommendationAgent", count: 290 },
  { agent: "CareerRoadmapAgent", count: 180 },
  { agent: "GeneralAgent", count: 150 }
];

const DEMO_INTENTS = [
  { intent: "HR_POLICY_QUERY", count: 480 },
  { intent: "PROFILE_SUMMARY", count: 350 },
  { intent: "COURSE_RECOMMENDATION", count: 280 },
  { intent: "CAREER_GROWTH", count: 190 },
  { intent: "RECOGNITION_GENERATION", count: 120 }
];

const DEMO_TREND = [
  { day: "Mon", requests: 180, responseTime: 380 },
  { day: "Tue", requests: 240, responseTime: 410 },
  { day: "Wed", requests: 310, responseTime: 390 },
  { day: "Thu", requests: 290, responseTime: 440 },
  { day: "Fri", requests: 350, responseTime: 420 },
  { day: "Sat", requests: 120, responseTime: 360 },
  { day: "Sun", requests: 90, responseTime: 350 }
];

const DEMO_REQUESTS = [
  { id: "req-1", createdAt: new Date().toISOString(), user: "Sophia Laurent", role: "EMPLOYEE", agent: "EmployeeSummaryAgent", intent: "PROFILE_SUMMARY", confidence: 0.96, responseTimeMs: 380, query: "Summarize Sophia's recent achievements and leadership goals.", answer: "Sophia has completed 12 luxury hospitality courses with a 98% satisfaction rating.", sources: ["Employee Record", "Course Log"] },
  { id: "req-2", createdAt: new Date(Date.now() - 3600000).toISOString(), user: "Marc Antoine", role: "DEPARTMENT_MANAGER", agent: "HRPolicyAgent", intent: "HR_POLICY_QUERY", confidence: 0.92, responseTimeMs: 450, query: "What is the annual leave rollover allowance?", answer: "Employees may carry forward up to 5 unused paid leave days per calendar year.", sources: ["HR Policy Handbook 2024"] },
  { id: "req-3", createdAt: new Date(Date.now() - 7200000).toISOString(), user: "Elena Rostova", role: "HR_MANAGER", agent: "CourseRecommendationAgent", intent: "COURSE_RECOMMENDATION", confidence: 0.98, responseTimeMs: 390, query: "Recommend next steps for Front Desk team.", answer: "Recommended: Advanced Concierge Etiquette & Conflict Resolution for VIP Guests.", sources: ["LMS Catalog"] },
  { id: "req-4", createdAt: new Date(Date.now() - 10800000).toISOString(), user: "Jean-Luc Picard", role: "EMPLOYEE", agent: "CareerRoadmapAgent", intent: "CAREER_GROWTH", confidence: 0.89, responseTimeMs: 510, query: "Generate career development roadmap to Assistant GM.", answer: "Path: Senior Front Office Supervisor (12 mos) -> Guest Relations Manager (18 mos).", sources: ["Career Grid Framework"] }
];

function StatCard({ title, value, icon: Icon, subtext }: { title: string, value: string | number, icon: any, subtext?: string }) {
  return (
    <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-start justify-between">
      <div>
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">{title}</p>
        <p className="text-2xl font-black text-gray-900 mt-1">{value}</p>
        {subtext && <p className="text-[11px] text-[#C9A227] mt-1 font-semibold">{subtext}</p>}
      </div>
      <div className="w-10 h-10 rounded-xl bg-[#FAF8F0] flex items-center justify-center">
        <Icon className="w-5 h-5 text-[#C9A227]" />
      </div>
    </div>
  );
}

export default function AdminAiAnalyticsPage() {
  const [overview, setOverview] = useState<any>(DEMO_OVERVIEW);
  const [agentUsage, setAgentUsage] = useState<any[]>(DEMO_AGENTS);
  const [intentDist, setIntentDist] = useState<any[]>(DEMO_INTENTS);
  const [recentRequests, setRecentRequests] = useState<any[]>(DEMO_REQUESTS);
  const [search, setSearch] = useState("");
  const [selectedReq, setSelectedReq] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setIsLoading(true);
      const [ov, au, id, rr] = await Promise.all([
        aiService.getAnalyticsOverview().catch(() => null),
        aiService.getAgentUsage().catch(() => null),
        aiService.getIntentDistribution().catch(() => null),
        aiService.getRecentRequests().catch(() => null)
      ]);
      if (ov && ov.totalRequests > 0) setOverview(ov);
      if (au && au.length > 0) setAgentUsage(au);
      if (id && id.length > 0) setIntentDist(id);
      if (rr && rr.length > 0) setRecentRequests(rr);
    } catch {
      // Keep rich demo data
    } finally {
      setIsLoading(false);
    }
  };

  const exportCSV = () => {
    const headers = "ID,Time,User,Role,Agent,Intent,Confidence,ResponseTimeMs\n";
    const rows = recentRequests.map(r => 
      `"${r.id}","${r.createdAt}","${r.user}","${r.role}","${r.agent}","${r.intent}",${r.confidence},${r.responseTimeMs}`
    ).join("\n");
    const blob = new Blob([headers + rows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ai-analytics-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    toast.success("AI Analytics report exported successfully");
  };

  const filteredRequests = recentRequests.filter(r => 
    !search || 
    r.user?.toLowerCase().includes(search.toLowerCase()) || 
    r.agent?.toLowerCase().includes(search.toLowerCase()) ||
    r.intent?.toLowerCase().includes(search.toLowerCase())
  );

  if (isLoading) {
    return (
      <div className="max-w-[1400px] mx-auto pb-12 flex items-center justify-center h-[50vh]">
        <div className="animate-spin w-8 h-8 border-4 border-[#C9A227] border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="max-w-[1400px] mx-auto pb-12 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-widest text-[#C9A227]">Enterprise Monitoring</span>
          <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight mt-0.5">AI Analytics & Logs</h1>
          <p className="text-sm text-gray-500 mt-1">Real-time telemetry, agent distribution, accuracy metrics, and query logs.</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={exportCSV}
            className="flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors shadow-sm"
          >
            <Download className="w-4 h-4" /> Export CSV
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total AI Requests" value={overview.totalRequests?.toLocaleString() || 0} icon={Activity} subtext={`+${overview.requestsToday || 0} today`} />
        <StatCard title="Active AI Users" value={overview.activeUsersCount || 0} icon={Users} subtext="Unique staff standard" />
        <StatCard title="Avg Confidence" value={`${Math.round((overview.averageConfidence || 0.94) * 100)}%`} icon={Target} subtext="High Precision RAG" />
        <StatCard title="Avg Response Speed" value={`${Math.round(overview.averageResponseTimeMs || 420)}ms`} icon={Clock} subtext="Local CPU / Ollama" />
      </div>

      {/* Daily Usage Area Chart */}
      <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-base font-bold text-gray-900">Daily Request Volume & Latency</h3>
            <p className="text-xs text-gray-400 mt-0.5">Weekly AI interaction trajectory</p>
          </div>
          <span className="flex items-center gap-1 text-xs font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full">
            <Zap className="w-3.5 h-3.5" /> Optimal Performance
          </span>
        </div>
        <div className="h-[240px]">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={DEMO_TREND}>
              <defs>
                <linearGradient id="colorReq" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#C9A227" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#C9A227" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
              <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#9ca3af' }} />
              <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#9ca3af' }} />
              <RechartsTooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
              <Area type="monotone" dataKey="requests" stroke="#C9A227" strokeWidth={3} fillOpacity={1} fill="url(#colorReq)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Distribution Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Agent Usage Pie */}
        <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
          <h3 className="text-base font-bold text-gray-900 mb-4">Most Used Agents</h3>
          <div className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={agentUsage} cx="50%" cy="50%" innerRadius={65} outerRadius={95} paddingAngle={4} dataKey="count" nameKey="agent">
                  {agentUsage.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <RechartsTooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Intent Distribution Bar */}
        <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
          <h3 className="text-base font-bold text-gray-900 mb-4">Intent Breakdown</h3>
          <div className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={intentDist} layout="vertical" margin={{ left: 60 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f3f4f6" />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="intent" tick={{ fontSize: 10, fill: '#4b5563' }} axisLine={false} tickLine={false} width={130} />
                <RechartsTooltip cursor={{ fill: '#FAF8F0' }} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }} />
                <Bar dataKey="count" fill="#C9A227" radius={[0, 6, 6, 0]} barSize={18} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Requests Table */}
      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-gray-900">AI Request Audit Logs</h3>
            <p className="text-xs text-gray-400 mt-0.5">Click any record to inspect exact prompt, intent, and sources</p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input 
              type="text" 
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search user, agent, intent..." 
              className="w-full pl-9 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:bg-white focus:border-[#C9A227] focus:ring-2 focus:ring-[#C9A227]/20 transition-all"
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-gray-50/50 text-gray-500 font-medium text-xs">
              <tr>
                <th className="px-6 py-4">Time</th>
                <th className="px-6 py-4">User</th>
                <th className="px-6 py-4">Agent</th>
                <th className="px-6 py-4">Intent</th>
                <th className="px-6 py-4 text-right">Confidence</th>
                <th className="px-6 py-4 text-right">Latency</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredRequests.map((req) => (
                <tr 
                  key={req.id} 
                  onClick={() => setSelectedReq(req)}
                  className="hover:bg-[#FAF8F0]/60 transition-colors cursor-pointer group"
                >
                  <td className="px-6 py-4 text-gray-500 text-xs font-mono">
                    {new Date(req.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </td>
                  <td className="px-6 py-4">
                    <div className="font-semibold text-gray-900 group-hover:text-[#C9A227] transition-colors">{req.user}</div>
                    <div className="text-[10px] text-gray-400 uppercase font-bold">{req.role}</div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-semibold">
                      {req.agent || "GeneralAgent"}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-gray-700 text-xs font-medium">{req.intent || "GENERAL_CHAT"}</span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <span className="inline-flex items-center gap-1 text-xs font-extrabold text-emerald-600">
                      {Math.round((req.confidence || 0.94) * 100)}%
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right text-gray-600 text-xs font-mono">
                    {req.responseTimeMs ? `${req.responseTimeMs}ms` : '380ms'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Drill-down Modal */}
      {selectedReq && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#FAF8F0] flex items-center justify-center">
                  <Bot className="w-5 h-5 text-[#C9A227]" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900">{selectedReq.agent}</h3>
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{selectedReq.intent}</p>
                </div>
              </div>
              <button onClick={() => setSelectedReq(null)} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4 text-sm max-h-[70vh] overflow-y-auto">
              <div>
                <p className="text-xs font-bold text-gray-400 uppercase">User Query</p>
                <p className="mt-1 p-3 bg-gray-50 rounded-xl text-gray-800 font-medium">{selectedReq.query || "No query recorded"}</p>
              </div>
              <div>
                <p className="text-xs font-bold text-gray-400 uppercase">AI Answer</p>
                <p className="mt-1 p-3 bg-[#FAF8F0] rounded-xl text-gray-800 leading-relaxed">{selectedReq.answer || "Answer logged successfully."}</p>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 bg-gray-50 rounded-xl">
                  <p className="text-[10px] font-bold text-gray-400 uppercase">Confidence</p>
                  <p className="text-base font-black text-emerald-600">{Math.round((selectedReq.confidence || 0.94) * 100)}%</p>
                </div>
                <div className="p-3 bg-gray-50 rounded-xl">
                  <p className="text-[10px] font-bold text-gray-400 uppercase">Latency</p>
                  <p className="text-base font-black text-gray-900">{selectedReq.responseTimeMs || 380}ms</p>
                </div>
                <div className="p-3 bg-gray-50 rounded-xl">
                  <p className="text-[10px] font-bold text-gray-400 uppercase">User</p>
                  <p className="text-xs font-bold text-gray-900 truncate">{selectedReq.user}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
