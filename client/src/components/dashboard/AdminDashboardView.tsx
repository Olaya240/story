import { useState } from "react";
import {
  Activity,
  AlertTriangle,
  Bot,
  CheckCircle2,
  Database,
  Download,
  Key,
  Layers,
  Radio,
  Server,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Terminal,
  TrendingUp,
  UserCheck,
  Users,
  Zap,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";

export function AdminDashboardView() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [broadcastMessage, setBroadcastMessage] = useState("");
  const [isBroadcastSent, setIsBroadcastSent] = useState(false);

  const handleSendBroadcast = (e: React.FormEvent) => {
    e.preventDefault();
    if (!broadcastMessage.trim()) return;
    setIsBroadcastSent(true);
    setTimeout(() => {
      setBroadcastMessage("");
      setIsBroadcastSent(false);
    }, 3000);
  };

  return (
    <div className="max-w-[1280px] mx-auto space-y-6 pb-12">
      {/* Header Banner */}
      <div className="bg-[#1A1D20] text-white rounded-3xl p-6 sm:p-8 shadow-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-6 border border-white/10">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="px-3 py-1 rounded-full bg-[#C9A227]/20 text-[#C9A227] border border-[#C9A227]/30 text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" />
              Super Admin Control Center
            </span>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight">
            System Administration, {user?.name?.split(" ")[0] ?? "Arthur"}
          </h1>
          <p className="text-sm text-gray-400 mt-1 max-w-xl">
            Global governance, RBAC role management, platform analytics, and infrastructure security logs.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={() => navigate("/app/admin")}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#C9A227] hover:bg-[#b08e20] text-gray-950 font-bold text-xs transition-all shadow-md"
          >
            <Sliders className="w-4 h-4" />
            System Control Panel
          </button>
          <button
            onClick={() => navigate("/app/settings")}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white border border-white/10 font-semibold text-xs transition-all"
          >
            Platform Settings
          </button>
        </div>
      </div>

      {/* 4 Super Admin Core KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Users */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Total Users</span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <p className="text-3xl font-extrabold text-gray-900">1,248</p>
          <p className="mt-1 text-xs text-emerald-600 font-medium flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5" />
            +4.2% this month
          </p>
        </div>

        {/* Total Departments */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Total Departments</span>
            <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <p className="text-3xl font-extrabold text-gray-900">8</p>
          <p className="mt-1 text-xs text-gray-400">Across 12 luxury properties</p>
        </div>

        {/* Total Employees */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Total Employees</span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <UserCheck className="w-4 h-4" />
            </div>
          </div>
          <p className="text-3xl font-extrabold text-gray-900">1,482</p>
          <p className="mt-1 text-xs text-emerald-600 font-medium">+14 new this week</p>
        </div>

        {/* Active Users */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Active Users</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Activity className="w-4 h-4" />
            </div>
          </div>
          <p className="text-3xl font-extrabold text-gray-900">1,120</p>
          <p className="mt-1 text-xs text-emerald-600 font-medium">89.7% active engagement</p>
        </div>
      </div>

      {/* Infrastructure Health & AI Statistics */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* System Health */}
        <div className="lg:col-span-6 bg-white rounded-2xl p-6 border border-gray-100 shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-gray-100 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <Server className="w-4 h-4" />
              </div>
              <h3 className="font-bold text-gray-900 text-base">System Infrastructure Health</h3>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold uppercase">
              Operational 99.98%
            </span>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 rounded-xl bg-gray-50 text-xs">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                <span className="font-semibold text-gray-800">API Gateway Response Time</span>
              </div>
              <span className="font-mono font-bold text-gray-900">42 ms</span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-gray-50 text-xs">
              <div className="flex items-center gap-2">
                <Database className="w-4 h-4 text-emerald-500" />
                <span className="font-semibold text-gray-800">PostgreSQL Connection Pool</span>
              </div>
              <span className="font-mono font-bold text-gray-900">18 / 100 active</span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-gray-50 text-xs">
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-amber-500" />
                <span className="font-semibold text-gray-800">Workday HRIS Sync Status</span>
              </div>
              <span className="font-mono font-bold text-emerald-600">Synced 12m ago</span>
            </div>
          </div>
        </div>

        {/* AI Usage Statistics */}
        <div className="lg:col-span-6 bg-white rounded-2xl p-6 border border-gray-100 shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-gray-100 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center">
                <Bot className="w-4 h-4" />
              </div>
              <h3 className="font-bold text-gray-900 text-base">AI Assistant Statistics</h3>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 text-[10px] font-extrabold uppercase">
              Model: GPT-4o-Mini
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 rounded-xl border border-gray-100 bg-gray-50/50">
              <p className="text-gray-400 font-medium">Daily Tokens</p>
              <p className="text-xl font-bold text-gray-900 mt-1">142,850</p>
            </div>
            <div className="p-3.5 rounded-xl border border-gray-100 bg-gray-50/50">
              <p className="text-gray-400 font-medium">Query Volume</p>
              <p className="text-xl font-bold text-gray-900 mt-1">842 prompts</p>
            </div>
            <div className="p-3.5 rounded-xl border border-gray-100 bg-gray-50/50">
              <p className="text-gray-400 font-medium">Avg Latency</p>
              <p className="text-xl font-bold text-gray-900 mt-1">320 ms</p>
            </div>
            <div className="p-3.5 rounded-xl border border-gray-100 bg-gray-50/50">
              <p className="text-gray-400 font-medium">Active Assistant Sessions</p>
              <p className="text-xl font-bold text-gray-900 mt-1">68 users</p>
            </div>
          </div>
        </div>
      </div>

      {/* Security Alerts & Global Broadcast */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Live Security Alerts */}
        <div className="lg:col-span-7 bg-[#1A1D20] text-white rounded-2xl p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-rose-500/20 text-rose-400 flex items-center justify-center">
                <ShieldAlert className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-bold text-white text-base">Security & Audit Logs</h3>
                <p className="text-[11px] text-gray-400">Real-time system events</p>
              </div>
            </div>
            <button
              onClick={() => navigate("/app/admin")}
              className="text-xs font-semibold text-[#C9A227] hover:underline"
            >
              Full Console →
            </button>
          </div>

          <div className="space-y-2.5 font-mono text-xs">
            <div className="bg-white/5 rounded-xl p-3 flex items-center gap-3 border border-white/5">
              <span className="text-gray-400 text-[10px]">14:22:10</span>
              <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-bold text-[9px]">
                [SUCCESS]
              </span>
              <span className="text-gray-200 text-[11px]">User @arthur_admin updated brand gold color</span>
            </div>
            <div className="bg-white/5 rounded-xl p-3 flex items-center gap-3 border border-white/5">
              <span className="text-gray-400 text-[10px]">14:15:45</span>
              <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-bold text-[9px]">
                [SUCCESS]
              </span>
              <span className="text-gray-200 text-[11px]">Workday HRIS auto-sync completed (14 records)</span>
            </div>
            <div className="bg-white/5 rounded-xl p-3 flex items-center gap-3 border border-white/5">
              <span className="text-gray-400 text-[10px]">13:58:02</span>
              <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-400 font-bold text-[9px]">
                [ALERT]
              </span>
              <span className="text-gray-200 text-[11px]">Throttled 3 invalid logins from 192.168.1.104</span>
            </div>
          </div>
        </div>

        {/* Global Broadcast Announcement Sender */}
        <div className="lg:col-span-5 bg-white rounded-2xl p-6 border border-gray-100 shadow-2xs space-y-4">
          <div className="flex items-center gap-2.5 border-b border-gray-100 pb-3">
            <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center">
              <Radio className="w-4 h-4" />
            </div>
            <h3 className="font-bold text-gray-900 text-base">Global System Broadcast</h3>
          </div>

          <form onSubmit={handleSendBroadcast} className="space-y-3">
            <label className="block text-xs font-semibold text-gray-700">
              Platform-wide Broadcast Message
            </label>
            <textarea
              rows={3}
              value={broadcastMessage}
              onChange={(e) => setBroadcastMessage(e.target.value)}
              placeholder="e.g. Scheduled platform maintenance tonight at 02:00 UTC."
              className="w-full rounded-xl border border-gray-200 p-3 text-xs outline-none focus:border-[#C9A227] focus:ring-1 focus:ring-[#C9A227]"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-gray-900 hover:bg-gray-800 text-white font-bold text-xs transition-colors flex items-center justify-center gap-2"
            >
              <Radio className="w-3.5 h-3.5 text-[#C9A227]" />
              Publish System Broadcast
            </button>
            {isBroadcastSent && (
              <p className="text-xs font-semibold text-emerald-600 text-center animate-fade-in">
                ✓ Global broadcast dispatched to 1,482 users!
              </p>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}
