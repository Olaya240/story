import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  AlertTriangle,
  Award,
  BookOpen,
  Bot,
  CheckCircle2,
  Database,
  GraduationCap,
  Layers,
  Radio,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Sparkles,
  TrendingUp,
  UserCheck,
  Users,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { api, fetcher } from "@/services/api";
import { toast } from "sonner";

interface AdminDashboardResponse {
  summary: {
    totalUsers: number;
    totalEmployees: number;
    activeEmployees: number;
    totalDepartments: number;
  };
  learning: {
    totalCourses: number;
    activeEnrollments: number;
    completedEnrollments: number;
    certificatesIssued: number;
  };
  recognition: {
    totalRecognitions: number;
    totalPointsAwarded: number;
  };
  surveys: {
    totalSurveys: number;
    totalResponses: number;
  };
  performance: {
    activeGoals: number;
    pendingReviews: number;
    promotionsCount: number;
  };
  ai: {
    model: string;
    loggedRequests: number;
    totalConversations: number;
    totalMessages: number;
    averageResponseTimeMs: number | null;
  };
  auditLogs: Array<{
    id: string;
    action: string;
    resource: string;
    details: string | null;
    actor: string | null;
    createdAt: string;
  }>;
}

export function AdminDashboardView() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [broadcastMessage, setBroadcastMessage] = useState("");
  const [isBroadcastSent, setIsBroadcastSent] = useState(false);

  const {
    data: dashboardData,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ["admin-dashboard"],
    queryFn: () => fetcher<AdminDashboardResponse>("/dashboard/admin"),
  });

  const handleSendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!broadcastMessage.trim()) return;
    try {
      await api.post("/news", {
        title: "System Broadcast",
        content: broadcastMessage,
        category: "Announcement",
      });
      setIsBroadcastSent(true);
      toast.success("Broadcast dispatched to all users!");
      setTimeout(() => {
        setBroadcastMessage("");
        setIsBroadcastSent(false);
      }, 3000);
    } catch {
      toast.error("Failed to send broadcast");
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-[1280px] mx-auto space-y-6 pb-12 animate-pulse">
        <div className="h-44 bg-gray-200 dark:bg-gray-800 rounded-3xl" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-gray-200 dark:bg-gray-800 rounded-2xl" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 h-64 bg-gray-200 dark:bg-gray-800 rounded-2xl" />
          <div className="lg:col-span-6 h-64 bg-gray-200 dark:bg-gray-800 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (isError || !dashboardData) {
    return (
      <div className="max-w-[1280px] mx-auto py-12">
        <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl p-6 text-center space-y-3">
          <AlertTriangle className="w-8 h-8 text-rose-600 mx-auto" />
          <h2 className="text-lg font-bold">Failed to load Administrator Dashboard</h2>
          <p className="text-xs text-rose-600">
            {error instanceof Error ? error.message : "Unable to fetch verified system telemetry."}
          </p>
          <button
            onClick={() => refetch()}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-rose-600 text-white rounded-xl text-xs font-semibold hover:bg-rose-700 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Retry
          </button>
        </div>
      </div>
    );
  }

  const { summary, learning, recognition, surveys, performance, ai, auditLogs } = dashboardData;
  const activePercent =
    summary.totalEmployees > 0
      ? Math.round((summary.activeEmployees / summary.totalEmployees) * 100)
      : 0;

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
            {isFetching && (
              <span className="text-[10px] text-gray-400 flex items-center gap-1">
                <RefreshCw className="w-3 h-3 animate-spin text-[#C9A227]" />
                Refreshing...
              </span>
            )}
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight">
            System Administration, {user?.name?.split(" ")[0] ?? "Admin"}
          </h1>
          <p className="text-sm text-gray-400 mt-1 max-w-xl">
            Live database aggregates, RBAC governance, module telemetry, and audit event logs.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={() => navigate("/app/admin/departments")}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#C9A227] hover:bg-[#b08e20] text-gray-950 font-bold text-xs transition-all shadow-md"
          >
            <Sliders className="w-4 h-4" />
            Manage Departments
          </button>
          <button
            onClick={() => navigate("/app/admin/roles")}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white border border-white/10 font-semibold text-xs transition-all"
          >
            RBAC Roles
          </button>
        </div>
      </div>

      {/* 4 Super Admin Core KPI Cards — 100% Database-Backed */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Users */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Total Users</span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <p className="text-3xl font-extrabold text-gray-900">{summary.totalUsers.toLocaleString()}</p>
          <p className="mt-1 text-xs text-gray-500 font-medium">System authentication accounts</p>
        </div>

        {/* Total Departments */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Total Departments</span>
            <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <p className="text-3xl font-extrabold text-gray-900">{summary.totalDepartments.toLocaleString()}</p>
          <p className="mt-1 text-xs text-gray-500 font-medium">Configured organizational units</p>
        </div>

        {/* Total Employees */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Total Employees</span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <UserCheck className="w-4 h-4" />
            </div>
          </div>
          <p className="text-3xl font-extrabold text-gray-900">{summary.totalEmployees.toLocaleString()}</p>
          <p className="mt-1 text-xs text-gray-500 font-medium">Total registered personnel</p>
        </div>

        {/* Active Employees */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Active Employees</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Activity className="w-4 h-4" />
            </div>
          </div>
          <p className="text-3xl font-extrabold text-gray-900">{summary.activeEmployees.toLocaleString()}</p>
          <p className="mt-1 text-xs text-emerald-600 font-medium">{activePercent}% active workforce</p>
        </div>
      </div>

      {/* Module Operations & AI Telemetry */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Module Operations Overview */}
        <div className="lg:col-span-6 bg-white rounded-2xl p-6 border border-gray-100 shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-gray-100 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center">
                <Database className="w-4 h-4" />
              </div>
              <h3 className="font-bold text-gray-900 text-base">Module Operations Overview</h3>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold uppercase">
              Database Synced
            </span>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 rounded-xl bg-gray-50 text-xs">
              <div className="flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-[#C9A227]" />
                <span className="font-semibold text-gray-800">Training & LMS</span>
              </div>
              <span className="font-mono font-bold text-gray-900">
                {learning.totalCourses} courses • {learning.activeEnrollments} active • {learning.completedEnrollments} completed
              </span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-gray-50 text-xs">
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-amber-500" />
                <span className="font-semibold text-gray-800">Peer Recognitions</span>
              </div>
              <span className="font-mono font-bold text-gray-900">
                {recognition.totalRecognitions} recognitions • {recognition.totalPointsAwarded.toLocaleString()} pts
              </span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-gray-50 text-xs">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-indigo-500" />
                <span className="font-semibold text-gray-800">Surveys & Feedback</span>
              </div>
              <span className="font-mono font-bold text-gray-900">
                {surveys.totalSurveys} surveys • {surveys.totalResponses} responses
              </span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-gray-50 text-xs">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-500" />
                <span className="font-semibold text-gray-800">Performance & Goals</span>
              </div>
              <span className="font-mono font-bold text-gray-900">
                {performance.activeGoals} active goals • {performance.pendingReviews} pending reviews
              </span>
            </div>
          </div>
        </div>

        {/* AI System Telemetry */}
        <div className="lg:col-span-6 bg-white rounded-2xl p-6 border border-gray-100 shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-gray-100 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center">
                <Bot className="w-4 h-4" />
              </div>
              <h3 className="font-bold text-gray-900 text-base">AI Assistant Telemetry</h3>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 text-[10px] font-extrabold uppercase">
              Model: {ai.model}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 rounded-xl border border-gray-100 bg-gray-50/50">
              <p className="text-gray-400 font-medium">Logged AI Requests</p>
              <p className="text-xl font-bold text-gray-900 mt-1">{ai.loggedRequests.toLocaleString()}</p>
            </div>
            <div className="p-3.5 rounded-xl border border-gray-100 bg-gray-50/50">
              <p className="text-gray-400 font-medium">Total Conversations</p>
              <p className="text-xl font-bold text-gray-900 mt-1">{ai.totalConversations.toLocaleString()}</p>
            </div>
            <div className="p-3.5 rounded-xl border border-gray-100 bg-gray-50/50">
              <p className="text-gray-400 font-medium">Total Chat Messages</p>
              <p className="text-xl font-bold text-gray-900 mt-1">{ai.totalMessages.toLocaleString()}</p>
            </div>
            <div className="p-3.5 rounded-xl border border-gray-100 bg-gray-50/50">
              <p className="text-gray-400 font-medium">Average Response Latency</p>
              <p className="text-xl font-bold text-gray-900 mt-1">
                {ai.averageResponseTimeMs !== null ? `${ai.averageResponseTimeMs} ms` : "No latency data"}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Security Alerts & Global Broadcast */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Live Security & Audit Logs */}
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
              onClick={() => navigate("/app/admin/roles")}
              className="text-xs font-semibold text-[#C9A227] hover:underline"
            >
              RBAC Console →
            </button>
          </div>

          <div className="space-y-2.5 font-mono text-xs">
            {auditLogs.slice(0, 5).map((log) => (
              <div key={log.id} className="bg-white/5 rounded-xl p-3 flex items-center justify-between gap-3 border border-white/5">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-gray-400 text-[10px] shrink-0">
                    {new Date(log.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
                  </span>
                  <span
                    className={`px-1.5 py-0.5 rounded font-bold text-[9px] shrink-0 ${
                      log.action?.includes("DELETE") || log.action?.includes("FAIL")
                        ? "bg-rose-500/20 text-rose-400"
                        : "bg-emerald-500/20 text-emerald-400"
                    }`}
                  >
                    [{log.action?.includes("DELETE") || log.action?.includes("FAIL") ? "ALERT" : "EVENT"}]
                  </span>
                  <span className="text-gray-200 text-[11px] truncate">
                    {log.action} {log.resource ? `• ${log.resource}` : ""}{" "}
                    {log.actor ? `by ${log.actor}` : ""}
                  </span>
                </div>
                {log.details && (
                  <span className="text-[10px] text-gray-400 truncate max-w-[120px] shrink-0 hidden sm:inline">
                    {log.details}
                  </span>
                )}
              </div>
            ))}
            {auditLogs.length === 0 && (
              <div className="text-center text-gray-500 py-6 text-xs">No audit events recorded yet</div>
            )}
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
                ✓ Global broadcast dispatched to all users!
              </p>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}

