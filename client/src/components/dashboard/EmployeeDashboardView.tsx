import { useQuery } from "@tanstack/react-query";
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
  RefreshCw,
  Sparkles,
  Trophy,
  User,
  Zap,
  Star,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { fetcher } from "@/services/api";

interface RecognitionStats {
  totalPoints: number;
  receivedCount: number;
  givenCount: number;
  rank: number | null;
  rankedEmployeeCount: number;
  tier: string;
  nextTier: string | null;
  nextTierPoints: number;
  progressToNextTier: number;
  badges: Array<{
    id: string;
    badgeType: string;
    title: string;
    description: string;
    awardedAt: string;
  }>;
}

interface LearningItem {
  id: string;
  title: string;
  description: string | null;
  category: string;
  duration: string;
  level: string;
  instructor: string | null;
  thumbnailUrl: string | null;
  status: string;
  enrollment: {
    id: string;
    progress: number;
    completed: boolean;
  } | null;
  enrolledAt?: string;
  certificate?: {
    id: string;
    url: string | null;
  } | null;
}

interface SurveyItem {
  id: string;
  title: string;
  description: string | null;
  anonymous: boolean;
  status: string;
  targetDepartment: string | null;
  closesAt: string;
  createdAt: string;
  participated?: boolean;
  responseCount: number;
}

interface CareerPlanResponse {
  data: {
    id: string;
    targetRole: string;
    targetQuarter: string;
    currentFocusTitle: string;
    currentFocusProgress: number;
    readinessScore: number;
    estimatedPromotion: string | null;
    metrics?: {
      avgGoalProgress: number;
      avgTrainingProgress: number;
      avgReviewScore: number;
      totalGoals: number;
      completedGoals: number;
      totalTrainings: number;
      completedTrainings: number;
    };
  } | null;
}

interface ProfileKpisResponse {
  role: string;
  kpis: {
    trainingCompletion: number;
    certificateCount: number;
    recognitionScore: number;
    goalProgress: number;
    goalCount: number;
  };
}

export function EmployeeDashboardView() {
  const { user } = useAuth();
  const navigate = useNavigate();

  // 1. Recognition stats (points, badges)
  const {
    data: recStats,
    isLoading: isRecLoading,
  } = useQuery<RecognitionStats>({
    queryKey: ["recognition-my-stats"],
    queryFn: () => fetcher<RecognitionStats>("/recognition/my-stats"),
    staleTime: 30_000,
  });

  // 2. My Learning enrollments
  const {
    data: learningData,
    isLoading: isLearningLoading,
  } = useQuery<{ data: LearningItem[] }>({
    queryKey: ["learning-me"],
    queryFn: () => fetcher<{ data: LearningItem[] }>("/learning/me"),
    staleTime: 30_000,
  });

  // 3. Surveys available to me
  const {
    data: surveysData,
    isLoading: isSurveysLoading,
  } = useQuery<{ data: SurveyItem[] }>({
    queryKey: ["surveys-list"],
    queryFn: () => fetcher<{ data: SurveyItem[] }>("/surveys"),
    staleTime: 30_000,
  });

  // 4. Career development plan
  const {
    data: careerData,
    isLoading: isCareerLoading,
  } = useQuery<CareerPlanResponse>({
    queryKey: ["career-dev-plan"],
    queryFn: () => fetcher<CareerPlanResponse>("/career/development-plan"),
    staleTime: 60_000,
  });

  // 5. Profile KPIs
  const {
    data: profileKpisData,
    isLoading: isKpisLoading,
  } = useQuery<ProfileKpisResponse>({
    queryKey: ["profile-kpis"],
    queryFn: () => fetcher<ProfileKpisResponse>("/profile/kpis"),
    staleTime: 30_000,
  });

  const enrollments = learningData?.data ?? [];
  const activeCourses = enrollments.filter((item) => item.enrollment && !item.enrollment.completed);
  const completedCourses = enrollments.filter((item) => item.enrollment && item.enrollment.completed);

  const surveys = surveysData?.data ?? [];
  const pendingSurveys = surveys.filter((s) => !s.participated);

  const badges = recStats?.badges ?? [];
  const totalPoints = recStats?.totalPoints ?? 0;
  const careerPlan = careerData?.data;

  return (
    <div className="max-w-[1280px] mx-auto space-y-6 pb-12">
      {/* 1. Welcome Card & Personal Profile Header */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-[#5B4600] text-white rounded-3xl p-6 sm:p-8 shadow-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div className="flex items-center gap-4">
          <img
            src={user?.avatar ?? "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&q=80"}
            alt={user?.name ?? "Employee"}
            className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover ring-4 ring-[#C9A227]/40 shadow-md shrink-0"
          />
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-[#C9A227]/20 text-[#C9A227] border border-[#C9A227]/30 text-[10px] font-extrabold uppercase">
                {user?.department ?? "Hospitality"}
              </span>
              <span className="text-xs text-amber-300 font-semibold">
                ✨ {isRecLoading ? "Loading points…" : `${totalPoints} Recognition Points`}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white mt-1">
              Welcome back, {user?.name?.split(" ")[0] ?? "Team Member"}!
            </h1>
            <p className="text-xs sm:text-sm text-gray-300 mt-0.5">
              {user?.title ?? "Hospitality Professional"} • Hotel Story Le Carrousel
            </p>
          </div>
        </div>

        {/* Employee Quick Actions Bar */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={() => navigate("/app/training")}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#C9A227] hover:bg-[#b08e20] text-gray-950 font-bold text-xs transition-all shadow-md"
          >
            <GraduationCap className="w-3.5 h-3.5" />
            My Training
          </button>
          <button
            onClick={() => navigate("/app/surveys")}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs transition-all border border-white/10"
          >
            <BookOpen className="w-3.5 h-3.5 text-amber-300" />
            Surveys ({pendingSurveys.length})
          </button>
          <button
            onClick={() => navigate("/app/career")}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs transition-all border border-white/10"
          >
            <BriefcaseBusiness className="w-3.5 h-3.5 text-amber-300" />
            Career Plan
          </button>
          <button
            onClick={() => navigate("/app/ai-assistant")}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs transition-all border border-white/10"
          >
            <Bot className="w-3.5 h-3.5 text-amber-300" />
            Ask AI
          </button>
        </div>
      </div>

      {/* Row 2: Active Learning & Career Readiness */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* My Enrolled Trainings */}
        <div className="lg:col-span-7 bg-white rounded-2xl p-6 border border-gray-100 shadow-sm space-y-4">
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

          {isLearningLoading ? (
            <div className="py-8 text-center text-xs text-gray-400 animate-pulse">Loading enrolled courses…</div>
          ) : activeCourses.length > 0 ? (
            <div className="space-y-3">
              {activeCourses.map((course) => (
                <div
                  key={course.id}
                  className="p-4 rounded-xl border border-gray-100 bg-gray-50/70 hover:bg-gray-50 transition-colors flex flex-col sm:flex-row justify-between sm:items-center gap-4"
                >
                  <div className="min-w-0">
                    <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-700 font-bold text-[10px] uppercase">
                      {course.category}
                    </span>
                    <p className="font-bold text-gray-900 text-sm mt-1">{course.title}</p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {course.duration} • {course.level} Level
                    </p>
                    <div className="w-48 h-1.5 rounded-full bg-gray-200 mt-2 overflow-hidden">
                      <div
                        className="h-full bg-[#C9A227] rounded-full"
                        style={{ width: `${course.enrollment?.progress ?? 0}%` }}
                      />
                    </div>
                  </div>
                  <button
                    onClick={() => navigate(`/app/training/${course.id}`)}
                    className="px-4 py-2 rounded-xl bg-gray-900 hover:bg-gray-800 text-white font-bold text-xs transition-colors shrink-0 flex items-center justify-center gap-1.5"
                  >
                    <Play className="w-3.5 h-3.5 fill-current text-[#C9A227]" />
                    Resume ({course.enrollment?.progress ?? 0}%)
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-8 text-center rounded-xl bg-gray-50 border border-dashed border-gray-200">
              <p className="text-sm font-semibold text-gray-600">No active in-progress courses.</p>
              <p className="text-xs text-gray-400 mt-1">Explore our academy courses to begin learning.</p>
              <button
                onClick={() => navigate("/app/training")}
                className="mt-3 px-3 py-1.5 rounded-lg bg-[#C9A227] text-gray-900 font-bold text-xs inline-flex items-center gap-1"
              >
                Browse Academy Catalog
              </button>
            </div>
          )}
        </div>

        {/* My Career Development */}
        <div className="lg:col-span-5 bg-white rounded-2xl p-6 border border-gray-100 shadow-sm space-y-4">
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

          {isCareerLoading ? (
            <div className="py-8 text-center text-xs text-gray-400 animate-pulse">Loading career roadmap…</div>
          ) : careerPlan ? (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-indigo-50/50 border border-indigo-100 space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-bold text-indigo-950">Target: {careerPlan.targetRole}</span>
                  <span className="font-extrabold text-indigo-700">{careerPlan.readinessScore}% Ready</span>
                </div>
                <div className="w-full h-2 rounded-full bg-indigo-200 overflow-hidden">
                  <div
                    className="h-full bg-indigo-600 rounded-full"
                    style={{ width: `${careerPlan.readinessScore}%` }}
                  />
                </div>
                <div className="flex justify-between text-[11px] text-indigo-700 font-medium pt-1">
                  <span>Current Focus: {careerPlan.currentFocusTitle}</span>
                  {careerPlan.estimatedPromotion && (
                    <span>Est: {careerPlan.estimatedPromotion}</span>
                  )}
                </div>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between text-gray-600">
                  <span>Training Completion:</span>
                  <span className="font-bold text-gray-900">
                    {profileKpisData?.kpis.trainingCompletion ?? 0}%
                  </span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>Completed Certificates:</span>
                  <span className="font-bold text-gray-900">
                    {profileKpisData?.kpis.certificateCount ?? completedCourses.length}
                  </span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>Active Goals:</span>
                  <span className="font-bold text-gray-900">
                    {profileKpisData?.kpis.goalCount ?? 0}
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-8 text-center rounded-xl bg-gray-50 border border-dashed border-gray-200">
              <p className="text-sm font-semibold text-gray-600">Career development plan unassigned.</p>
              <p className="text-xs text-gray-400 mt-1">Review internal mobility pathways or set goals.</p>
              <button
                onClick={() => navigate("/app/career")}
                className="mt-3 px-3 py-1.5 rounded-lg bg-indigo-600 text-white font-bold text-xs inline-flex items-center gap-1"
              >
                View Career Pathways
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Row 3: Badges, Surveys & AI Quick Launcher */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Badges & Recognitions */}
        <div className="lg:col-span-4 bg-white rounded-2xl p-6 border border-gray-100 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-gray-100 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center">
                <Trophy className="w-4 h-4" />
              </div>
              <h3 className="font-bold text-gray-900 text-base">Earned Badges</h3>
            </div>
            <button onClick={() => navigate("/app/recognition")} className="text-xs text-[#C9A227] hover:underline font-semibold">
              Recognition Hub →
            </button>
          </div>

          {isRecLoading ? (
            <div className="py-6 text-center text-xs text-gray-400 animate-pulse">Loading badges…</div>
          ) : badges.length > 0 ? (
            <div className="space-y-3 text-xs">
              {badges.map((badge) => (
                <div
                  key={badge.id}
                  className="p-3 rounded-xl border border-gray-100 bg-amber-50/40 flex items-center justify-between"
                >
                  <div className="flex items-center gap-2.5">
                    <Star className="w-5 h-5 text-amber-500 fill-amber-400 shrink-0" />
                    <div>
                      <p className="font-bold text-gray-900">{badge.title}</p>
                      <p className="text-gray-500 text-[11px]">{badge.description}</p>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded">
                    Earned
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-6 text-center rounded-xl bg-gray-50 border border-dashed border-gray-200">
              <p className="text-xs font-semibold text-gray-600">No badges awarded yet.</p>
              <p className="text-[11px] text-gray-400 mt-0.5">Send and receive recognitions to unlock badges.</p>
              <button
                onClick={() => navigate("/app/recognition")}
                className="mt-2 text-xs text-[#C9A227] font-bold hover:underline"
              >
                Give a recognition
              </button>
            </div>
          )}
        </div>

        {/* Assigned Surveys */}
        <div className="lg:col-span-5 bg-white rounded-2xl p-6 border border-gray-100 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-gray-100 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center">
                <BookOpen className="w-4 h-4" />
              </div>
              <h3 className="font-bold text-gray-900 text-base">Assigned Surveys</h3>
            </div>
            <button onClick={() => navigate("/app/surveys")} className="text-xs text-blue-600 hover:underline font-semibold">
              All Surveys →
            </button>
          </div>

          {isSurveysLoading ? (
            <div className="py-6 text-center text-xs text-gray-400 animate-pulse">Loading surveys…</div>
          ) : pendingSurveys.length > 0 ? (
            <div className="space-y-3">
              {pendingSurveys.slice(0, 2).map((survey) => (
                <div
                  key={survey.id}
                  className="p-4 rounded-xl border border-blue-100 bg-blue-50/40 flex items-center justify-between"
                >
                  <div className="min-w-0 pr-3">
                    <p className="font-bold text-blue-950 text-xs truncate">{survey.title}</p>
                    <p className="text-blue-700 text-[11px] mt-0.5">
                      Closes {new Date(survey.closesAt).toLocaleDateString()} {survey.anonymous ? "• Anonymous" : ""}
                    </p>
                  </div>
                  <button
                    onClick={() => navigate(`/app/surveys/${survey.id}`)}
                    className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition-colors shrink-0"
                  >
                    Start Survey
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-6 text-center rounded-xl bg-gray-50 border border-dashed border-gray-200">
              <p className="text-xs font-semibold text-gray-600">All current surveys completed.</p>
              <p className="text-[11px] text-gray-400 mt-0.5">You have answered all active questionnaires.</p>
            </div>
          )}

          <div className="pt-1">
            <button
              onClick={() => navigate("/app/news")}
              className="w-full py-2 rounded-xl border border-gray-200 text-xs font-bold text-gray-700 hover:bg-gray-50 transition-colors flex items-center justify-center gap-2"
            >
              <Newspaper className="w-4 h-4 text-gray-500" />
              Company Updates & News
            </button>
          </div>
        </div>

        {/* AI Assistant Launcher */}
        <div className="lg:col-span-3 bg-gradient-to-br from-gray-900 to-slate-800 text-white rounded-2xl p-6 shadow-md flex flex-col justify-between space-y-4">
          <div>
            <div className="w-8 h-8 rounded-lg bg-[#C9A227]/20 text-[#C9A227] flex items-center justify-center mb-3">
              <Bot className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-white text-base">Story Assistant</h3>
            <p className="text-xs text-gray-300 mt-1">
              Ask about hotel policies, benefits, training schedules, or career growth pathways.
            </p>
          </div>

          <button
            onClick={() => navigate("/app/ai-assistant")}
            className="w-full py-2.5 rounded-xl bg-[#C9A227] hover:bg-[#b08e20] text-gray-950 font-bold text-xs transition-colors flex items-center justify-center gap-2"
          >
            <Sparkles className="w-4 h-4 fill-current" />
            Open Assistant
          </button>
        </div>
      </div>
    </div>
  );
}
