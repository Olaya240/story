import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import {
  Award,
  BarChart3,
  Building2,
  Calendar,
  Filter,
  Globe,
  Layers,
  Megaphone,
  Newspaper,
  Plus,
  Search,
  Sparkles,
  Users,
} from "lucide-react";
import { fetcher } from "@/services/api";
import { useAuth } from "@/contexts/AuthContext";
import { PageShell } from "@/components/ui/PageShell";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { CreatePostCard } from "@/components/communication/CreatePostCard";
import { PostCard, type PostData } from "@/components/communication/PostCard";
import { AnnouncementCenter } from "@/components/communication/AnnouncementCenter";
import { CommunicationAnalytics } from "@/components/communication/CommunicationAnalytics";

export default function NewsPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = (searchParams.get("tab") as any) || "feed";

  const [activeTab, setActiveTab] = useState<"feed" | "announcements" | "analytics">(initialTab);
  const [scopeFilter, setScopeFilter] = useState<"ALL" | "COMPANY" | "DEPARTMENT">("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [deptFilter, setDeptFilter] = useState<string>("ALL");

  const isManager = ["ADMINISTRATOR", "HR_MANAGER", "DEPARTMENT_MANAGER"].includes(user?.role ?? "");

  const { data: postsData, isLoading: postsLoading } = useQuery({
    queryKey: ["posts", { scope: scopeFilter, department: deptFilter, search: searchQuery }],
    queryFn: () => {
      const params = new URLSearchParams();
      if (scopeFilter !== "ALL") params.append("scope", scopeFilter);
      if (deptFilter !== "ALL") params.append("department", deptFilter);
      if (searchQuery.trim()) params.append("search", searchQuery.trim());
      return fetcher<{ data: PostData[] }>(`/posts?${params.toString()}`);
    },
    enabled: activeTab === "feed",
  });

  const posts = postsData?.data ?? [];

  return (
    <PageShell
      eyebrow="Communications &amp; Engagement"
      title="Hotel Communication Hub"
      description="Connect across properties, share operational milestones, and stay aligned with executive notices."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setActiveTab("feed");
              setSearchParams({ tab: "feed" });
            }}
            className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition cursor-pointer ${
              activeTab === "feed"
                ? "bg-[#201c10] text-white dark:bg-white dark:text-slate-950 shadow-xs"
                : "bg-white/80 dark:bg-white/[0.06] text-slate-600 dark:text-slate-300 hover:bg-white"
            }`}
          >
            <Newspaper className="size-3.5 text-[#C9A227]" /> News Feed
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab("announcements");
              setSearchParams({ tab: "announcements" });
            }}
            className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition cursor-pointer ${
              activeTab === "announcements"
                ? "bg-[#201c10] text-white dark:bg-white dark:text-slate-950 shadow-xs"
                : "bg-white/80 dark:bg-white/[0.06] text-slate-600 dark:text-slate-300 hover:bg-white"
            }`}
          >
            <Megaphone className="size-3.5 text-rose-500" /> Announcements
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab("analytics");
              setSearchParams({ tab: "analytics" });
            }}
            className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition cursor-pointer ${
              activeTab === "analytics"
                ? "bg-[#201c10] text-white dark:bg-white dark:text-slate-950 shadow-xs"
                : "bg-white/80 dark:bg-white/[0.06] text-slate-600 dark:text-slate-300 hover:bg-white"
            }`}
          >
            <BarChart3 className="size-3.5 text-sky-500" /> Analytics
          </button>
        </div>
      }
    >
      {/* ── TAB 1: NEWS FEED ── */}
      {activeTab === "feed" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Main Feed Column */}
          <div className="lg:col-span-8 space-y-6">
            {/* Create Post Component */}
            <CreatePostCard defaultScope={scopeFilter === "DEPARTMENT" ? "DEPARTMENT" : "COMPANY"} />

            {/* Feed Scope & Search Filters */}
            <Card className="p-3.5">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                {/* Search */}
                <div className="relative w-full sm:w-72">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-3.5 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search posts, topics, or @mentions…"
                    className="w-full rounded-xl border border-black/[0.08] dark:border-white/[0.10] bg-white dark:bg-white/[0.05] pl-9 pr-3 py-1.5 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-[#C9A227]/40"
                  />
                </div>

                {/* Scope Filters */}
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <div className="flex items-center rounded-xl bg-slate-100 dark:bg-white/[0.05] p-1 text-xs">
                    <button
                      type="button"
                      onClick={() => setScopeFilter("ALL")}
                      className={`px-3 py-1 rounded-lg font-semibold transition ${
                        scopeFilter === "ALL"
                          ? "bg-white dark:bg-white/10 text-slate-900 dark:text-white shadow-2xs"
                          : "text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      All
                    </button>
                    <button
                      type="button"
                      onClick={() => setScopeFilter("COMPANY")}
                      className={`px-3 py-1 rounded-lg font-semibold transition ${
                        scopeFilter === "COMPANY"
                          ? "bg-white dark:bg-white/10 text-slate-900 dark:text-white shadow-2xs"
                          : "text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      Company
                    </button>
                    <button
                      type="button"
                      onClick={() => setScopeFilter("DEPARTMENT")}
                      className={`px-3 py-1 rounded-lg font-semibold transition ${
                        scopeFilter === "DEPARTMENT"
                          ? "bg-white dark:bg-white/10 text-slate-900 dark:text-white shadow-2xs"
                          : "text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      Department
                    </button>
                  </div>
                </div>
              </div>
            </Card>

            {/* Posts Stream */}
            {postsLoading ? (
              <div className="p-12 text-center text-sm text-slate-400">Loading hotel feed…</div>
            ) : posts.length === 0 ? (
              <Card className="p-12 text-center">
                <Newspaper className="size-10 text-slate-300 mx-auto mb-3" />
                <h3 className="font-bold text-slate-800 dark:text-white text-base">No posts in this feed yet</h3>
                <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                  Be the first to share an update, congratulate a colleague, or start a team discussion!
                </p>
              </Card>
            ) : (
              <div className="space-y-5">
                {posts.map((post) => (
                  <PostCard key={post.id} post={post} />
                ))}
              </div>
            )}
          </div>

          {/* Sidebar Column */}
          <aside className="lg:col-span-4 space-y-6">
            {/* Quick Department Pulse */}
            <Card className="p-5 space-y-4">
              <div className="flex items-center gap-2">
                <Building2 className="size-4 text-[#C9A227]" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                  Property Highlights
                </h3>
              </div>
              <div className="space-y-3 text-xs">
                <div className="rounded-xl bg-[#FAF5E6] dark:bg-amber-950/30 p-3 border border-amber-200/60 dark:border-amber-800/40">
                  <span className="font-bold text-[#8B7319] dark:text-amber-300">🌟 VIP Delegation Arrival</span>
                  <p className="text-slate-700 dark:text-slate-300 mt-1 text-[11px]">
                    Diplomatic summit check-in commences tomorrow at 14:00. Front Office and Concierge on high protocol.
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-white/[0.03] p-3 border border-slate-100 dark:border-white/[0.06]">
                  <span className="font-bold text-slate-800 dark:text-white">🥂 Executive Tasting Menu Launch</span>
                  <p className="text-slate-500 mt-1 text-[11px]">
                    F&amp;B Sommelier pairing preview this Thursday evening in the Grand Salon.
                  </p>
                </div>
              </div>
            </Card>

            {/* Culture Guidelines */}
            <Card className="p-5 space-y-3">
              <div className="flex items-center gap-2">
                <Sparkles className="size-4 text-[#C9A227]" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                  Hospitality Culture
                </h3>
              </div>
              <ul className="text-xs text-slate-600 dark:text-slate-400 space-y-2 list-disc pl-4">
                <li>Celebrate 5-star peer achievements publicly with Kudos tags.</li>
                <li>Tag colleagues using <strong>@Name</strong> for instant notifications.</li>
                <li>Share operational milestones to inspire hotel excellence.</li>
              </ul>
            </Card>
          </aside>
        </div>
      )}

      {/* ── TAB 2: ANNOUNCEMENT CENTER ── */}
      {activeTab === "announcements" && <AnnouncementCenter />}

      {/* ── TAB 3: COMMUNICATION ANALYTICS ── */}
      {activeTab === "analytics" && <CommunicationAnalytics />}
    </PageShell>
  );
}
