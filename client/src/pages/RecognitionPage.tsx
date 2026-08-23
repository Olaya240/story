import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Award,
  BarChart3,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  Flame,
  Heart,
  History,
  Info,
  Lightbulb,
  Lock,
  Plus,
  Search,
  Shield,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  TrendingUp,
  Trophy,
  User,
  Users,
  Utensils,
  X,
} from "lucide-react";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  PieChart,
  Pie,
} from "recharts";
import { toast } from "sonner";
import { api, fetcher } from "@/services/api";
import { useAuth } from "@/contexts/AuthContext";
import { recognitionCategories } from "@story/shared";

// ── Types ───────────────────────────────────────────────────────────────────

interface Person {
  id: string;
  name: string;
  title?: string;
  department: string;
  avatar: string | null;
  initials: string;
}

interface RecognitionItem {
  id: string;
  badge: string;
  category: string;
  message: string;
  reactions: number;
  comments: number;
  pointsAwarded: number;
  createdAt: string;
  canDelete: boolean;
  from: Person;
  to: Person;
}

interface LeaderboardEntry {
  rank: number;
  employeeId: string;
  name: string;
  title?: string;
  department: string;
  totalPoints: number;
  recognitionCount: number;
  avatar: string | null;
  initials: string;
}

interface UserRecognitionStats {
  totalPoints: number;
  receivedCount: number;
  givenCount: number;
  rank: number | null;
  rankedEmployeeCount: number;
  tier: string;
  nextTier: string;
  nextTierPoints: number;
  progressToNextTier: number;
  badges: Array<{ id: string; badgeType: string; awardedAt: string }>;
}

interface BadgeCatalogueItem {
  badgeType: string;
  title: string;
  description: string;
  minimumRecognitions: number;
  minimumPoints: number;
  isUnlocked: boolean;
  awardedAt: string | null;
}

interface PointTransaction {
  id: string;
  points: number;
  reason: string;
  createdAt: string;
  recognition: {
    id: string;
    badge: string;
    category: string;
    from: string;
    department: string;
  } | null;
}

interface RecognitionAnalyticsData {
  summary: {
    totalRecognitions: number;
    totalPoints: number;
    activeRecognizers: number;
    totalReactions: number;
    totalComments: number;
  };
  byCategory: Array<{ category: string; count: number }>;
  byDepartment: Array<{ department: string; count: number }>;
  badgeDistribution: Array<{ badgeType: string; count: number }>;
  pointsDistribution: Array<{ bracket: string; count: number }>;
  trend: Array<{ period: string; count: number }>;
  topRecognized: Array<{
    employeeId: string;
    name: string;
    title: string;
    department: string;
    avatar: string | null;
    recognitionsReceived: number;
    totalPoints: number;
  }>;
  topGivers: Array<{
    employeeId: string;
    name: string;
    title: string;
    department: string;
    avatar: string | null;
    recognitionsGiven: number;
    pointsEarned: number;
  }>;
}

interface EmployeeOption {
  id: string;
  name: string;
  title: string;
  department: string;
  avatar?: string | null;
}

// ── Badges Visual Styles ────────────────────────────────────────────────────

const categoryStyles: Record<string, { icon: typeof Star; bg: string; text: string; border: string }> = {
  Excellence: { icon: Star, bg: "bg-[#FAF5E6] dark:bg-amber-950/30", text: "text-[#C9A227]", border: "border-[#F0E4C3] dark:border-amber-800" },
  Hospitality: { icon: Utensils, bg: "bg-[#EDF7F1] dark:bg-emerald-950/30", text: "text-[#2D7A4E]", border: "border-[#C5E8D4] dark:border-emerald-800" },
  Integrity: { icon: ShieldCheck, bg: "bg-[#EBF3FB] dark:bg-blue-950/30", text: "text-[#1A56A4]", border: "border-[#BDD8F4] dark:border-blue-800" },
  Innovation: { icon: Lightbulb, bg: "bg-[#F5EDFC] dark:bg-purple-950/30", text: "text-[#7B3FBE]", border: "border-[#D9C0F5] dark:border-purple-800" },
  Leadership: { icon: Trophy, bg: "bg-[#FFF4E5] dark:bg-orange-950/30", text: "text-[#D97706]", border: "border-[#FDE68A] dark:border-orange-800" },
  "Team Spirit": { icon: Users, bg: "bg-[#FDF2F8] dark:bg-rose-950/30", text: "text-[#DB2777]", border: "border-[#FBCFE8] dark:border-rose-800" },
};

const defaultCategoryStyle = { icon: Star, bg: "bg-[#FAF5E6] dark:bg-amber-950/30", text: "text-[#C9A227]", border: "border-[#F0E4C3] dark:border-amber-800" };

const CHART_COLORS = ["#C9A227", "#10B981", "#3B82F6", "#8B5CF6", "#EC4899", "#F59E0B", "#6366F1"];

function Avatar({ person, size = "md" }: { person: Pick<Person, "name" | "avatar" | "initials">; size?: "sm" | "md" | "lg" }) {
  const dim = size === "sm" ? "size-8 text-[10px]" : size === "lg" ? "size-14 text-base" : "size-11 text-xs";
  if (person.avatar) {
    return <img src={person.avatar} alt={person.name} className={`${dim} rounded-full object-cover border border-black/5 dark:border-white/10 shrink-0`} />;
  }
  return (
    <div className={`${dim} flex items-center justify-center rounded-full bg-gradient-to-br from-amber-100 to-amber-200 dark:from-amber-900/50 dark:to-amber-800/40 font-bold text-amber-900 dark:text-amber-200 border border-amber-300/40 shrink-0`}>
      {person.initials}
    </div>
  );
}

export default function RecognitionPage() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  // Navigation tabs
  const [activeTab, setActiveTab] = useState<"feed" | "leaderboard" | "analytics" | "my-rewards">("feed");

  // Feed filters
  const [selectedCategory, setSelectedCategory] = useState("All Awards");
  const [selectedDepartment, setSelectedDepartment] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  // Leaderboard filters
  const [leaderboardScope, setLeaderboardScope] = useState<"global" | "department">("global");
  const [leaderboardTimeframe, setLeaderboardTimeframe] = useState<"all_time" | "monthly">("all_time");
  const [leaderboardDept, setLeaderboardDept] = useState("ALL");

  // Create Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [recipientId, setRecipientId] = useState("");
  const [awardCategory, setAwardCategory] = useState<string>("Excellence");
  const [message, setMessage] = useState("");

  // ── React Queries ─────────────────────────────────────────────────────────

  const recognitionsQuery = useQuery({
    queryKey: ["recognitions", selectedCategory, selectedDepartment, searchQuery],
    queryFn: () => {
      const params = new URLSearchParams({ limit: "50" });
      if (selectedCategory !== "All Awards") params.set("category", selectedCategory);
      if (selectedDepartment !== "ALL") params.set("department", selectedDepartment);
      if (searchQuery.trim()) params.set("search", searchQuery.trim());
      return fetcher<{ data: RecognitionItem[] }>(`/recognitions?${params.toString()}`);
    },
  });

  const leaderboardQuery = useQuery({
    queryKey: ["recognition-leaderboard", leaderboardScope, leaderboardTimeframe, leaderboardDept],
    queryFn: () => {
      const params = new URLSearchParams({
        scope: leaderboardScope,
        timeframe: leaderboardTimeframe,
        limit: "25",
      });
      if (leaderboardDept !== "ALL") params.set("department", leaderboardDept);
      return fetcher<{ leaderboard: LeaderboardEntry[] }>(`/recognition/leaderboard?${params.toString()}`);
    },
  });

  const analyticsQuery = useQuery({
    queryKey: ["recognition-analytics"],
    queryFn: () => fetcher<RecognitionAnalyticsData>("/recognition/analytics"),
    enabled: activeTab === "analytics",
  });

  const userStatsQuery = useQuery({
    queryKey: ["recognition-stats"],
    queryFn: () => fetcher<UserRecognitionStats>("/recognition/my-stats"),
  });

  const badgesQuery = useQuery({
    queryKey: ["recognition-badges"],
    queryFn: () => fetcher<{ data: BadgeCatalogueItem[]; earnedCount: number; totalBadges: number }>("/recognition/badges"),
    enabled: activeTab === "my-rewards",
  });

  const transactionsQuery = useQuery({
    queryKey: ["recognition-transactions"],
    queryFn: () => fetcher<{ data: PointTransaction[] }>("/recognition/transactions?limit=20"),
    enabled: activeTab === "my-rewards",
  });

  const employeesQuery = useQuery({
    queryKey: ["employees-list"],
    queryFn: () => fetcher<{ data: EmployeeOption[] }>("/employees"),
  });

  // ── Mutations ─────────────────────────────────────────────────────────────

  const invalidateAll = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["recognitions"] }),
      queryClient.invalidateQueries({ queryKey: ["recognition-leaderboard"] }),
      queryClient.invalidateQueries({ queryKey: ["recognition-analytics"] }),
      queryClient.invalidateQueries({ queryKey: ["recognition-stats"] }),
      queryClient.invalidateQueries({ queryKey: ["recognition-badges"] }),
      queryClient.invalidateQueries({ queryKey: ["recognition-transactions"] }),
    ]);
  };

  const createMutation = useMutation({
    mutationFn: (payload: { recipientId: string; badge: string; category: string; message: string }) =>
      api.post("/recognitions", payload),
    onSuccess: () => {
      toast.success("Recognition awarded with points! 🎉");
      setIsModalOpen(false);
      setRecipientId("");
      setMessage("");
      invalidateAll();
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || "Failed to give recognition.");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/recognitions/${id}`),
    onSuccess: () => {
      toast.success("Recognition removed and points reversed.");
      invalidateAll();
    },
    onError: () => {
      toast.error("Unable to delete recognition.");
    },
  });

  const reactMutation = useMutation({
    mutationFn: (id: string) => api.post(`/recognitions/${id}/reactions`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["recognitions"] });
    },
  });

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!recipientId) {
      toast.error("Please select a colleague.");
      return;
    }
    if (!message.trim()) {
      toast.error("Please enter a personal appreciation message.");
      return;
    }
    createMutation.mutate({
      recipientId,
      badge: awardCategory,
      category: awardCategory,
      message: message.trim(),
    });
  };

  const records = recognitionsQuery.data?.data ?? [];
  const employees = employeesQuery.data?.data ?? [];
  const selectedRecipient = employees.find((e) => e.id === recipientId);

  // Calculate predicted points for modal
  const predictedPoints = selectedRecipient
    ? selectedRecipient.department === user?.department
      ? 15
      : 20
    : 10;

  // Extract unique departments
  const availableDepartments = Array.from(
    new Set(employees.map((e) => e.department).filter(Boolean))
  );

  return (
    <div className="max-w-[1360px] mx-auto space-y-8 pb-20 px-4 sm:px-6">
      {/* ── Hero Banner ── */}
      <section className="relative overflow-hidden rounded-3xl border border-[#C9A227]/30 bg-gradient-to-br from-stone-950 via-stone-900 to-stone-800 p-8 text-white shadow-xl md:p-12">
        <div className="absolute -right-16 -bottom-16 size-80 rounded-full bg-[#C9A227]/10 blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="max-w-2xl space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#C9A227]/40 bg-[#C9A227]/15 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#F59E0B]">
              <Sparkles className="size-3.5 text-[#C9A227]" /> Story Connect Recognition Engine
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight md:text-5xl">
              Celebrating Culture &amp; Hospitality
            </h1>
            <p className="text-sm text-stone-300 leading-relaxed">
              Honor peers who elevate five-star luxury guest experience. Every award contributes points towards
              career tiers, exclusive badges, and platform milestones.
            </p>
          </div>

          {/* Quick Stats Pill & Action Button */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
            {userStatsQuery.data && (
              <div className="rounded-2xl border border-white/10 bg-white/5 backdrop-blur-md p-4 flex items-center gap-4">
                <div className="size-10 rounded-xl bg-[#C9A227]/20 flex items-center justify-center text-[#C9A227]">
                  <Trophy className="size-5" />
                </div>
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">My Balance</div>
                  <div className="text-xl font-black text-white">{userStatsQuery.data.totalPoints} <span className="text-xs font-normal text-[#C9A227]">pts</span></div>
                </div>
              </div>
            )}

            <button
              onClick={() => setIsModalOpen(true)}
              className="flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#C9A227] to-[#E6C35C] hover:from-[#B8921F] hover:to-[#D4B14A] px-6 py-3.5 text-sm font-bold text-stone-950 shadow-lg shadow-[#C9A227]/20 transition-all active:scale-95"
            >
              <Plus className="size-4" /> Give Recognition
            </button>
          </div>
        </div>
      </section>

      {/* ── Navigation Tabs ── */}
      <div className="flex items-center justify-between border-b border-black/[0.06] dark:border-white/[0.08] pb-1 overflow-x-auto gap-2">
        <div className="flex items-center gap-2">
          {[
            { id: "feed", label: "Recognition Wall", icon: Award },
            { id: "leaderboard", label: "Leaderboard & Standings", icon: Trophy },
            { id: "analytics", label: "Analytics & Trends", icon: BarChart3 },
            { id: "my-rewards", label: "My Badges & History", icon: Flame },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2 px-5 py-3 rounded-2xl text-xs font-bold transition-all whitespace-nowrap ${
                  isActive
                    ? "bg-stone-900 text-white shadow-md dark:bg-white dark:text-stone-900"
                    : "text-slate-600 hover:text-stone-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-white"
                }`}
              >
                <Icon className="size-4" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── TAB 1: RECOGNITION WALL ── */}
      {activeTab === "feed" && (
        <div className="space-y-6">
          {/* Filter Bar */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {["All Awards", ...recognitionCategories].map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded-full px-4 py-2 text-xs font-bold transition-all whitespace-nowrap ${
                    selectedCategory === cat
                      ? "bg-[#C9A227] text-stone-950 shadow-sm"
                      : "border border-black/[0.06] bg-white text-slate-600 hover:bg-slate-50 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-slate-300"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="size-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search colleague or award..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8 pr-3 py-2 rounded-xl text-xs border border-black/[0.08] bg-white dark:bg-white/5 dark:border-white/10 text-ink dark:text-white outline-none focus:border-[#C9A227] w-48 sm:w-60"
                />
              </div>

              <select
                value={selectedDepartment}
                onChange={(e) => setSelectedDepartment(e.target.value)}
                className="py-2 px-3 rounded-xl text-xs border border-black/[0.08] bg-white dark:bg-stone-900 dark:border-white/10 text-ink dark:text-white outline-none focus:border-[#C9A227]"
              >
                <option value="ALL">All Departments</option>
                {availableDepartments.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Cards Grid */}
          {recognitionsQuery.isLoading && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-64 rounded-3xl border border-black/[0.05] bg-white dark:bg-white/[0.03] p-6 animate-pulse" />
              ))}
            </div>
          )}

          {recognitionsQuery.isError && (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center text-sm text-red-600 dark:bg-red-950/20 dark:border-red-800">
              Unable to load recognition data from the server.
            </div>
          )}

          {!recognitionsQuery.isLoading && !recognitionsQuery.isError && records.length === 0 && (
            <div className="rounded-3xl border border-dashed border-black/10 dark:border-white/10 p-12 text-center space-y-3">
              <div className="size-12 rounded-2xl bg-amber-50 dark:bg-amber-950/30 text-[#C9A227] flex items-center justify-center mx-auto">
                <Award className="size-6" />
              </div>
              <h3 className="text-base font-bold text-ink dark:text-white">No recognitions found</h3>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                Be the first to celebrate a colleague's hard work, teamwork, or hospitality excellence.
              </p>
              <button
                onClick={() => setIsModalOpen(true)}
                className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-stone-900 text-white text-xs font-bold dark:bg-white dark:text-stone-900"
              >
                <Plus className="size-3.5" /> Give Recognition
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {records.map((item) => {
              const style = categoryStyles[item.category] ?? defaultCategoryStyle;
              const Icon = style.icon;

              return (
                <motion.article
                  key={item.id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="group relative flex flex-col justify-between rounded-3xl border border-black/[0.05] bg-white p-6 shadow-[0_2px_12px_rgba(15,23,42,0.04)] hover:shadow-[0_8px_28px_rgba(15,23,42,0.08)] transition-all dark:bg-white/[0.03] dark:border-white/[0.08]"
                >
                  {/* Top Bar: Recipient & Points Badge */}
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <Avatar person={item.to} size="md" />
                        <div>
                          <p className="text-sm font-bold text-ink dark:text-white leading-tight">{item.to.name}</p>
                          <p className="text-[11px] text-slate-400 font-medium mt-0.5">
                            {item.to.title || "Hospitality Pro"} · <span className="text-[#C9A227] font-semibold">{item.to.department}</span>
                          </p>
                        </div>
                      </div>

                      <span className="shrink-0 rounded-full bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 px-2.5 py-1 text-[10px] font-extrabold text-[#947000] dark:text-[#E6C35C]">
                        +{item.pointsAwarded} pts
                      </span>
                    </div>

                    {/* Category Pill */}
                    <div className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[10px] font-bold uppercase tracking-wider ${style.bg} ${style.text} ${style.border}">
                      <Icon className="size-3" />
                      {item.badge}
                    </div>

                    {/* Message Body */}
                    <p className="text-[13px] text-slate-600 dark:text-slate-300 italic leading-relaxed">
                      "{item.message}"
                    </p>
                  </div>

                  {/* Bottom Footer: Sender info, Reactions, Delete */}
                  <div className="mt-6 pt-4 border-t border-black/[0.04] dark:border-white/[0.06] flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 text-slate-400 text-[11px]">
                      <span>From <strong className="text-ink dark:text-white">{item.from.name}</strong></span>
                      <span>·</span>
                      <span>{new Date(item.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => reactMutation.mutate(item.id)}
                        className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-black/[0.04] hover:border-rose-200 hover:bg-rose-50 text-rose-500 transition-colors text-xs font-bold dark:border-white/10 dark:hover:bg-rose-950/20"
                        title="React with Heart"
                      >
                        <Heart className="size-3.5 fill-rose-500/20 text-rose-500" />
                        <span>{item.reactions}</span>
                      </button>

                      {item.canDelete && (
                        <button
                          onClick={() => {
                            if (window.confirm("Remove this recognition and reverse points?")) {
                              deleteMutation.mutate(item.id);
                            }
                          }}
                          className="p-1 text-slate-400 hover:text-red-500 transition-colors"
                          title="Delete recognition"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </div>
        </div>
      )}

      {/* ── TAB 2: LEADERBOARD ── */}
      {activeTab === "leaderboard" && (
        <div className="space-y-8">
          {/* Sub-Filters */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-black/[0.05] bg-white p-4 dark:bg-white/[0.03] dark:border-white/[0.08]">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setLeaderboardScope("global")}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                  leaderboardScope === "global"
                    ? "bg-stone-900 text-white dark:bg-white dark:text-stone-900"
                    : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/5"
                }`}
              >
                Global Standings
              </button>

              <button
                onClick={() => setLeaderboardScope("department")}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                  leaderboardScope === "department"
                    ? "bg-stone-900 text-white dark:bg-white dark:text-stone-900"
                    : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/5"
                }`}
              >
                By Department
              </button>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex items-center rounded-xl bg-slate-100 dark:bg-white/5 p-1">
                <button
                  onClick={() => setLeaderboardTimeframe("all_time")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    leaderboardTimeframe === "all_time"
                      ? "bg-white text-stone-900 shadow-xs dark:bg-stone-800 dark:text-white"
                      : "text-slate-500"
                  }`}
                >
                  All-Time
                </button>
                <button
                  onClick={() => setLeaderboardTimeframe("monthly")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    leaderboardTimeframe === "monthly"
                      ? "bg-white text-stone-900 shadow-xs dark:bg-stone-800 dark:text-white"
                      : "text-slate-500"
                  }`}
                >
                  This Month
                </button>
              </div>

              {leaderboardScope === "department" && (
                <select
                  value={leaderboardDept}
                  onChange={(e) => setLeaderboardDept(e.target.value)}
                  className="py-1.5 px-3 rounded-xl text-xs border border-black/[0.08] bg-white dark:bg-stone-900 dark:border-white/10"
                >
                  <option value="ALL">All Departments</option>
                  {availableDepartments.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {/* Podium for Top 3 */}
          {(() => {
            const leaderboard = leaderboardQuery.data?.leaderboard ?? [];
            const [first, second, third] = leaderboard;
            if (!first || !second || !third) return null;

            return (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-6 pb-2">
                {/* Silver: Rank 2 */}
                <div className="order-2 md:order-1 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col items-center text-center justify-between dark:bg-white/[0.03] dark:border-white/10">
                  <div className="size-8 rounded-full bg-slate-100 dark:bg-white/10 flex items-center justify-center text-slate-600 dark:text-slate-300 font-black text-sm mb-3">
                    #2
                  </div>
                  <Avatar person={second} size="lg" />
                  <h4 className="text-base font-bold text-ink dark:text-white mt-3">{second.name}</h4>
                  <p className="text-xs text-slate-400">{second.department}</p>
                  <div className="mt-4 rounded-xl bg-slate-100 dark:bg-white/10 px-4 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200">
                    {second.totalPoints} pts · {second.recognitionCount} awards
                  </div>
                </div>

                {/* Gold: Rank 1 */}
                <div className="order-1 md:order-2 rounded-3xl border-2 border-[#C9A227] bg-gradient-to-b from-amber-50/60 to-white p-8 shadow-md flex flex-col items-center text-center justify-between relative -translate-y-2 dark:from-amber-950/20 dark:to-stone-900">
                  <div className="absolute -top-4 rounded-full bg-[#C9A227] px-4 py-1 text-xs font-black text-stone-950 flex items-center gap-1 shadow-md">
                    <Trophy className="size-3.5" /> Champion #1
                  </div>
                  <Avatar person={first} size="lg" />
                  <h4 className="text-lg font-black text-ink dark:text-white mt-3">{first.name}</h4>
                  <p className="text-xs text-[#C9A227] font-semibold">{first.department}</p>
                  <div className="mt-4 rounded-xl bg-[#C9A227]/20 px-5 py-2 text-sm font-black text-[#856300] dark:text-[#E6C35C]">
                    {first.totalPoints} pts · {first.recognitionCount} awards
                  </div>
                </div>

                {/* Bronze: Rank 3 */}
                <div className="order-3 md:order-3 rounded-3xl border border-amber-200/60 bg-white p-6 shadow-sm flex flex-col items-center text-center justify-between dark:bg-white/[0.03] dark:border-white/10">
                  <div className="size-8 rounded-full bg-amber-100 dark:bg-amber-950/40 flex items-center justify-center text-amber-800 dark:text-amber-300 font-black text-sm mb-3">
                    #3
                  </div>
                  <Avatar person={third} size="lg" />
                  <h4 className="text-base font-bold text-ink dark:text-white mt-3">{third.name}</h4>
                  <p className="text-xs text-slate-400">{third.department}</p>
                  <div className="mt-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 px-4 py-1.5 text-xs font-bold text-amber-800 dark:text-amber-300">
                    {third.totalPoints} pts · {third.recognitionCount} awards
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Full Leaderboard Table */}
          <div className="rounded-3xl border border-black/[0.05] bg-white overflow-hidden shadow-xs dark:bg-white/[0.03] dark:border-white/[0.08]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-black/[0.05] bg-slate-50/75 dark:bg-white/[0.02] text-slate-400 font-semibold uppercase tracking-wider">
                <tr>
                  <th className="py-3.5 px-6">Rank</th>
                  <th className="py-3.5 px-6">Colleague</th>
                  <th className="py-3.5 px-6">Department</th>
                  <th className="py-3.5 px-6">Awards Received</th>
                  <th className="py-3.5 px-6 text-right">Points Earned</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.04] dark:divide-white/[0.04]">
                {leaderboardQuery.data?.leaderboard.map((entry) => (
                  <tr key={entry.employeeId} className="hover:bg-slate-50/50 dark:hover:bg-white/[0.02] transition-colors">
                    <td className="py-4 px-6 font-bold text-slate-400">
                      {entry.rank === 1 ? "🥇 1" : entry.rank === 2 ? "🥈 2" : entry.rank === 3 ? "🥉 3" : `#${entry.rank}`}
                    </td>
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-3">
                        <Avatar person={entry} size="sm" />
                        <div>
                          <p className="font-bold text-ink dark:text-white">{entry.name}</p>
                          <p className="text-[11px] text-slate-400">{entry.title || "Hospitality Pro"}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-6 text-slate-600 dark:text-slate-300 font-medium">{entry.department}</td>
                    <td className="py-4 px-6 text-slate-600 dark:text-slate-300 font-semibold">{entry.recognitionCount} awards</td>
                    <td className="py-4 px-6 text-right">
                      <span className="font-extrabold text-[#C9A227] text-sm">{entry.totalPoints} pts</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── TAB 3: ANALYTICS & TRENDS ── */}
      {activeTab === "analytics" && (
        <div className="space-y-8">
          {analyticsQuery.isLoading && (
            <div className="p-12 text-center text-xs text-slate-400 animate-pulse">
              Computing real-time recognition analytics from database...
            </div>
          )}

          {analyticsQuery.data && (
            <>
              {/* Metric KPI Cards */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { label: "Total Recognitions", value: analyticsQuery.data.summary.totalRecognitions, icon: Award, color: "text-[#C9A227]" },
                  { label: "Points Distributed", value: `${analyticsQuery.data.summary.totalPoints} pts`, icon: Trophy, color: "text-emerald-600" },
                  { label: "Active Recognizers", value: analyticsQuery.data.summary.activeRecognizers, icon: Users, color: "text-blue-600" },
                  { label: "Peer Reactions", value: analyticsQuery.data.summary.totalReactions, icon: Heart, color: "text-rose-500" },
                ].map((stat, i) => {
                  const Icon = stat.icon;
                  return (
                    <div key={i} className="rounded-3xl border border-black/[0.05] bg-white p-5 dark:bg-white/[0.03] dark:border-white/[0.08] flex items-center gap-4">
                      <div className="size-11 rounded-2xl bg-slate-100 dark:bg-white/5 flex items-center justify-center shrink-0">
                        <Icon className={`size-5 ${stat.color}`} />
                      </div>
                      <div>
                        <div className="text-2xl font-black text-ink dark:text-white leading-tight">{stat.value}</div>
                        <div className="text-xs text-slate-400 font-medium">{stat.label}</div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Charts Row: Trend & Department */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Monthly Trend Area Chart */}
                <div className="rounded-3xl border border-black/[0.05] bg-white p-6 shadow-xs dark:bg-white/[0.03] dark:border-white/[0.08] space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-ink dark:text-white flex items-center gap-2">
                      <TrendingUp className="size-4 text-[#C9A227]" /> Recognition Activity Trend
                    </h3>
                    <span className="text-[11px] text-slate-400 font-medium">Monthly volume</span>
                  </div>

                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={analyticsQuery.data.trend}>
                        <defs>
                          <linearGradient id="goldGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#C9A227" stopOpacity={0.4} />
                            <stop offset="95%" stopColor="#C9A227" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#88888820" />
                        <XAxis dataKey="period" tick={{ fontSize: 11 }} />
                        <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                        <Tooltip />
                        <Area type="monotone" dataKey="count" stroke="#C9A227" strokeWidth={2.5} fillOpacity={1} fill="url(#goldGradient)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* By Department Bar Chart */}
                <div className="rounded-3xl border border-black/[0.05] bg-white p-6 shadow-xs dark:bg-white/[0.03] dark:border-white/[0.08] space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-ink dark:text-white flex items-center gap-2">
                      <Users className="size-4 text-blue-500" /> Recognitions by Department
                    </h3>
                    <span className="text-[11px] text-slate-400 font-medium">Department share</span>
                  </div>

                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={analyticsQuery.data.byDepartment} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#88888820" />
                        <XAxis type="number" tick={{ fontSize: 11 }} allowDecimals={false} />
                        <YAxis dataKey="department" type="category" tick={{ fontSize: 10 }} width={100} />
                        <Tooltip />
                        <Bar dataKey="count" fill="#3B82F6" radius={[0, 8, 8, 0]}>
                          {analyticsQuery.data.byDepartment.map((_, index) => (
                            <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Categories & Points Distribution */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Category Breakdown */}
                <div className="rounded-3xl border border-black/[0.05] bg-white p-6 dark:bg-white/[0.03] dark:border-white/[0.08] space-y-4">
                  <h3 className="text-sm font-bold text-ink dark:text-white">Award Category Distribution</h3>
                  <div className="space-y-3">
                    {analyticsQuery.data.byCategory.map((cat, i) => (
                      <div key={cat.category} className="space-y-1">
                        <div className="flex justify-between text-xs font-semibold">
                          <span className="text-slate-600 dark:text-slate-300">{cat.category}</span>
                          <span className="text-ink dark:text-white font-bold">{cat.count}</span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-100 dark:bg-white/10 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#C9A227]"
                            style={{
                              width: `${Math.min(100, Math.round((cat.count / (analyticsQuery.data.summary.totalRecognitions || 1)) * 100))}%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Top Recognized Employees */}
                <div className="lg:col-span-2 rounded-3xl border border-black/[0.05] bg-white p-6 dark:bg-white/[0.03] dark:border-white/[0.08] space-y-4">
                  <h3 className="text-sm font-bold text-ink dark:text-white">Top Recognized Hospitality Champions</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {analyticsQuery.data.topRecognized.map((emp) => (
                      <div key={emp.employeeId} className="flex items-center justify-between p-3 rounded-2xl border border-black/[0.04] bg-slate-50/50 dark:bg-white/[0.02] dark:border-white/5">
                        <div className="flex items-center gap-3">
                          <Avatar person={{ name: emp.name, avatar: emp.avatar, initials: emp.name.slice(0, 2) }} size="sm" />
                          <div>
                            <p className="text-xs font-bold text-ink dark:text-white">{emp.name}</p>
                            <p className="text-[10px] text-slate-400">{emp.department}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-xs font-black text-[#C9A227]">{emp.totalPoints} pts</div>
                          <div className="text-[10px] text-slate-400">{emp.recognitionsReceived} awards</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* ── TAB 4: MY REWARDS, BADGES & TRANSACTIONS ── */}
      {activeTab === "my-rewards" && (
        <div className="space-y-8">
          {/* User Progress Header */}
          {userStatsQuery.data && (
            <div className="rounded-3xl border border-[#C9A227]/30 bg-gradient-to-br from-stone-900 to-stone-800 p-8 text-white space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-[#C9A227]">My Recognition Standing</span>
                  <h2 className="text-2xl font-extrabold text-white mt-1">Tier: {userStatsQuery.data.tier}</h2>
                </div>

                <div className="flex items-center gap-4 text-right">
                  <div>
                    <div className="text-xs text-stone-400">Lifetime Points</div>
                    <div className="text-2xl font-black text-[#F59E0B]">{userStatsQuery.data.totalPoints} pts</div>
                  </div>
                  <div>
                    <div className="text-xs text-stone-400">Global Rank</div>
                    <div className="text-2xl font-black text-white">{userStatsQuery.data.rank ? `#${userStatsQuery.data.rank}` : "—"}</div>
                  </div>
                </div>
              </div>

              {/* Progress to Next Tier */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs text-stone-300 font-semibold">
                  <span>Progress to {userStatsQuery.data.nextTier}</span>
                  <span>{userStatsQuery.data.progressToNextTier}%</span>
                </div>
                <div className="h-3 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#C9A227] to-[#F59E0B] transition-all duration-500"
                    style={{ width: `${userStatsQuery.data.progressToNextTier}%` }}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Badges Showcase */}
          <div className="space-y-4">
            <h3 className="text-base font-bold text-ink dark:text-white flex items-center gap-2">
              <Flame className="size-4 text-[#C9A227]" /> Milestone Badges &amp; Trophies
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {badgesQuery.data?.data.map((badge) => (
                <div
                  key={badge.badgeType}
                  className={`relative p-5 rounded-3xl border transition-all ${
                    badge.isUnlocked
                      ? "border-[#C9A227]/40 bg-white dark:bg-white/[0.04] shadow-xs"
                      : "border-dashed border-black/10 bg-slate-50/50 opacity-60 dark:bg-white/[0.01] dark:border-white/10"
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className={`size-10 rounded-2xl flex items-center justify-center ${
                      badge.isUnlocked ? "bg-[#C9A227]/20 text-[#C9A227]" : "bg-slate-200 dark:bg-white/10 text-slate-400"
                    }`}>
                      {badge.isUnlocked ? <Trophy className="size-5" /> : <Lock className="size-4" />}
                    </div>

                    {badge.isUnlocked ? (
                      <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/30 px-2 py-0.5 rounded-md flex items-center gap-1">
                        <CheckCircle2 className="size-3" /> Unlocked
                      </span>
                    ) : (
                      <span className="text-[10px] font-semibold text-slate-400">Locked</span>
                    )}
                  </div>

                  <h4 className="text-sm font-bold text-ink dark:text-white mt-3">{badge.title}</h4>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">{badge.description}</p>

                  {badge.awardedAt && (
                    <div className="mt-3 text-[10px] font-semibold text-[#C9A227]">
                      Awarded {new Date(badge.awardedAt).toLocaleDateString()}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Historical Points Transactions Ledger */}
          <div className="space-y-4">
            <h3 className="text-base font-bold text-ink dark:text-white flex items-center gap-2">
              <History className="size-4 text-[#C9A227]" /> Points Ledger &amp; History
            </h3>

            <div className="rounded-3xl border border-black/[0.05] bg-white overflow-hidden shadow-xs dark:bg-white/[0.03] dark:border-white/[0.08]">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-black/[0.05] bg-slate-50/75 dark:bg-white/[0.02] text-slate-400 font-semibold uppercase tracking-wider">
                  <tr>
                    <th className="py-3.5 px-6">Date</th>
                    <th className="py-3.5 px-6">Event / Reason</th>
                    <th className="py-3.5 px-6">Awarded By</th>
                    <th className="py-3.5 px-6 text-right">Points</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.04] dark:divide-white/[0.04]">
                  {transactionsQuery.data?.data.map((tx) => (
                    <tr key={tx.id} className="hover:bg-slate-50/50 dark:hover:bg-white/[0.02] transition-colors">
                      <td className="py-4 px-6 text-slate-400 font-medium">
                        {new Date(tx.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                      </td>
                      <td className="py-4 px-6 font-bold text-ink dark:text-white">
                        {tx.reason.replaceAll("_", " ")}
                      </td>
                      <td className="py-4 px-6 text-slate-500">
                        {tx.recognition?.from ? `${tx.recognition.from} (${tx.recognition.department})` : "System Engine"}
                      </td>
                      <td className="py-4 px-6 text-right font-black text-emerald-600">
                        +{tx.points} pts
                      </td>
                    </tr>
                  ))}
                  {transactionsQuery.data?.data.length === 0 && (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-slate-400 italic">
                        No transactions recorded yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ── Give Recognition Modal ── */}
      {isModalOpen &&
        createPortal(
          <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
            <div className="w-full max-w-lg rounded-3xl bg-white dark:bg-stone-900 border border-black/10 dark:border-white/10 shadow-2xl p-6 sm:p-8 space-y-6 relative animate-in fade-in zoom-in-95 duration-200">
              <div className="flex items-center justify-between border-b border-black/[0.05] dark:border-white/[0.08] pb-4">
                <div className="flex items-center gap-3">
                  <div className="size-10 rounded-2xl bg-[#C9A227]/10 text-[#C9A227] flex items-center justify-center">
                    <Award className="size-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-ink dark:text-white">Give Colleague Recognition</h2>
                    <p className="text-xs text-slate-400">Award points and celebrate outstanding service</p>
                  </div>
                </div>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
                >
                  <X className="size-4" />
                </button>
              </div>

              <form onSubmit={handleCreateSubmit} className="space-y-4">
                {/* Recipient Selector */}
                <div>
                  <label className="block text-xs font-bold text-ink dark:text-white uppercase tracking-wider mb-1.5">
                    Select Colleague *
                  </label>
                  <select
                    required
                    value={recipientId}
                    onChange={(e) => setRecipientId(e.target.value)}
                    className="w-full rounded-2xl border border-black/[0.08] dark:border-white/10 bg-slate-50 dark:bg-stone-800 px-4 py-3 text-xs text-ink dark:text-white outline-none focus:border-[#C9A227]"
                  >
                    <option value="">Choose a colleague...</option>
                    {employees
                      .filter((e) => e.id !== user?.id)
                      .map((emp) => (
                        <option key={emp.id} value={emp.id}>
                          {emp.name} — {emp.department} ({emp.title || "Hospitality Pro"})
                        </option>
                      ))}
                  </select>
                </div>

                {/* Category Selector */}
                <div>
                  <label className="block text-xs font-bold text-ink dark:text-white uppercase tracking-wider mb-1.5">
                    Award Category *
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {recognitionCategories.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setAwardCategory(cat)}
                        className={`p-3 rounded-2xl border text-left text-xs font-bold transition-all ${
                          awardCategory === cat
                            ? "border-[#C9A227] bg-[#C9A227]/10 text-[#C9A227]"
                            : "border-black/[0.06] bg-slate-50 text-slate-600 dark:border-white/10 dark:bg-stone-800 dark:text-slate-300"
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Point Award Preview Banner */}
                {recipientId && (
                  <div className="rounded-2xl border border-amber-200 bg-amber-50 dark:bg-amber-950/20 dark:border-amber-800/40 p-3.5 flex items-center justify-between text-xs">
                    <span className="font-semibold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                      <Trophy className="size-4 text-[#C9A227]" />
                      {selectedRecipient?.department === user?.department
                        ? "Department Peer Award"
                        : "Cross-Department Collaboration"}
                    </span>
                    <span className="font-extrabold text-[#947000] dark:text-[#E6C35C] bg-amber-200/60 dark:bg-amber-900/60 px-2.5 py-0.5 rounded-full">
                      +{predictedPoints} points
                    </span>
                  </div>
                )}

                {/* Message Box */}
                <div>
                  <label className="block text-xs font-bold text-ink dark:text-white uppercase tracking-wider mb-1.5">
                    Appreciation Message *
                  </label>
                  <textarea
                    required
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Describe how this colleague embodied five-star hospitality standards and inspired the team..."
                    className="w-full rounded-2xl border border-black/[0.08] dark:border-white/10 bg-slate-50 dark:bg-stone-800 p-4 text-xs text-ink dark:text-white outline-none focus:border-[#C9A227] placeholder:text-slate-400"
                  />
                </div>

                <div className="pt-2 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="flex-1 rounded-2xl border border-black/[0.08] dark:border-white/10 py-3 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={createMutation.isPending}
                    className="flex-1 rounded-2xl bg-gradient-to-r from-[#C9A227] to-[#E6C35C] py-3 text-xs font-bold text-stone-950 shadow-md hover:from-[#B8921F] hover:to-[#D4B14A] disabled:opacity-50"
                  >
                    {createMutation.isPending ? "Submitting..." : "Award Recognition"}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
