import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer,
  PieChart, Pie, Cell
} from "recharts";
import { 
  Activity, Users, Clock, Target, 
  Search, Download, Bot, Zap, X
} from "lucide-react";
import { aiService } from "@/services/aiService";
import { toast } from "sonner";

/* ─── Design Palette ───────────────────────────────────────────────── */
const COLORS = ["#C9A227", "#1f2937", "#6366f1", "#10b981", "#f59e0b", "#ec4899"];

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
  const [overview, setOverview] = useState<any>({
    totalRequests: 0,
    requestsToday: 0,
    activeUsersCount: 0,
    averageConfidence: null,
    averageResponseTimeMs: null,
  });
  const [agentUsage, setAgentUsage] = useState<any[]>([]);
  const [intentDist, setIntentDist] = useState<any[]>([]);
  const [recentRequests, setRecentRequests] = useState<any[]>([]);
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
      if (ov) setOverview(ov);
      if (au) setAgentUsage(au);
      if (id) setIntentDist(id);
      if (rr) setRecentRequests(rr);
    } catch {
      toast.error("Failed to load AI telemetry");
    } finally {
      setIsLoading(false);
    }
  };

  const exportCSV = () => {
    if (recentRequests.length === 0) {
      toast.info("No AI telemetry requests available to export");
      return;
    }
    const headers = "ID,Time,User,Role,Agent,Intent,Confidence,ResponseTimeMs\n";
    const rows = recentRequests.map(r => 
      `"${r.id}","${r.createdAt}","${r.user}","${r.role}","${r.agent || ''}","${r.intent || ''}",${r.confidence || ''},${r.responseTimeMs || ''}`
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
        <StatCard 
          title="Total AI Requests" 
          value={overview.totalRequests?.toLocaleString() ?? 0} 
          icon={Activity} 
          subtext={`+${overview.requestsToday ?? 0} today`} 
        />
        <StatCard 
          title="Active AI Users" 
          value={overview.activeUsersCount ?? 0} 
          icon={Users} 
          subtext="Unique staff standard" 
        />
        <StatCard 
          title="Avg Confidence" 
          value={overview.averageConfidence !== null ? `${Math.round(overview.averageConfidence * 100)}%` : "N/A"} 
          icon={Target} 
          subtext="High Precision RAG" 
        />
        <StatCard 
          title="Avg Response Speed" 
          value={overview.averageResponseTimeMs !== null ? `${overview.averageResponseTimeMs}ms` : "N/A"} 
          icon={Clock} 
          subtext="Local CPU / Ollama" 
        />
      </div>

      {/* Distribution Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Agent Usage Pie */}
        <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
          <h3 className="text-base font-bold text-gray-900 mb-4">Most Used Agents</h3>
          {agentUsage.length > 0 ? (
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
          ) : (
            <div className="h-[280px] flex items-center justify-center text-xs text-gray-400">
              No agent interactions recorded yet.
            </div>
          )}
        </div>

        {/* Intent Distribution Bar */}
        <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
          <h3 className="text-base font-bold text-gray-900 mb-4">Intent Breakdown</h3>
          {intentDist.length > 0 ? (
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
          ) : (
            <div className="h-[280px] flex items-center justify-center text-xs text-gray-400">
              No intent telemetry recorded yet.
            </div>
          )}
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
          {filteredRequests.length > 0 ? (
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
                        {req.confidence ? `${Math.round(req.confidence * 100)}%` : "N/A"}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right text-gray-600 text-xs font-mono">
                      {req.responseTimeMs ? `${req.responseTimeMs}ms` : "N/A"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="py-12 text-center text-xs text-gray-400">
              No AI query logs match your criteria.
            </div>
          )}
        </div>
      </div>

      {/* Drill-down Modal */}
      {selectedReq && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 backdrop-blur-md p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#FAF8F0] flex items-center justify-center">
                  <Bot className="w-5 h-5 text-[#C9A227]" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900">{selectedReq.agent || "AI Agent"}</h3>
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{selectedReq.intent || "GENERAL"}</p>
                </div>
              </div>
              <button onClick={() => setSelectedReq(null)} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4 text-sm max-h-[70vh] overflow-y-auto">
              <div>
                <p className="text-xs font-bold text-gray-400 uppercase">User Query</p>
                <p className="mt-1 p-3 bg-gray-50 rounded-xl text-gray-800 font-medium">{selectedReq.query || selectedReq.content || "Query logged"}</p>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 bg-gray-50 rounded-xl">
                  <p className="text-[10px] font-bold text-gray-400 uppercase">Confidence</p>
                  <p className="text-base font-black text-emerald-600">{selectedReq.confidence ? `${Math.round(selectedReq.confidence * 100)}%` : "N/A"}</p>
                </div>
                <div className="p-3 bg-gray-50 rounded-xl">
                  <p className="text-[10px] font-bold text-gray-400 uppercase">Latency</p>
                  <p className="text-base font-black text-gray-900">{selectedReq.responseTimeMs ? `${selectedReq.responseTimeMs}ms` : "N/A"}</p>
                </div>
                <div className="p-3 bg-gray-50 rounded-xl">
                  <p className="text-[10px] font-bold text-gray-400 uppercase">User</p>
                  <p className="text-xs font-bold text-gray-900 truncate">{selectedReq.user}</p>
                </div>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
