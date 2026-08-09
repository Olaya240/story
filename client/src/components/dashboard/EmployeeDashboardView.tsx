import { useState } from "react";
import {
  Award,
  BookOpen,
  Bot,
  BriefcaseBusiness,
  CheckCircle2,
  ChevronRight,
  Clock,
  GraduationCap,
  Heart,
  MessageSquare,
  Newspaper,
  Play,
  Sparkles,
  Trophy,
  User,
  Zap,
  Star,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";

export function EmployeeDashboardView() {
  const { user } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="max-w-[1280px] mx-auto space-y-6 pb-12">
      {/* 1. Welcome Card & Personal Profile Header */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-[#5B4600] text-white rounded-3xl p-6 sm:p-8 shadow-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div className="flex items-center gap-4">
          <img
            src={user?.avatar ?? "https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=256&q=80"}
            alt={user?.name ?? "User"}
            className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover ring-4 ring-[#C9A227]/40 shadow-md shrink-0"
          />
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-[#C9A227]/20 text-[#C9A227] border border-[#C9A227]/30 text-[10px] font-extrabold uppercase">
                {user?.department ?? "Guest Relations"}
              </span>
              <span className="text-xs text-amber-300 font-semibold">✨ 450 Recognition Points</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white mt-1">
              Welcome back, {user?.name?.split(" ")[0] ?? "Rehab"}!
            </h1>
            <p className="text-xs sm:text-sm text-gray-300 mt-0.5">
              {user?.title ?? "Front Desk Agent"} • Hotel Story Le Carrousel
            </p>
          </div>
        </div>

        {/* Employee Quick Actions Bar (All 4 Specified Quick Actions) */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={() => navigate("/app/training")}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#C9A227] hover:bg-[#b08e20] text-gray-950 font-bold text-xs transition-all shadow-md"
          >
            <GraduationCap className="w-3.5 h-3.5" />
            Continue Training
          </button>
          <button
            onClick={() => navigate("/app/surveys")}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs transition-all border border-white/10"
          >
            <BookOpen className="w-3.5 h-3.5 text-amber-300" />
            Complete Survey
          </button>
          <button
            onClick={() => navigate("/app/career")}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs transition-all border border-white/10"
          >
            <BriefcaseBusiness className="w-3.5 h-3.5 text-amber-300" />
            View Career Path
          </button>
          <button
            onClick={() => navigate("/app/ai-assistant")}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs transition-all border border-white/10"
          >
            <Bot className="w-3.5 h-3.5 text-amber-300" />
            Ask AI
          </button>
        </div>
      </div>

      {/* Row 2: My Active Trainings & My Career Readiness */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* My Enrolled Trainings */}
        <div className="lg:col-span-7 bg-white rounded-2xl p-6 border border-gray-100 shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-gray-100 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center">
                <GraduationCap className="w-4 h-4" />
              </div>
              <h3 className="font-bold text-gray-900 text-base">My Active Learning Courses</h3>
            </div>
            <button onClick={() => navigate("/app/training")} className="text-xs text-[#C9A227] hover:underline font-semibold">
              Course Catalog →
            </button>
          </div>

          <div className="space-y-4">
            {/* Course 1 */}
            <div className="p-4 rounded-xl border border-gray-100 bg-gray-50/70 hover:bg-gray-50 transition-colors flex flex-col sm:flex-row justify-between sm:items-center gap-4">
              <div className="min-w-0">
                <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-700 font-bold text-[10px] uppercase">
                  Service Excellence
                </span>
                <p className="font-bold text-gray-900 text-sm mt-1">Luxury Service Recovery</p>
                <p className="text-xs text-gray-400 mt-0.5">2h 10m • Advanced Level</p>
                <div className="w-48 h-1.5 rounded-full bg-gray-200 mt-2 overflow-hidden">
                  <div className="h-full bg-[#C9A227] rounded-full" style={{ width: "72%" }} />
                </div>
              </div>
              <button
                onClick={() => navigate("/app/training/mastering-vip")}
                className="px-4 py-2 rounded-xl bg-gray-900 hover:bg-gray-800 text-white font-bold text-xs transition-colors shrink-0 flex items-center justify-center gap-1.5"
              >
                <Play className="w-3.5 h-3.5 fill-current text-[#C9A227]" />
                Resume (72%)
              </button>
            </div>

            {/* Course 2 */}
            <div className="p-4 rounded-xl border border-gray-100 bg-gray-50/70 hover:bg-gray-50 transition-colors flex flex-col sm:flex-row justify-between sm:items-center gap-4">
              <div className="min-w-0">
                <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-700 font-bold text-[10px] uppercase">
                  Wellbeing
                </span>
                <p className="font-bold text-gray-900 text-sm mt-1">Wellbeing and Burnout Signals</p>
                <p className="text-xs text-gray-400 mt-0.5">1h 25m • Foundation Level</p>
                <div className="w-48 h-1.5 rounded-full bg-gray-200 mt-2 overflow-hidden">
                  <div className="h-full bg-emerald-600 rounded-full" style={{ width: "91%" }} />
                </div>
              </div>
              <button
                onClick={() => navigate("/app/training")}
                className="px-4 py-2 rounded-xl bg-gray-900 hover:bg-gray-800 text-white font-bold text-xs transition-colors shrink-0 flex items-center justify-center gap-1.5"
              >
                <Play className="w-3.5 h-3.5 fill-current text-emerald-400" />
                Resume (91%)
              </button>
            </div>
          </div>
        </div>

        {/* My Career Development & 90-Day Goals */}
        <div className="lg:col-span-5 bg-white rounded-2xl p-6 border border-gray-100 shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-gray-100 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center">
                <BriefcaseBusiness className="w-4 h-4" />
              </div>
              <h3 className="font-bold text-gray-900 text-base">Career Growth & Goals</h3>
            </div>
            <button onClick={() => navigate("/app/career")} className="text-xs text-indigo-600 hover:underline font-semibold">
              Roadmap →
            </button>
          </div>

          <div className="p-4 rounded-xl bg-indigo-50/50 border border-indigo-100 space-y-2">
            <div className="flex justify-between items-center text-xs">
              <span className="font-bold text-indigo-950">Next Role: Guest Relations Supervisor</span>
              <span className="font-extrabold text-indigo-700">78% Ready</span>
            </div>
            <div className="w-full h-2 rounded-full bg-indigo-200 overflow-hidden">
              <div className="h-full bg-indigo-600 rounded-full" style={{ width: "78%" }} />
            </div>
            <p className="text-[11px] text-indigo-700 font-medium pt-1">Target Completion: Q3 2026</p>
          </div>

          <div className="space-y-2 text-xs">
            <p className="font-bold text-gray-800 uppercase tracking-wider text-[10px]">Active Milestones</p>
            <div className="flex items-center gap-2 text-gray-700">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>Complete VIP Guest Check-In Choreography</span>
            </div>
            <div className="flex items-center gap-2 text-gray-700">
              <Clock className="w-4 h-4 text-amber-500 shrink-0" />
              <span>Shadow Room Service Supervisor for 10 shifts</span>
            </div>
          </div>
        </div>
      </div>

      {/* Row 3: My Certificates, Surveys to Answer & AI Assistant Launcher */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* My Certificates & Badges */}
        <div className="lg:col-span-4 bg-white rounded-2xl p-6 border border-gray-100 shadow-2xs space-y-4">
          <div className="flex items-center gap-2.5 border-b border-gray-100 pb-3">
            <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center">
              <Trophy className="w-4 h-4" />
            </div>
            <h3 className="font-bold text-gray-900 text-base">My Badges & Certificates</h3>
          </div>

          <div className="space-y-3 text-xs">
            <div className="p-3 rounded-xl border border-gray-100 bg-amber-50/40 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Star className="w-5 h-5 text-amber-500 fill-amber-400 shrink-0" />
                <div>
                  <p className="font-bold text-gray-900">Service Star Badge</p>
                  <p className="text-gray-400 text-[11px]">Awarded for VIP Guest Recovery</p>
                </div>
              </div>
              <span className="text-[10px] font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded">Verified</span>
            </div>

            <div className="p-3 rounded-xl border border-gray-100 bg-gray-50 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="text-xl">📜</span>
                <div>
                  <p className="font-bold text-gray-900">Luxury Reception Certificate</p>
                  <p className="text-gray-400 text-[11px]">Issued March 2026</p>
                </div>
              </div>
              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded">Completed</span>
            </div>
          </div>
        </div>

        {/* Surveys to Answer & News */}
        <div className="lg:col-span-5 bg-white rounded-2xl p-6 border border-gray-100 shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-gray-100 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center">
                <BookOpen className="w-4 h-4" />
              </div>
              <h3 className="font-bold text-gray-900 text-base">Surveys Needing My Response</h3>
            </div>
            <button onClick={() => navigate("/app/surveys")} className="text-xs text-blue-600 hover:underline font-semibold">
              All Surveys →
            </button>
          </div>

          <div className="p-4 rounded-xl border border-blue-100 bg-blue-50/40 flex items-center justify-between">
            <div>
              <p className="font-bold text-blue-950 text-xs">June Employee Pulse Survey</p>
              <p className="text-blue-700 text-[11px] mt-0.5">Takes 3 minutes • Anonymous feedback</p>
            </div>
            <button
              onClick={() => navigate("/app/surveys")}
              className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition-colors shrink-0"
            >
              Start Survey
            </button>
          </div>

          <div className="pt-1">
            <button
              onClick={() => navigate("/app/news")}
              className="w-full py-2.5 rounded-xl border border-gray-200 text-xs font-bold text-gray-700 hover:bg-gray-50 transition-colors flex items-center justify-center gap-2"
            >
              <Newspaper className="w-4 h-4 text-gray-500" />
              Read Latest Internal Company News
            </button>
          </div>
        </div>

        {/* AI Assistant Quick Launcher */}
        <div className="lg:col-span-3 bg-gradient-to-br from-gray-900 to-slate-800 text-white rounded-2xl p-6 shadow-md flex flex-col justify-between space-y-4">
          <div>
            <div className="w-8 h-8 rounded-lg bg-[#C9A227]/20 text-[#C9A227] flex items-center justify-center mb-3">
              <Bot className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-white text-base">AI Assistant</h3>
            <p className="text-xs text-gray-300 mt-1">
              Ask about hotel policies, benefits, training schedules, or career growth advice.
            </p>
          </div>

          <button
            onClick={() => navigate("/app/ai-assistant")}
            className="w-full py-2.5 rounded-xl bg-[#C9A227] hover:bg-[#b08e20] text-gray-950 font-bold text-xs transition-colors flex items-center justify-center gap-2"
          >
            <Sparkles className="w-4 h-4 fill-current" />
            Chat with AI Assistant
          </button>
        </div>
      </div>
    </div>
  );
}
