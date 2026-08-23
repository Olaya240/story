import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  AlertOctagon,
  Calendar,
  Download,
  FileText,
  Filter,
  Layers,
  Megaphone,
  Pin,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { api, fetcher } from "@/services/api";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { aiService } from "@/services/aiService";
import { CommunicationAiModal } from "@/components/communication/CommunicationAiModal";

export interface AnnouncementData {
  id: string;
  title: string;
  content: string;
  summary?: string | null;
  priority: "NORMAL" | "IMPORTANT" | "CRITICAL";
  scope: "COMPANY" | "DEPARTMENT";
  targetDepartment?: string | null;
  pinned: boolean;
  expiresAt?: string | null;
  status: string;
  author: {
    id: string;
    name: string;
    title: string;
    avatar?: string | null;
    department: string;
  };
  attachments: {
    id: string;
    fileName: string;
    fileUrl: string;
    fileType: string;
    fileSize: number;
  }[];
  createdAt: string;
}

const PRIORITY_STYLES = {
  NORMAL: {
    badge: "bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-300",
    border: "border-slate-200 dark:border-white/[0.08]",
    icon: Megaphone,
    iconColor: "text-slate-500",
  },
  IMPORTANT: {
    badge: "bg-amber-50 text-amber-800 ring-1 ring-amber-300 dark:bg-amber-950/40 dark:text-amber-300",
    border: "border-amber-200/80 dark:border-amber-800/40",
    icon: AlertCircle,
    iconColor: "text-[#C9A227]",
  },
  CRITICAL: {
    badge: "bg-rose-50 text-rose-800 ring-1 ring-rose-300 dark:bg-rose-950/40 dark:text-rose-300",
    border: "border-rose-300 dark:border-rose-900/50",
    icon: AlertOctagon,
    iconColor: "text-rose-600",
  },
};

export function AnnouncementCenter() {
  const { user } = useAuth();
  const qc = useQueryClient();

  const [priorityFilter, setPriorityFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  // Form State
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [priority, setPriority] = useState<"NORMAL" | "IMPORTANT" | "CRITICAL">("NORMAL");
  const [scope, setScope] = useState<"COMPANY" | "DEPARTMENT">("COMPANY");
  const [pinned, setPinned] = useState(false);
  const [expiresAt, setExpiresAt] = useState("");
  const [aiDrafting, setAiDrafting] = useState(false);
  const [showAiModal, setShowAiModal] = useState(false);

  const isManager = ["ADMINISTRATOR", "HR_MANAGER", "DEPARTMENT_MANAGER"].includes(user?.role ?? "");

  const { data, isLoading } = useQuery({
    queryKey: ["announcements", { priority: priorityFilter }],
    queryFn: () =>
      fetcher<{ data: AnnouncementData[] }>(
        `/announcements${priorityFilter !== "ALL" ? `?priority=${priorityFilter}` : ""}`
      ),
  });

  const announcements = data?.data ?? [];

  const createMutation = useMutation({
    mutationFn: () =>
      api.post("/announcements", {
        title: title.trim(),
        content: content.trim(),
        priority,
        scope,
        targetDepartment: scope === "DEPARTMENT" ? user?.department : null,
        pinned,
        expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["announcements"] });
      qc.invalidateQueries({ queryKey: ["communication-analytics"] });
      setIsCreating(false);
      setTitle("");
      setContent("");
      toast.success("Announcement broadcasted successfully");
    },
    onError: () => toast.error("Failed to publish announcement"),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/announcements/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["announcements"] });
      toast.success("Announcement archived");
    },
  });

  const filteredAnnouncements = announcements.filter((a) => {
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        a.title.toLowerCase().includes(q) ||
        a.content.toLowerCase().includes(q) ||
        a.author.name.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Top Controls & Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Official Announcement Center
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Critical operational notices, brand directives, and executive briefings.
          </p>
        </div>

        {isManager && (
          <Button onClick={() => setIsCreating(true)} className="h-10 text-xs px-4">
            <Plus className="size-4 mr-1.5" /> Broadcast Announcement
          </Button>
        )}
      </div>

      {/* Broadcast Creation Modal */}
      {isCreating && (
        <Card className="p-6 relative overflow-hidden border-2 border-[#C9A227]/30 bg-white dark:bg-[#1e1d1a]">
          <div className="flex items-center justify-between border-b border-black/[0.06] dark:border-white/[0.08] pb-3 mb-4">
            <div className="flex items-center gap-2">
              <Megaphone className="size-5 text-[#C9A227]" />
              <h3 className="font-bold text-base text-slate-900 dark:text-white">Broadcast New Notice</h3>
            </div>
            <button
              type="button"
              onClick={() => setIsCreating(false)}
              className="text-slate-400 hover:text-slate-700"
            >
              <X className="size-4" />
            </button>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              createMutation.mutate();
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Announcement Headline <span className="text-rose-500">*</span>
              </label>
              <input
                required
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. VIP Head of State Arrival Protocol — Effective Immediately"
                className="w-full rounded-xl border border-black/[0.08] dark:border-white/[0.10] bg-white dark:bg-white/[0.05] p-3 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Priority Level</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as any)}
                  className="w-full rounded-xl border border-black/[0.08] dark:border-white/[0.10] bg-white dark:bg-white/[0.05] p-2.5 text-xs font-semibold"
                >
                  <option value="NORMAL">Normal Notice</option>
                  <option value="IMPORTANT">Important Briefing</option>
                  <option value="CRITICAL">Critical Alert</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Audience Scope</label>
                <select
                  value={scope}
                  onChange={(e) => setScope(e.target.value as any)}
                  className="w-full rounded-xl border border-black/[0.08] dark:border-white/[0.10] bg-white dark:bg-white/[0.05] p-2.5 text-xs font-semibold"
                >
                  <option value="COMPANY">Company-wide (All Properties)</option>
                  <option value="DEPARTMENT">{user?.department} Department Only</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Expiration Date</label>
                <input
                  type="date"
                  value={expiresAt}
                  onChange={(e) => setExpiresAt(e.target.value)}
                  className="w-full rounded-xl border border-black/[0.08] dark:border-white/[0.10] bg-white dark:bg-white/[0.05] p-2.5 text-xs"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Full Directive Body <span className="text-rose-500">*</span>
                </label>
                <button
                  type="button"
                  onClick={() => setShowAiModal(true)}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-[#8B7319] hover:underline cursor-pointer"
                >
                  <Sparkles className="size-3 text-[#C9A227]" /> AI Assist
                </button>
              </div>
              <textarea
                required
                rows={4}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Detail the operational procedures, schedules, and points of contact..."
                className="w-full rounded-xl border border-black/[0.08] dark:border-white/[0.10] bg-white dark:bg-white/[0.05] p-3 text-sm"
              />
            </div>

            <div className="flex items-center justify-between pt-2">
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={pinned}
                  onChange={(e) => setPinned(e.target.checked)}
                  className="size-4 accent-[#C9A227] rounded"
                />
                Pin to top of Announcement Board
              </label>

              <div className="flex gap-2">
                <Button variant="secondary" type="button" onClick={() => setIsCreating(false)}>
                  Cancel
                </Button>
                <Button disabled={createMutation.isPending}>
                  {createMutation.isPending ? "Broadcasting…" : "Send Broadcast"}
                </Button>
              </div>
            </div>
          </form>

          {/* Shared AI Assistant Modal */}
          <CommunicationAiModal
            isOpen={showAiModal}
            onClose={() => setShowAiModal(false)}
            onInsertContent={(generatedText) => setContent(generatedText)}
            currentContent={content || title}
            mode="announcement"
          />
        </Card>
      )}

      {/* Filter & Search Bar */}
      <Card className="p-4">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search announcements…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border border-black/[0.08] dark:border-white/[0.10] bg-white dark:bg-white/[0.05] pl-10 pr-4 py-2 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#C9A227]/40"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <Filter className="size-4 text-slate-400" />
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="rounded-xl border border-black/[0.08] dark:border-white/[0.10] bg-white dark:bg-white/[0.05] px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-white"
            >
              <option value="ALL">All Priorities</option>
              <option value="CRITICAL">🔴 Critical Alerts</option>
              <option value="IMPORTANT">🟡 Important Briefings</option>
              <option value="NORMAL">⚪ Normal Notices</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Announcements List */}
      <div className="space-y-4">
        {isLoading ? (
          <div className="p-8 text-center text-sm text-slate-400">Loading active broadcasts…</div>
        ) : filteredAnnouncements.length === 0 ? (
          <Card className="p-8 text-center">
            <Megaphone className="size-8 text-slate-300 mx-auto mb-2" />
            <p className="font-semibold text-slate-800 dark:text-white text-sm">No announcements posted</p>
            <p className="text-xs text-slate-400 mt-1">All hotel operational notices will appear here.</p>
          </Card>
        ) : (
          filteredAnnouncements.map((a) => {
            const pStyle = PRIORITY_STYLES[a.priority] || PRIORITY_STYLES.NORMAL;
            const Icon = pStyle.icon;
            return (
              <Card
                key={a.id}
                className={`p-6 border-l-4 ${pStyle.border} bg-white dark:bg-[#1e1d1a] shadow-sm hover:shadow-md transition`}
              >
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div className="flex items-center gap-2.5">
                    <div className={`p-2 rounded-xl bg-slate-50 dark:bg-white/[0.04] ${pStyle.iconColor}`}>
                      <Icon className="size-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${pStyle.badge}`}>
                          {a.priority}
                        </span>
                        {a.pinned && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-0.5 text-[10px] font-bold text-[#8B7319]">
                            <Pin className="size-2.5" /> Pinned
                          </span>
                        )}
                        <span className="rounded-full bg-slate-100 dark:bg-white/[0.06] px-2 py-0.5 text-[10px] font-semibold text-slate-500">
                          {a.scope === "COMPANY" ? "Company-wide" : a.targetDepartment}
                        </span>
                      </div>
                      <h3 className="font-bold text-base text-slate-900 dark:text-white mt-1">{a.title}</h3>
                    </div>
                  </div>

                  {isManager && (
                    <button
                      type="button"
                      onClick={() => {
                        if (confirm(`Archive announcement "${a.title}"?`)) deleteMutation.mutate(a.id);
                      }}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  )}
                </div>

                <div className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap pl-11">
                  {a.content}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-black/[0.04] dark:border-white/[0.06] mt-4 pt-3 text-[11px] text-slate-400 pl-11">
                  <div className="flex items-center gap-2">
                    <img
                      src={a.author.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(a.author.name)}&background=C9A227&color=fff`}
                      alt={a.author.name}
                      className="size-5 rounded-full object-cover"
                    />
                    <span>
                      Broadcast by <strong className="text-slate-700 dark:text-slate-200">{a.author.name}</strong> ({a.author.department})
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="flex items-center gap-1">
                      <Calendar className="size-3" />
                      Posted {new Date(a.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                    </span>
                    {a.expiresAt && (
                      <span className="text-amber-700 dark:text-amber-400 font-semibold">
                        Expires {new Date(a.expiresAt).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                </div>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
