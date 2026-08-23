import { useState, useRef } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Award,
  Download,
  FileText,
  Heart,
  Image as ImageIcon,
  MessageSquare,
  MoreHorizontal,
  Pin,
  Reply,
  Send,
  Share2,
  Smile,
  Sparkles,
  ThumbsUp,
  Trash2,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/services/api";
import { useAuth } from "@/contexts/AuthContext";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

export type ReactionType = "LIKE" | "CELEBRATE" | "LOVE" | "SUPPORT" | "INSIGHTFUL";

export interface PostData {
  id: string;
  title?: string | null;
  content: string;
  scope: string;
  targetDepartment?: string | null;
  status: string;
  pinned: boolean;
  type: string;
  recognitionBadge?: string | null;
  recognitionToId?: string | null;
  author: {
    id: string;
    name: string;
    title: string;
    avatar?: string | null;
    department: string;
  };
  reactionCounts: Record<string, number>;
  totalReactions: number;
  userReaction?: ReactionType | null;
  commentsCount: number;
  comments: {
    id: string;
    content: string;
    createdAt: string;
    author: {
      id: string;
      name: string;
      title: string;
      avatar?: string | null;
      department: string;
    };
    replies: {
      id: string;
      content: string;
      createdAt: string;
      author: {
        id: string;
        name: string;
        title: string;
        avatar?: string | null;
        department: string;
      };
    }[];
  }[];
  attachments: {
    id: string;
    fileName: string;
    fileUrl: string;
    fileType: string;
    fileSize: number;
  }[];
  createdAt: string;
  updatedAt: string;
}

// ── Vector Reaction Icons ─────────────────────────────────────────
function ReactionIcon({ type, className = "size-5" }: { type: ReactionType; className?: string }) {
  switch (type) {
    case "LIKE":
      return (
        <span className={`inline-flex items-center justify-center rounded-full bg-gradient-to-tr from-[#0a66c2] to-[#0077b5] text-white shadow-xs shrink-0 ${className}`}>
          <svg className="size-[58%]" viewBox="0 0 24 24" fill="currentColor">
            <path d="M1 21h4V9H1v12zm22-11c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L14.17 1 7.59 7.59C7.22 7.95 7 8.45 7 9v10c0 1.1.9 2 2 2h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-2z" />
          </svg>
        </span>
      );
    case "CELEBRATE":
      return (
        <span className={`inline-flex items-center justify-center rounded-full bg-gradient-to-tr from-[#057642] to-[#45a230] text-white shadow-xs shrink-0 ${className}`}>
          <svg className="size-[58%]" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 14.5v-2h-2v2H9v-4h2v-2H9V6.5l3.5 3.5L16 6.5V10h-2v2h2v4h-3z" />
            <circle cx="7" cy="8" r="1.5" />
            <circle cx="17" cy="8" r="1.5" />
          </svg>
        </span>
      );
    case "LOVE":
      return (
        <span className={`inline-flex items-center justify-center rounded-full bg-gradient-to-tr from-[#df2040] to-[#f43f5e] text-white shadow-xs shrink-0 ${className}`}>
          <svg className="size-[58%]" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
          </svg>
        </span>
      );
    case "SUPPORT":
      return (
        <span className={`inline-flex items-center justify-center rounded-full bg-gradient-to-tr from-[#7c3aed] to-[#a855f7] text-white shadow-xs shrink-0 ${className}`}>
          <svg className="size-[58%]" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm1 14.5h-2v-2h2zm0-4h-2V7h2z" />
            <circle cx="9" cy="9" r="1.5" fill="#fff" />
            <circle cx="15" cy="9" r="1.5" fill="#fff" />
            <path d="M9 14c1.5 1.5 4.5 1.5 6 0" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" fill="none" />
          </svg>
        </span>
      );
    case "INSIGHTFUL":
      return (
        <span className={`inline-flex items-center justify-center rounded-full bg-gradient-to-tr from-[#d97706] to-[#f59e0b] text-white shadow-xs shrink-0 ${className}`}>
          <svg className="size-[58%]" viewBox="0 0 24 24" fill="currentColor">
            <path d="M9 21c0 .55.45 1 1 1h4c.55 0 1-.45 1-1v-1H9v1zm3-19C8.14 2 5 5.14 5 9c0 2.38 1.19 4.47 3 5.74V17c0 .55.45 1 1 1h6c.55 0 1-.45 1-1v-2.26c1.81-1.27 3-3.36 3-5.74 0-3.86-3.14-7-7-7zm2.85 11.1l-.85.6V16h-4v-1.3l-.85-.6C7.8 13.16 7 11.18 7 9c0-2.76 2.24-5 5-5s5 2.24 5 5c0 2.18-.8 4.16-2.15 5.1z" />
          </svg>
        </span>
      );
  }
}

const REACTIONS: {
  type: ReactionType;
  label: string;
  activeColor: string;
}[] = [
  { type: "LIKE", label: "Like", activeColor: "text-[#0a66c2] dark:text-blue-400" },
  { type: "CELEBRATE", label: "Celebrate", activeColor: "text-[#057642] dark:text-emerald-400" },
  { type: "LOVE", label: "Love", activeColor: "text-[#df2040] dark:text-rose-400" },
  { type: "SUPPORT", label: "Support", activeColor: "text-[#7c3aed] dark:text-purple-400" },
  { type: "INSIGHTFUL", label: "Insightful", activeColor: "text-[#d97706] dark:text-amber-400" },
];

export function PostCard({ post }: { post: PostData }) {
  const { user } = useAuth();
  const qc = useQueryClient();

  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [replyingToId, setReplyingToId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [showReactionPicker, setShowReactionPicker] = useState(false);
  const reactionCloseTimeout = useRef<NodeJS.Timeout | null>(null);

  const isAuthor = user?.id === post.author.id;
  const isManager = ["ADMINISTRATOR", "HR_MANAGER"].includes(user?.role ?? "");

  // Reaction mutation
  const reactionMutation = useMutation({
    mutationFn: (type: ReactionType) => api.post(`/posts/${post.id}/reactions`, { type }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["posts"] });
      qc.invalidateQueries({ queryKey: ["communication-analytics"] });
      setShowReactionPicker(false);
    },
    onError: () => toast.error("Failed to register reaction"),
  });

  // Comment mutation
  const commentMutation = useMutation({
    mutationFn: ({ content, parentId }: { content: string; parentId?: string }) =>
      api.post(`/posts/${post.id}/comments`, { content, parentId }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["posts"] });
      qc.invalidateQueries({ queryKey: ["communication-analytics"] });
      setCommentText("");
      setReplyingToId(null);
      setReplyText("");
      toast.success("Comment added");
    },
    onError: () => toast.error("Failed to add comment"),
  });

  // Delete post mutation
  const deletePostMutation = useMutation({
    mutationFn: () => api.delete(`/posts/${post.id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["posts"] });
      qc.invalidateQueries({ queryKey: ["communication-analytics"] });
      toast.success("Post deleted");
    },
    onError: () => toast.error("Failed to delete post"),
  });

  // Delete comment mutation
  const deleteCommentMutation = useMutation({
    mutationFn: (commentId: string) => api.delete(`/posts/${post.id}/comments/${commentId}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["posts"] });
      toast.success("Comment removed");
    },
  });

  const activeReactionObj = REACTIONS.find((r) => r.type === post.userReaction);

  return (
    <Card className="p-6 shadow-sm border border-black/[0.07] dark:border-white/[0.09] bg-white dark:bg-[#1e1d1a] hover:shadow-md transition-all">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="flex items-center gap-3">
          <img
            src={post.author.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(post.author.name)}&background=C9A227&color=fff`}
            alt={post.author.name}
            className="size-11 rounded-full object-cover ring-2 ring-black/[0.05] dark:ring-white/[0.10] flex-shrink-0"
          />
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-slate-900 dark:text-white">{post.author.name}</span>
              {post.pinned && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-0.5 text-[10px] font-bold text-[#8B7319] dark:text-[#C9A227]">
                  <Pin className="size-2.5" /> Pinned
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {post.author.title} • <span className="font-medium text-[#C9A227]">{post.author.department}</span>
            </p>
            <p className="text-[11px] text-slate-400">
              {new Date(post.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
            </p>
          </div>
        </div>

        {/* Scope Badge & Delete Action */}
        <div className="flex items-center gap-2 flex-shrink-0">
          {/* Scope badge */}
          <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-semibold tracking-wide uppercase ${
            post.scope === "COMPANY"
              ? "border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-800/60 dark:bg-sky-950/40 dark:text-sky-300"
              : "border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-800/60 dark:bg-violet-950/40 dark:text-violet-300"
          }`}>
            {post.scope === "COMPANY" ? (
              <>
                <svg className="size-2.5" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                  <path d="M8 0a8 8 0 1 0 0 16A8 8 0 0 0 8 0Zm0 1.5A6.5 6.5 0 0 1 14.5 8c0 .47-.05.93-.14 1.37-.37-.26-.9-.5-1.67-.68-.46-.11-.96-.18-1.47-.2a11.3 11.3 0 0 0-.34-2.9c.48-.17.88-.39 1.13-.67A6.47 6.47 0 0 1 14.5 8a6.47 6.47 0 0 1-.49 2.49c-.25-.28-.65-.5-1.13-.67A11.3 11.3 0 0 0 13.22 8H8.75V6.53c.5-.02 1-.09 1.47-.2.77-.18 1.3-.42 1.67-.68A6.47 6.47 0 0 0 8 1.5ZM7.25 6.53V8H2.78a11.3 11.3 0 0 0-.34 1.82c-.48.17-.88.39-1.13.67A6.47 6.47 0 0 1 1.5 8a6.47 6.47 0 0 1 2.39-5.02c.25.28.65.5 1.13.67a11.3 11.3 0 0 0-.34 2.88H7.25Z"/>
                </svg>
                Global
              </>
            ) : (
              <>
                <Users className="size-2.5" />
                {post.targetDepartment || "Dept"}
              </>
            )}
          </span>

          {/* Delete button */}
          {(isAuthor || isManager) && (
            <button
              type="button"
              onClick={() => {
                if (confirm("Delete this post?")) deletePostMutation.mutate();
              }}
              title="Delete post"
              aria-label="Delete post"
              className="group relative flex size-7 items-center justify-center rounded-lg border border-transparent text-slate-400 transition-all duration-150 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 active:scale-95 dark:hover:border-rose-800/50 dark:hover:bg-rose-950/30 dark:hover:text-rose-400"
            >
              <Trash2 className="size-3.5 transition-transform duration-150 group-hover:scale-110" />
            </button>
          )}
        </div>
      </div>

      {/* Recognition Banner Highlight */}
      {post.type === "RECOGNITION" && (
        <div className="mb-4 rounded-2xl bg-gradient-to-r from-amber-50 via-amber-100/40 to-transparent dark:from-amber-950/40 dark:via-amber-900/10 dark:to-transparent border-l-4 border-[#C9A227] p-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-xl bg-[#C9A227] text-white shadow-sm">
              <Award className="size-5" />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#8B7319] dark:text-[#C9A227]">
                Kudos Celebration Award
              </p>
              <p className="text-xs font-semibold text-slate-800 dark:text-white">
                Honoring <span className="text-[#C9A227]">{post.recognitionToId || "Team Member"}</span> with{" "}
                <span className="underline decoration-[#C9A227]">{post.recognitionBadge || "Service Excellence"}</span>
              </p>
            </div>
          </div>
          <Sparkles className="size-5 text-[#C9A227] animate-pulse" />
        </div>
      )}

      {/* Post Content */}
      <div className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed space-y-2 whitespace-pre-wrap">
        {post.content}
      </div>

      {/* Attachments Section */}
      {post.attachments.length > 0 && (
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {post.attachments.map((att) => (
            <div
              key={att.id}
              className="group/att flex items-center justify-between rounded-xl border border-black/[0.07] dark:border-white/[0.08] bg-slate-50 dark:bg-white/[0.03] p-2.5 hover:bg-[#FAF5E6] transition"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {att.fileType === "image" ? (
                  <ImageIcon className="size-4 text-emerald-600 shrink-0" />
                ) : (
                  <FileText className="size-4 text-[#C9A227] shrink-0" />
                )}
                <span className="text-xs font-medium text-slate-800 dark:text-slate-200 truncate">{att.fileName}</span>
              </div>
              <a
                href={att.fileUrl}
                target="_blank"
                rel="noreferrer"
                className="p-1 rounded-lg text-slate-400 hover:text-[#C9A227] group-hover/att:text-[#C9A227]"
              >
                <Download className="size-3.5" />
              </a>
            </div>
          ))}
        </div>
      )}

      {/* Reactions Bar Summary */}
      <div className="mt-4 flex items-center justify-between border-t border-black/[0.05] dark:border-white/[0.07] pt-3 text-xs text-slate-500">
        <div className="flex items-center gap-1.5">
          {post.totalReactions > 0 ? (
            <div className="flex items-center gap-1.5">
              <div className="flex -space-x-1 items-center">
                {Object.keys(post.reactionCounts)
                  .slice(0, 3)
                  .map((type) => (
                    <ReactionIcon key={type} type={type as ReactionType} className="size-4 ring-2 ring-white dark:ring-[#1e1d1a]" />
                  ))}
              </div>
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                {post.totalReactions}
              </span>
            </div>
          ) : (
            <span className="text-slate-400 italic text-[11px]">Be the first to react</span>
          )}
        </div>

        <button
          type="button"
          onClick={() => setShowComments(!showComments)}
          className="flex items-center gap-1.5 text-slate-500 hover:text-slate-800 dark:hover:text-white transition font-medium cursor-pointer"
        >
          <MessageSquare className="size-3.5 text-slate-400" />
          <span>
            {post.commentsCount} {post.commentsCount === 1 ? "comment" : "comments"}
          </span>
        </button>
      </div>

      {/* Action Buttons: React / Comment */}
      <div className="relative mt-2 grid grid-cols-2 gap-2 border-t border-black/[0.05] dark:border-white/[0.07] pt-1.5">
        {/* Reaction Hover Menu Container */}
        <div
          className="relative"
          onMouseEnter={() => {
            if (reactionCloseTimeout.current) clearTimeout(reactionCloseTimeout.current);
            setShowReactionPicker(true);
          }}
          onMouseLeave={() => {
            reactionCloseTimeout.current = setTimeout(() => {
              setShowReactionPicker(false);
            }, 300);
          }}
        >
          <button
            type="button"
            onClick={() => {
              if (post.userReaction) {
                reactionMutation.mutate(post.userReaction);
              } else {
                reactionMutation.mutate("LIKE");
              }
            }}
            className={`w-full flex items-center justify-center gap-2 rounded-xl py-2 text-xs font-semibold transition-all duration-150 cursor-pointer active:scale-95 hover:bg-slate-100 dark:hover:bg-white/[0.06] ${
              activeReactionObj
                ? `${activeReactionObj.activeColor} font-bold`
                : "text-slate-600 dark:text-slate-300"
            }`}
          >
            {post.userReaction ? (
              <ReactionIcon type={post.userReaction} className="size-4.5" />
            ) : (
              <ThumbsUp className="size-4 text-slate-500 transition-transform duration-150 group-hover:scale-110" />
            )}
            <span>{activeReactionObj?.label || "Like"}</span>
          </button>

          {/* Reaction Floating Pill Popover */}
          {showReactionPicker && (
            <div
              className="absolute bottom-full left-0 mb-2 flex items-center gap-1.5 rounded-full border border-black/10 dark:border-white/15 bg-white/95 dark:bg-[#1a1916]/95 backdrop-blur-xl px-3 py-1.5 shadow-[0_12px_28px_rgba(0,0,0,0.18)] z-30 animate-in fade-in zoom-in-95 slide-in-from-bottom-2 duration-150"
              onMouseEnter={() => {
                if (reactionCloseTimeout.current) clearTimeout(reactionCloseTimeout.current);
              }}
              onMouseLeave={() => setShowReactionPicker(false)}
            >
              {REACTIONS.map((r) => (
                <div key={r.type} className="group/react relative">
                  {/* Hover Tooltip Badge */}
                  <div className="pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 opacity-0 group-hover/react:opacity-100 transition-all duration-150 transform group-hover/react:-translate-y-0.5 z-40">
                    <span className="rounded-full bg-slate-900/90 dark:bg-white/90 text-white dark:text-slate-900 px-2 py-0.5 text-[10px] font-bold shadow-lg backdrop-blur-sm whitespace-nowrap">
                      {r.label}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      reactionMutation.mutate(r.type);
                    }}
                    className={`flex size-9.5 items-center justify-center rounded-full transition-all duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:scale-135 hover:-translate-y-2 cursor-pointer p-0.5 ${
                      post.userReaction === r.type ? "ring-2 ring-[#C9A227] ring-offset-2 dark:ring-offset-slate-900" : ""
                    }`}
                    title={r.label}
                  >
                    <ReactionIcon type={r.type} className="size-8" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => setShowComments(!showComments)}
          className="w-full flex items-center justify-center gap-2 rounded-xl py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-all cursor-pointer active:scale-95"
        >
          <MessageSquare className="size-4 text-slate-500" />
          <span>Comment</span>
        </button>
      </div>

      {/* Comments Section */}
      {showComments && (
        <div className="mt-4 space-y-3.5 border-t border-black/[0.05] dark:border-white/[0.07] pt-4">
          {/* Add Top-level Comment */}
          <div className="flex items-center gap-2.5">
            <img
              src={user?.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.name || "U")}&background=C9A227&color=fff`}
              alt={user?.name}
              className="size-7 rounded-full object-cover shrink-0"
            />
            <div className="flex-1 flex items-center gap-2 rounded-xl border border-black/[0.08] dark:border-white/[0.10] bg-slate-50 dark:bg-white/[0.03] px-3 py-1.5">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && commentText.trim()) {
                    commentMutation.mutate({ content: commentText.trim() });
                  }
                }}
                placeholder="Write a supportive reply or comment…"
                className="w-full bg-transparent text-xs text-slate-900 dark:text-white outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  if (commentText.trim()) commentMutation.mutate({ content: commentText.trim() });
                }}
                disabled={!commentText.trim() || commentMutation.isPending}
                className="text-[#C9A227] hover:text-[#8B7319] disabled:opacity-40"
              >
                <Send className="size-3.5" />
              </button>
            </div>
          </div>

          {/* Comment List */}
          <div className="space-y-3 pt-1">
            {post.comments.map((c) => (
              <div key={c.id} className="space-y-2">
                <div className="flex items-start gap-2.5 group/comment">
                  <img
                    src={c.author.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(c.author.name)}&background=C9A227&color=fff`}
                    alt={c.author.name}
                    className="size-7 rounded-full object-cover shrink-0 mt-0.5"
                  />
                  <div className="flex-1 rounded-2xl bg-slate-50 dark:bg-white/[0.03] p-3 text-xs">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-semibold text-slate-900 dark:text-white">{c.author.name}</span>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] text-slate-400">
                          {new Date(c.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                        </span>
                        {(user?.id === c.author.id || isManager) && (
                          <button
                            type="button"
                            onClick={() => deleteCommentMutation.mutate(c.id)}
                            className="opacity-0 group-hover/comment:opacity-100 text-slate-400 hover:text-rose-500 transition"
                          >
                            <Trash2 className="size-3" />
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="text-slate-700 dark:text-slate-300">{c.content}</p>
                    <button
                      type="button"
                      onClick={() => setReplyingToId(replyingToId === c.id ? null : c.id)}
                      className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-bold text-[#8B7319] hover:underline"
                    >
                      <Reply className="size-2.5" /> Reply
                    </button>
                  </div>
                </div>

                {/* Nested Replies (1-level depth) */}
                {c.replies && c.replies.length > 0 && (
                  <div className="ml-9 space-y-2 pl-3 border-l-2 border-slate-200 dark:border-white/[0.08]">
                    {c.replies.map((rep) => (
                      <div key={rep.id} className="flex items-start gap-2 group/reply">
                        <img
                          src={rep.author.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(rep.author.name)}&background=C9A227&color=fff`}
                          alt={rep.author.name}
                          className="size-6 rounded-full object-cover shrink-0 mt-0.5"
                        />
                        <div className="flex-1 rounded-xl bg-slate-100/70 dark:bg-white/[0.02] p-2.5 text-xs">
                          <div className="flex items-center justify-between mb-0.5">
                            <span className="font-semibold text-slate-900 dark:text-white">{rep.author.name}</span>
                            {(user?.id === rep.author.id || isManager) && (
                              <button
                                type="button"
                                onClick={() => deleteCommentMutation.mutate(rep.id)}
                                className="opacity-0 group-hover/reply:opacity-100 text-slate-400 hover:text-rose-500 transition"
                              >
                                <Trash2 className="size-2.5" />
                              </button>
                            )}
                          </div>
                          <p className="text-slate-700 dark:text-slate-300 text-[11px]">{rep.content}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Reply Input */}
                {replyingToId === c.id && (
                  <div className="ml-9 flex items-center gap-2 rounded-xl border border-black/[0.08] dark:border-white/[0.10] bg-white dark:bg-white/[0.04] p-1.5 pl-3">
                    <input
                      type="text"
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder={`Reply to ${c.author.name}…`}
                      className="flex-1 bg-transparent text-xs text-slate-900 dark:text-white outline-none"
                    />
                    <Button
                      className="h-7 text-xs px-2.5"
                      disabled={!replyText.trim() || commentMutation.isPending}
                      onClick={() => {
                        if (replyText.trim()) {
                          commentMutation.mutate({ content: replyText.trim(), parentId: c.id });
                        }
                      }}
                    >
                      Reply
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}
