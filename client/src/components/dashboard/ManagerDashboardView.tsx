import { useState } from "react";
import {
  Award,
  Calendar,
  CheckCircle2,
  Clock,
  GraduationCap,
  MessageSquare,
  Plus,
  Send,
  Sparkles,
  TrendingUp,
  UserCheck,
  Users,
  Building2,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";

export function ManagerDashboardView() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [selectedMember, setSelectedMember] = useState<string | null>(null);

  // Mock team members for Rooms / Department Manager
  const teamMembers = [
    { id: "emp-002", name: "Alae Chebir", title: "Accounts Specialist", status: "On Shift", progress: 74, satisfaction: 86, risk: "Low", avatar: "https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?auto=format&fit=crop&w=120&q=80" },
    { id: "emp-003", name: "Rehab Waaziz", title: "Front Desk Agent", status: "On Shift", progress: 79, satisfaction: 82, risk: "Low", avatar: "https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=120&q=80" },
    { id: "emp-004", name: "Sahat Mouhammed", title: "Chef de Partie", status: "Available", progress: 72, satisfaction: 79, risk: "Medium", avatar: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=120&q=80" },
    { id: "emp-007", name: "Bassma Elmekkaoui", title: "Housekeeping Coordinator", status: "On Shift", progress: 83, satisfaction: 87, risk: "Low", avatar: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=120&q=80" },
    { id: "emp-008", name: "Omar El Haddad", title: "Housekeeping Supervisor", status: "Out of Office", progress: 75, satisfaction: 83, risk: "Medium", avatar: "https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=120&q=80" }
  ];

  return (
    <div className="max-w-[1280px] mx-auto space-y-6 pb-12">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-amber-950 via-stone-900 to-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-6 border border-amber-900/30">
        <div>
          <span className="px-3 py-1 rounded-full bg-[#C9A227]/20 text-[#C9A227] border border-[#C9A227]/30 text-[10px] font-bold uppercase tracking-wider inline-flex items-center gap-1">
            <Building2 className="w-3.5 h-3.5" /> Department Manager Command
          </span>
          <h1 className="text-3xl font-bold tracking-tight mt-2">
            Rooms Team Operations, {user?.name?.split(" ")[0] ?? "Redoine"}
          </h1>
          <p className="text-sm text-gray-300 mt-1 max-w-xl">
            Monitor direct report shift status, track training progress, clear pending approvals, and boost team morale.
          </p>
        </div>

        {/* Manager Quick Actions Bar (All 3 Specified Quick Actions) */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={() => navigate("/app/recognition")}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#C9A227] hover:bg-[#b08e20] text-gray-950 font-bold text-xs transition-all shadow-md"
          >
            <Award className="w-3.5 h-3.5" />
            Recognize Employee
          </button>
          <button
            onClick={() => navigate("/app/training")}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs transition-all border border-white/10"
          >
            <GraduationCap className="w-3.5 h-3.5 text-amber-300" />
            Assign Training
          </button>
          <button
            onClick={() => navigate("/app/employees")}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs transition-all border border-white/10"
          >
            <CheckCircle2 className="w-3.5 h-3.5 text-amber-300" />
            Approve Requests
          </button>
        </div>
      </div>

      {/* 4 Manager KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Team Members */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-2xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Team Members</p>
          <div className="flex items-baseline justify-between mt-2">
            <p className="text-3xl font-extrabold text-gray-900">9</p>
            <span className="text-xs font-semibold text-emerald-600">Rooms Dept</span>
          </div>
          <p className="text-[11px] text-gray-400 mt-2">5 direct reports active today</p>
        </div>

        {/* Team Performance */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-2xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Team Performance</p>
          <div className="flex items-baseline justify-between mt-2">
            <p className="text-3xl font-extrabold text-[#755b00]">4.7 <span className="text-sm font-normal text-gray-400">/ 5.0</span></p>
            <span className="text-xs font-bold text-emerald-600">+0.3 this quarter</span>
          </div>
          <p className="text-[11px] text-gray-400 mt-2">94.2% guest satisfaction rating</p>
        </div>

        {/* Team Training Progress */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-2xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Team Training Progress</p>
          <div className="flex items-baseline justify-between mt-2">
            <p className="text-3xl font-extrabold text-gray-900">81%</p>
            <span className="text-xs font-bold text-blue-600">On Track</span>
          </div>
          <p className="text-[11px] text-gray-400 mt-2">14 active courses in progress</p>
        </div>

        {/* Pending Tasks */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-2xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Pending Approvals</p>
          <div className="flex items-baseline justify-between mt-2">
            <p className="text-3xl font-extrabold text-amber-600">4</p>
            <span className="text-xs font-semibold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-md">Action needed</span>
          </div>
          <p className="text-[11px] text-gray-400 mt-2">2 course approvals, 2 1-on-1s</p>
        </div>
      </div>

      {/* Row 2: Team Members Shift Readiness Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Team Status Grid */}
        <div className="lg:col-span-8 bg-white rounded-2xl p-6 border border-gray-100 shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-gray-100 pb-3">
            <div>
              <h3 className="font-bold text-gray-900 text-base">Direct Reports Readiness & Status</h3>
              <p className="text-xs text-gray-400 mt-0.5">Real-time team shift and learning progress tracking</p>
            </div>
            <button onClick={() => navigate("/app/employees")} className="text-xs text-[#C9A227] hover:underline font-semibold">
              View All Team →
            </button>
          </div>

          <div className="divide-y divide-gray-100">
            {teamMembers.map((member) => (
              <div key={member.id} className="py-3 flex items-center justify-between gap-4 hover:bg-gray-50/50 p-2 rounded-xl transition-colors">
                <div className="flex items-center gap-3 min-w-0">
                  <img src={member.avatar} alt={member.name} className="w-10 h-10 rounded-full object-cover shrink-0" />
                  <div className="min-w-0">
                    <p className="font-bold text-gray-900 text-xs truncate">{member.name}</p>
                    <p className="text-[11px] text-gray-400 truncate">{member.title}</p>
                  </div>
                </div>

                {/* Shift status pill */}
                <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                  member.status === "On Shift" ? "bg-emerald-100 text-emerald-800" :
                  member.status === "Available" ? "bg-blue-100 text-blue-800" : "bg-gray-100 text-gray-600"
                }`}>
                  {member.status}
                </span>

                {/* Training progress */}
                <div className="hidden sm:block w-32">
                  <div className="flex justify-between text-[10px] font-semibold text-gray-500 mb-1">
                    <span>Learning</span>
                    <span>{member.progress}%</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-gray-100 overflow-hidden">
                    <div className="h-full bg-[#C9A227] rounded-full" style={{ width: `${member.progress}%` }} />
                  </div>
                </div>

                {/* Quick Recognize */}
                <button
                  onClick={() => navigate("/app/recognition")}
                  className="px-3 py-1.5 rounded-lg border border-amber-200 text-amber-800 bg-amber-50 hover:bg-amber-100 text-xs font-semibold transition-colors shrink-0 flex items-center gap-1"
                >
                  <Award className="w-3.5 h-3.5" />
                  Recognize
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Pending Manager Tasks & Upcoming Shift Huddles */}
        <div className="lg:col-span-4 space-y-6">
          {/* Pending Tasks */}
          <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-2xs space-y-4">
            <h3 className="font-bold text-gray-900 text-base flex items-center gap-2">
              <Clock className="w-5 h-5 text-amber-600" />
              Pending Manager Tasks
            </h3>

            <div className="space-y-2.5 text-xs">
              <div className="p-3 rounded-xl border border-amber-100 bg-amber-50/50 flex items-center justify-between">
                <div>
                  <p className="font-bold text-amber-950">Promotions Review</p>
                  <p className="text-amber-700 text-[11px]">Rehab Waaziz → Supervisor</p>
                </div>
                <button className="px-2.5 py-1 rounded-lg bg-amber-600 text-white font-bold text-[10px]">Review</button>
              </div>

              <div className="p-3 rounded-xl border border-gray-100 bg-gray-50 flex items-center justify-between">
                <div>
                  <p className="font-bold text-gray-900">Course Approval</p>
                  <p className="text-gray-500 text-[11px]">Sahat • VIP Recovery</p>
                </div>
                <button className="px-2.5 py-1 rounded-lg bg-gray-900 text-white font-bold text-[10px]">Approve</button>
              </div>
            </div>
          </div>

          {/* Shift Meetings */}
          <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-2xs space-y-4">
            <h3 className="font-bold text-gray-900 text-base flex items-center gap-2">
              <Calendar className="w-5 h-5 text-blue-600" />
              Shift Briefings
            </h3>

            <div className="space-y-2.5 text-xs">
              <div className="p-3 rounded-xl border border-blue-100 bg-blue-50/40">
                <p className="font-bold text-blue-950">Daily Rooms Shift Huddle</p>
                <p className="text-blue-700 text-[11px] mt-0.5">Today at 14:30 • Le Carrousel Lounge</p>
              </div>
              <div className="p-3 rounded-xl border border-gray-100 bg-gray-50">
                <p className="font-bold text-gray-900">1-on-1 Coaching with Bassma</p>
                <p className="text-gray-500 text-[11px] mt-0.5">Tomorrow at 10:00 • Office 2B</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
