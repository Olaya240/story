import { useState } from "react";
import {
  Award,
  BookOpen,
  Calendar,
  ChevronRight,
  FileText,
  GraduationCap,
  HeartHandshake,
  MessageSquare,
  Newspaper,
  Plus,
  Smile,
  Sparkles,
  TrendingUp,
  UserPlus,
  Users,
  Crown,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { ActiveTrainingsDonut, SatisfactionGauge } from "@/components/charts/Charts";
import { useAuth } from "@/contexts/AuthContext";

export function HrManagerDashboardView() {
  const { user } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="max-w-[1280px] mx-auto space-y-6 pb-12">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-[#4b3a00] text-white rounded-3xl p-6 sm:p-8 shadow-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <span className="px-3 py-1 rounded-full bg-[#C9A227]/20 text-[#C9A227] border border-[#C9A227]/30 text-[10px] font-bold uppercase tracking-wider inline-flex items-center gap-1">
            <Crown className="w-3.5 h-3.5" /> People & Culture Workspace
          </span>
          <h1 className="text-3xl font-bold tracking-tight mt-2">
            HR Operations Overview, {user?.name?.split(" ")[0] ?? "Sophia"}
          </h1>
          <p className="text-sm text-gray-300 mt-1 max-w-xl">
            Track global workforce health, employee engagement pulse, active learning compliance, and recognition activity.
          </p>
        </div>

        {/* HR Quick Actions Bar (All 5 Specified Quick Actions) */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={() => navigate("/app/employees")}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#C9A227] hover:bg-[#b08e20] text-gray-950 font-bold text-xs transition-all shadow-sm"
          >
            <UserPlus className="w-3.5 h-3.5" />
            Add Employee
          </button>
          <button
            onClick={() => navigate("/app/surveys")}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs transition-all border border-white/10"
          >
            <FileText className="w-3.5 h-3.5 text-amber-300" />
            Create Survey
          </button>
          <button
            onClick={() => navigate("/app/news")}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs transition-all border border-white/10"
          >
            <Newspaper className="w-3.5 h-3.5 text-amber-300" />
            Publish News
          </button>
          <button
            onClick={() => navigate("/app/training")}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs transition-all border border-white/10"
          >
            <GraduationCap className="w-3.5 h-3.5 text-amber-300" />
            Create Training
          </button>
          <button
            onClick={() => navigate("/app/analytics")}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs transition-all border border-white/10"
          >
            <TrendingUp className="w-3.5 h-3.5 text-amber-300" />
            Generate Report
          </button>
        </div>
      </div>

      {/* 4 Core HR KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Employees */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-2xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Total Employees</p>
          <div className="flex items-baseline justify-between mt-2">
            <p className="text-3xl font-extrabold text-gray-900">1,482</p>
            <span className="text-xs font-bold text-emerald-600 flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5" /> +4.2%
            </span>
          </div>
          <p className="text-[11px] text-gray-400 mt-2">12 global properties</p>
        </div>

        {/* New Employees */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-2xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">New Hires (This Month)</p>
          <div className="flex items-baseline justify-between mt-2">
            <p className="text-3xl font-extrabold text-gray-900">12</p>
            <span className="text-xs font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md">+3 this week</span>
          </div>
          <p className="text-[11px] text-gray-400 mt-2">100% onboarded on schedule</p>
        </div>

        {/* Active Employees */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-2xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Active Employees</p>
          <div className="flex items-baseline justify-between mt-2">
            <p className="text-3xl font-extrabold text-gray-900">1,420</p>
            <span className="text-xs font-semibold text-emerald-600">95.8% active</span>
          </div>
          <p className="text-[11px] text-gray-400 mt-2">62 on scheduled leave</p>
        </div>

        {/* Satisfaction Score */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-2xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Satisfaction Score</p>
          <div className="flex items-baseline justify-between mt-2">
            <p className="text-3xl font-extrabold text-[#755b00]">4.8 <span className="text-sm font-normal text-gray-400">/ 5.0</span></p>
            <span className="text-xs font-bold text-amber-600">+0.5 vs Q2</span>
          </div>
          <p className="text-[11px] text-gray-400 mt-2">Based on June Pulse Survey</p>
        </div>
      </div>

      {/* Row 2: Training Donut + Survey Sentiment + Satisfaction Gauge */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Active Trainings Donut */}
        <div className="lg:col-span-4 bg-white rounded-2xl p-6 border border-gray-100 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-gray-900 text-base flex items-center gap-2">
                <GraduationCap className="w-5 h-5 text-[#C9A227]" />
                Active Trainings
              </h3>
              <button onClick={() => navigate("/app/training")} className="text-xs text-[#C9A227] hover:underline font-semibold">
                Catalog →
              </button>
            </div>
            <div className="flex items-center justify-around py-4">
              <ActiveTrainingsDonut percent={84} sessions={126} />
              <div>
                <p className="text-3xl font-extrabold text-gray-900">84%</p>
                <p className="text-xs text-gray-400 mt-0.5">126 sessions active</p>
                <p className="text-[11px] font-semibold text-emerald-600 mt-2">✓ Mandatory compliance 91%</p>
              </div>
            </div>
          </div>
          <button
            onClick={() => navigate("/app/training")}
            className="w-full py-2 rounded-xl border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
          >
            Manage Course Assignments
          </button>
        </div>

        {/* Survey Results & Participation */}
        <div className="lg:col-span-5 bg-white rounded-2xl p-6 border border-gray-100 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-gray-900 text-base flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-indigo-600" />
                Latest Survey Pulse
              </h3>
              <button onClick={() => navigate("/app/surveys")} className="text-xs text-indigo-600 hover:underline font-semibold">
                View All →
              </button>
            </div>

            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-indigo-50/50 border border-indigo-100">
                <div className="flex justify-between items-center mb-1.5">
                  <span className="text-xs font-bold text-indigo-950">June Employee Pulse</span>
                  <span className="text-xs font-extrabold text-indigo-700">84% Participation</span>
                </div>
                <div className="w-full h-2 rounded-full bg-indigo-100 overflow-hidden">
                  <div className="h-full bg-indigo-600 rounded-full" style={{ width: "84%" }} />
                </div>
                <div className="flex justify-between text-[11px] text-indigo-700 mt-2 font-medium">
                  <span>428 Responses</span>
                  <span>Overall Score: 88/100</span>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs p-3 rounded-xl border border-gray-100 bg-gray-50/60">
                <span className="text-gray-600 font-medium">Manager Support Index</span>
                <span className="font-bold text-gray-900">73% participation • Score 82</span>
              </div>
            </div>
          </div>

          <button
            onClick={() => navigate("/app/analytics")}
            className="w-full py-2 mt-4 rounded-xl border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
          >
            Open Sentiment Analytics
          </button>
        </div>

        {/* Satisfaction Score Radial */}
        <div className="lg:col-span-3 bg-white rounded-2xl p-6 border border-gray-100 shadow-2xs flex flex-col items-center justify-center text-center">
          <Smile className="w-6 h-6 text-[#C9A227] mb-2" />
          <p className="text-xs font-bold uppercase tracking-wider text-gray-400">Satisfaction Score</p>
          <div className="my-3">
            <SatisfactionGauge score={4.8} max={5.0} />
          </div>
          <p className="text-2xl font-extrabold text-gray-900">4.8 <span className="text-xs font-normal text-gray-400">/ 5.0</span></p>
          <p className="text-[11px] text-emerald-600 font-semibold mt-1">Top 5% Hospitality Benchmark</p>
        </div>
      </div>

      {/* Row 3: Recognition Activity Feed & Upcoming Trainings */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recognition Activity Stream */}
        <div className="lg:col-span-7 bg-white rounded-2xl p-6 border border-gray-100 shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-gray-100 pb-3">
            <h3 className="font-bold text-gray-900 text-base flex items-center gap-2">
              <Award className="w-5 h-5 text-amber-500" />
              Recognition Activity
            </h3>
            <button onClick={() => navigate("/app/recognition")} className="text-xs text-[#C9A227] hover:underline font-semibold">
              Recognition Wall →
            </button>
          </div>

          <div className="space-y-3">
            <div className="p-3.5 rounded-xl border border-gray-100 bg-amber-50/30 flex items-start gap-3">
              <div className="w-9 h-9 rounded-full bg-[#C9A227] text-white flex items-center justify-center font-bold text-xs shrink-0">
                RW
              </div>
              <div className="min-w-0 flex-1 text-xs">
                <p className="font-bold text-gray-900">Rehab Waaziz → Youssef El Ardi</p>
                <p className="text-gray-600 italic mt-0.5">"Transformed a delayed anniversary dinner into a memory guests called unforgettable."</p>
                <div className="mt-2 flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-md bg-[#FAF5E6] text-[#8B7319] font-bold text-[10px]">SERVICE STAR</span>
                  <span className="text-[10px] text-gray-400">+50 Points • 2h ago</span>
                </div>
              </div>
            </div>

            <div className="p-3.5 rounded-xl border border-gray-100 bg-amber-50/30 flex items-start gap-3">
              <div className="w-9 h-9 rounded-full bg-[#C9A227] text-white flex items-center justify-center font-bold text-xs shrink-0">
                RF
              </div>
              <div className="min-w-0 flex-1 text-xs">
                <p className="font-bold text-gray-900">Redoine El Fakir → Bassma Elmekkaoui</p>
                <p className="text-gray-600 italic mt-0.5">"Built a calm onboarding rhythm for the new wellness team."</p>
                <div className="mt-2 flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-md bg-[#FAF5E6] text-[#8B7319] font-bold text-[10px]">MENTOR</span>
                  <span className="text-[10px] text-gray-400">+50 Points • 5h ago</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Upcoming Trainings & Internal News */}
        <div className="lg:col-span-5 bg-white rounded-2xl p-6 border border-gray-100 shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-gray-100 pb-3">
            <h3 className="font-bold text-gray-900 text-base flex items-center gap-2">
              <Calendar className="w-5 h-5 text-blue-600" />
              Upcoming Learning Workshops
            </h3>
          </div>

          <div className="space-y-3 text-xs">
            <div className="p-3 rounded-xl border border-gray-100 bg-gray-50 flex items-center justify-between">
              <div>
                <p className="font-bold text-gray-900">Manager Coaching Studio</p>
                <p className="text-gray-400 text-[11px] mt-0.5">Thursday, 14:00 • 3h 30m</p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-blue-100 text-blue-700 font-semibold text-[10px]">18 Enrolled</span>
            </div>

            <div className="p-3 rounded-xl border border-gray-100 bg-gray-50 flex items-center justify-between">
              <div>
                <p className="font-bold text-gray-900">Luxury Service Recovery</p>
                <p className="text-gray-400 text-[11px] mt-0.5">Friday, 10:00 • 2h 10m</p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-blue-100 text-blue-700 font-semibold text-[10px]">32 Enrolled</span>
            </div>
          </div>

          <div className="pt-2">
            <button
              onClick={() => navigate("/app/news")}
              className="w-full py-2.5 rounded-xl bg-gray-900 hover:bg-gray-800 text-white font-bold text-xs transition-colors flex items-center justify-center gap-2"
            >
              <Newspaper className="w-4 h-4 text-[#C9A227]" />
              Publish Corporate Announcement
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
