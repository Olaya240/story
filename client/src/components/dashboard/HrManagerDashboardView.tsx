import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  Award,
  BookOpen,
  Calendar,
  Crown,
  FileText,
  GraduationCap,
  HeartHandshake,
  MessageSquare,
  Newspaper,
  Plus,
  RefreshCw,
  Smile,
  Sparkles,
  TrendingUp,
  UserPlus,
  Users,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { ActiveTrainingsDonut, SatisfactionGauge } from "@/components/charts/Charts";
import { useAuth } from "@/contexts/AuthContext";
import { fetcher } from "@/services/api";

interface HrDashboardResponse {
  workforce: {
    totalEmployees: number;
    activeEmployees: number;
    newHiresThisMonth: number;
    averageSatisfaction: number | null;
    averageSatisfactionOutOfFive: number | null;
  };
  learning: {
    totalCourses: number;
    activeEnrollments: number;
    completedEnrollments: number;
    totalEnrollments: number;
    certificatesIssued: number;
    averageProgress: number | null;
    completionRate: number;
    featuredCourses: Array<{
      id: string;
      title: string;
      category: string;
      duration: string;
      enrolledCount: number;
    }>;
  };
  survey: {
    totalSurveys: number;
    activeSurveys: number;
    totalResponses: number;
    latestSurvey: {
      id: string;
      title: string;
      responseCount: number;
      participationRate: number | null;
    } | null;
  };
  recognition: {
    totalRecognitions: number;
    recentRecognitions: Array<{
      id: string;
      badge: string;
      category: string;
      message: string;
      points: number | null;
      sender: string;
      recipient: string;
      createdAt: string;
    }>;
  };
  performance: {
    pendingReviews: number;
    activeGoals: number;
    promotionsPending: number;
  };
}

export function HrManagerDashboardView() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const {
    data: hrData,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ["hr-dashboard"],
    queryFn: () => fetcher<HrDashboardResponse>("/dashboard/hr"),
  });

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
          <div className="lg:col-span-4 h-64 bg-gray-200 dark:bg-gray-800 rounded-2xl" />
          <div className="lg:col-span-5 h-64 bg-gray-200 dark:bg-gray-800 rounded-2xl" />
          <div className="lg:col-span-3 h-64 bg-gray-200 dark:bg-gray-800 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (isError || !hrData) {
    return (
      <div className="max-w-[1280px] mx-auto py-12">
        <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl p-6 text-center space-y-3">
          <AlertTriangle className="w-8 h-8 text-rose-600 mx-auto" />
          <h2 className="text-lg font-bold">Failed to load HR Dashboard</h2>
          <p className="text-xs text-rose-600">
            {error instanceof Error ? error.message : "Unable to fetch verified workforce telemetry."}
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

  const { workforce, learning, survey, recognition, performance } = hrData;
  const activePercent =
    workforce.totalEmployees > 0
      ? Math.round((workforce.activeEmployees / workforce.totalEmployees) * 100)
      : 0;

  return (
    <div className="max-w-[1280px] mx-auto space-y-6 pb-12">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-[#4b3a00] text-white rounded-3xl p-6 sm:p-8 shadow-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-3 py-1 rounded-full bg-[#C9A227]/20 text-[#C9A227] border border-[#C9A227]/30 text-[10px] font-bold uppercase tracking-wider inline-flex items-center gap-1">
              <Crown className="w-3.5 h-3.5" /> People & Culture Workspace
            </span>
            {isFetching && (
              <span className="text-[10px] text-gray-400 flex items-center gap-1">
                <RefreshCw className="w-3 h-3 animate-spin text-[#C9A227]" />
                Refreshing...
              </span>
            )}
          </div>
          <h1 className="text-3xl font-bold tracking-tight mt-2">
            HR Operations Overview, {user?.name?.split(" ")[0] ?? "Manager"}
          </h1>
          <p className="text-sm text-gray-300 mt-1 max-w-xl">
            Track workforce health, pulse survey engagement, learning compliance, and recognition activity.
          </p>
        </div>

        {/* HR Quick Actions Bar */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={() => navigate("/app/employees")}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#C9A227] hover:bg-[#b08e20] text-gray-950 font-bold text-xs transition-all shadow-sm"
          >
            <UserPlus className="w-3.5 h-3.5" />
            Employees
          </button>
          <button
            onClick={() => navigate("/app/surveys")}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs transition-all border border-white/10"
          >
            <FileText className="w-3.5 h-3.5 text-amber-300" />
            Surveys
          </button>
          <button
            onClick={() => navigate("/app/news")}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs transition-all border border-white/10"
          >
            <Newspaper className="w-3.5 h-3.5 text-amber-300" />
            News
          </button>
          <button
            onClick={() => navigate("/app/training")}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs transition-all border border-white/10"
          >
            <GraduationCap className="w-3.5 h-3.5 text-amber-300" />
            Training
          </button>
          <button
            onClick={() => navigate("/app/analytics")}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs transition-all border border-white/10"
          >
            <TrendingUp className="w-3.5 h-3.5 text-amber-300" />
            Analytics
          </button>
        </div>
      </div>

      {/* 4 Core HR KPI Cards — 100% Database-Backed */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Employees */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-2xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Total Employees</p>
          <div className="flex items-baseline justify-between mt-2">
            <p className="text-3xl font-extrabold text-gray-900">{workforce.totalEmployees.toLocaleString()}</p>
            <span className="text-xs font-semibold text-gray-500">Registered</span>
          </div>
          <p className="text-[11px] text-gray-400 mt-2">Active database headcount</p>
        </div>

        {/* New Hires (This Month) */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-2xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">New Hires (This Month)</p>
          <div className="flex items-baseline justify-between mt-2">
            <p className="text-3xl font-extrabold text-gray-900">{workforce.newHiresThisMonth.toLocaleString()}</p>
            <span className="text-xs font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md">
              Start date ≥ 1st
            </span>
          </div>
          <p className="text-[11px] text-gray-400 mt-2">Current monthly cohort</p>
        </div>

        {/* Active Employees */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-2xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Active Employees</p>
          <div className="flex items-baseline justify-between mt-2">
            <p className="text-3xl font-extrabold text-gray-900">{workforce.activeEmployees.toLocaleString()}</p>
            <span className="text-xs font-semibold text-emerald-600">{activePercent}% active</span>
          </div>
          <p className="text-[11px] text-gray-400 mt-2">
            {workforce.totalEmployees - workforce.activeEmployees} inactive status
          </p>
        </div>

        {/* Satisfaction Score */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-2xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Satisfaction Score</p>
          <div className="flex items-baseline justify-between mt-2">
            <p className="text-3xl font-extrabold text-[#755b00]">
              {workforce.averageSatisfactionOutOfFive !== null ? (
                <>
                  {workforce.averageSatisfactionOutOfFive}{" "}
                  <span className="text-sm font-normal text-gray-400">/ 5.0</span>
                </>
              ) : (
                <span className="text-xl text-gray-400">No score</span>
              )}
            </p>
          </div>
          <p className="text-[11px] text-gray-400 mt-2">
            {workforce.averageSatisfaction !== null
              ? `Average score: ${workforce.averageSatisfaction}%`
              : "No satisfaction survey entries"}
          </p>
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
                Training Progress
              </h3>
              <button
                onClick={() => navigate("/app/training")}
                className="text-xs text-[#C9A227] hover:underline font-semibold"
              >
                Catalog →
              </button>
            </div>
            <div className="flex items-center justify-around py-4">
              <ActiveTrainingsDonut percent={learning.completionRate} />
              <div>
                <p className="text-3xl font-extrabold text-gray-900">{learning.completionRate}%</p>
                <p className="text-xs text-gray-500 mt-0.5 font-medium">
                  {learning.activeEnrollments} active • {learning.completedEnrollments} completed
                </p>
                <p className="text-[11px] font-semibold text-emerald-600 mt-2">
                  {learning.certificatesIssued} certificates issued
                </p>
              </div>
            </div>
          </div>
          <button
            onClick={() => navigate("/app/training")}
            className="w-full py-2 rounded-xl border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
          >
            Manage Course Catalog ({learning.totalCourses} courses)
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
              <button
                onClick={() => navigate("/app/surveys")}
                className="text-xs text-indigo-600 hover:underline font-semibold"
              >
                View All →
              </button>
            </div>

            {survey.latestSurvey ? (
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-indigo-50/50 border border-indigo-100">
                  <div className="flex justify-between items-center mb-1.5">
                    <span className="text-xs font-bold text-indigo-950 truncate max-w-[200px]">
                      {survey.latestSurvey.title}
                    </span>
                    <span className="text-xs font-extrabold text-indigo-700">
                      {survey.latestSurvey.participationRate !== null
                        ? `${survey.latestSurvey.participationRate}% Participation`
                        : "Active"}
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-indigo-100 overflow-hidden">
                    <div
                      className="h-full bg-indigo-600 rounded-full transition-all"
                      style={{ width: `${survey.latestSurvey.participationRate || 0}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[11px] text-indigo-700 mt-2 font-medium">
                    <span>{survey.latestSurvey.responseCount} Responses</span>
                    <span>{survey.totalResponses} Total System Responses</span>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs p-3 rounded-xl border border-gray-100 bg-gray-50/60">
                  <span className="text-gray-600 font-medium">Survey Program Overview</span>
                  <span className="font-bold text-gray-900">
                    {survey.totalSurveys} surveys • {survey.activeSurveys} published
                  </span>
                </div>
              </div>
            ) : (
              <div className="p-6 rounded-xl bg-gray-50 border border-gray-100 text-center space-y-2 my-auto">
                <BookOpen className="w-6 h-6 text-gray-400 mx-auto" />
                <p className="text-xs font-bold text-gray-700">No active survey pulse recorded</p>
                <p className="text-[11px] text-gray-400">
                  Create a survey to gather pulse feedback and track participation rates.
                </p>
              </div>
            )}
          </div>

          <button
            onClick={() => navigate("/app/surveys")}
            className="w-full py-2 mt-4 rounded-xl border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
          >
            Open Survey Management
          </button>
        </div>

        {/* Satisfaction Score Radial */}
        <div className="lg:col-span-3 bg-white rounded-2xl p-6 border border-gray-100 shadow-2xs flex flex-col items-center justify-center text-center">
          <Smile className="w-6 h-6 text-[#C9A227] mb-2" />
          <p className="text-xs font-bold uppercase tracking-wider text-gray-400">Satisfaction Index</p>
          <div className="my-3">
            <SatisfactionGauge
              score={workforce.averageSatisfactionOutOfFive ?? 0}
              max={5.0}
            />
          </div>
          <p className="text-2xl font-extrabold text-gray-900">
            {workforce.averageSatisfactionOutOfFive !== null ? (
              <>
                {workforce.averageSatisfactionOutOfFive}{" "}
                <span className="text-xs font-normal text-gray-400">/ 5.0</span>
              </>
            ) : (
              "N/A"
            )}
          </p>
          <p className="text-[11px] text-emerald-600 font-semibold mt-1">
            {workforce.averageSatisfaction !== null
              ? `Calculated from employee ratings (${workforce.averageSatisfaction}%)`
              : "No feedback ratings submitted"}
          </p>
        </div>
      </div>

      {/* Row 3: Recognition Activity Feed & Upcoming Courses */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recognition Activity Stream */}
        <div className="lg:col-span-7 bg-white rounded-2xl p-6 border border-gray-100 shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-gray-100 pb-3">
            <h3 className="font-bold text-gray-900 text-base flex items-center gap-2">
              <Award className="w-5 h-5 text-amber-500" />
              Recognition Activity ({recognition.totalRecognitions})
            </h3>
            <button
              onClick={() => navigate("/app/recognition")}
              className="text-xs text-[#C9A227] hover:underline font-semibold"
            >
              Recognition Wall →
            </button>
          </div>

          <div className="space-y-3">
            {recognition.recentRecognitions.map((r) => (
              <div
                key={r.id}
                className="p-3.5 rounded-xl border border-gray-100 bg-amber-50/30 flex items-start gap-3"
              >
                <div className="w-9 h-9 rounded-full bg-[#C9A227] text-white flex items-center justify-center font-bold text-xs shrink-0">
                  {r.sender.slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1 text-xs">
                  <p className="font-bold text-gray-900">
                    {r.sender} → {r.recipient}
                  </p>
                  <p className="text-gray-600 italic mt-0.5">"{r.message}"</p>
                  <div className="mt-2 flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-md bg-[#FAF5E6] text-[#8B7319] font-bold text-[10px]">
                      {r.badge}
                    </span>
                    <span className="text-[10px] text-gray-400">
                      {r.points ? `+${r.points} Points • ` : ""}
                      {new Date(r.createdAt).toLocaleDateString([], {
                        month: "short",
                        day: "numeric",
                      })}
                    </span>
                  </div>
                </div>
              </div>
            ))}
            {recognition.recentRecognitions.length === 0 && (
              <div className="text-center text-gray-500 py-8 text-xs">
                No recognitions posted yet. Be the first to recognize a colleague!
              </div>
            )}
          </div>
        </div>

        {/* Featured / Catalog Learning Courses */}
        <div className="lg:col-span-5 bg-white rounded-2xl p-6 border border-gray-100 shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-gray-100 pb-3">
            <h3 className="font-bold text-gray-900 text-base flex items-center gap-2">
              <Calendar className="w-5 h-5 text-blue-600" />
              Published Learning Courses
            </h3>
            <button
              onClick={() => navigate("/app/training")}
              className="text-xs text-blue-600 hover:underline font-semibold"
            >
              All Courses →
            </button>
          </div>

          <div className="space-y-3 text-xs">
            {learning.featuredCourses.map((course) => (
              <div
                key={course.id}
                className="p-3 rounded-xl border border-gray-100 bg-gray-50 flex items-center justify-between"
              >
                <div>
                  <p className="font-bold text-gray-900">{course.title}</p>
                  <p className="text-gray-400 text-[11px] mt-0.5">
                    {course.category} • {course.duration}
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-blue-100 text-blue-700 font-semibold text-[10px]">
                  {course.enrolledCount} Enrolled
                </span>
              </div>
            ))}
            {learning.featuredCourses.length === 0 && (
              <div className="text-center text-gray-500 py-8 text-xs">
                No courses published in catalog yet.
              </div>
            )}
          </div>

          <div className="pt-2 border-t border-gray-100 flex items-center justify-between text-xs text-gray-600">
            <span>Performance Reviews Pending:</span>
            <span className="font-bold text-gray-900">{performance.pendingReviews}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

