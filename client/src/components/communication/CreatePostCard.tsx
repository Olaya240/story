import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Award,
  FileText,
  Globe,
  Image as ImageIcon,
  Layers,
  Paperclip,
  Send,
  Sparkles,
  UserCheck,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/services/api";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { CommunicationAiModal } from "@/components/communication/CommunicationAiModal";

interface Props {
  onPostCreated?: () => void;
  defaultScope?: "COMPANY" | "DEPARTMENT";
}

const BADGES = [
  { label: "Guest Delight", emoji: "🌟", color: "bg-amber-50 text-amber-700 border-amber-200" },
  { label: "Team Player", emoji: "🤝", color: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  { label: "Luxury Standard", emoji: "👑", color: "bg-purple-50 text-purple-700 border-purple-200" },
  { label: "Problem Solver", emoji: "💡", color: "bg-sky-50 text-sky-700 border-sky-200" },
];

export function CreatePostCard({ onPostCreated, defaultScope = "COMPANY" }: Props) {
  const { user } = useAuth();
  const qc = useQueryClient();

  const [content, setContent] = useState("");
  const [scope, setScope] = useState<"COMPANY" | "DEPARTMENT">(defaultScope);
  const [postType, setPostType] = useState<"POST" | "RECOGNITION">("POST");
  const [selectedBadge, setSelectedBadge] = useState(BADGES[0]?.label || "Guest Delight");
  const [recognitionTo, setRecognitionTo] = useState("");
  const [attachments, setAttachments] = useState<{ fileName: string; fileUrl: string; fileType: string; fileSize: number }[]>([]);
  const [showAttachInput, setShowAttachInput] = useState(false);
  const [attachUrl, setAttachUrl] = useState("");
  const [attachName, setAttachName] = useState("");
  const [showAiModal, setShowAiModal] = useState(false);

  const isManager = ["ADMINISTRATOR", "HR_MANAGER", "DEPARTMENT_MANAGER"].includes(user?.role ?? "");

  const createPostMutation = useMutation({
    mutationFn: () =>
      api.post("/posts", {
        content: content.trim(),
        scope,
        targetDepartment: scope === "DEPARTMENT" ? user?.department : null,
        type: postType,
        recognitionBadge: postType === "RECOGNITION" ? selectedBadge : null,
        recognitionToId: postType === "RECOGNITION" ? recognitionTo : null,
        attachments: attachments.length ? attachments : undefined,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["posts"] });
      qc.invalidateQueries({ queryKey: ["communication-analytics"] });
      setContent("");
      setAttachments([]);
      setRecognitionTo("");
      setPostType("POST");
      toast.success(postType === "RECOGNITION" ? "Recognition celebration published! 🎉" : "Post shared to the feed");
      if (onPostCreated) onPostCreated();
    },
    onError: () => toast.error("Failed to publish post"),
  });

  const addAttachment = () => {

    if (!attachUrl.trim()) return;
    const name = attachName.trim() || attachUrl.split("/").pop() || "Document";
    const type = attachUrl.match(/\.(jpeg|jpg|gif|png|webp)/i) ? "image" : "document";
    setAttachments([...attachments, { fileName: name, fileUrl: attachUrl.trim(), fileType: type, fileSize: 1024 * 50 }]);
    setAttachUrl("");
    setAttachName("");
    setShowAttachInput(false);
  };

  const removeAttachment = (idx: number) => {
    setAttachments(attachments.filter((_, i) => i !== idx));
  };

  return (
    <Card className="p-5 shadow-sm border border-black/[0.07] dark:border-white/[0.09] bg-white dark:bg-[#1e1d1a]">
      {/* Author Bar */}
      <div className="flex items-center gap-3 mb-3">
        <img
          src={user?.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.name || "User")}&background=C9A227&color=fff`}
          alt={user?.name}
          className="size-10 rounded-full object-cover ring-2 ring-[#C9A227]/20 flex-shrink-0"
        />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{user?.name}</p>
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span>{user?.title || "Hospitality Professional"}</span>
            <span>•</span>
            <span className="text-[#C9A227] font-medium">{user?.department}</span>
          </div>
        </div>

        {/* Scope Pill Toggle */}
        <div className="flex items-center rounded-full border border-black/[0.08] dark:border-white/[0.10] bg-slate-50 dark:bg-white/[0.04] p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setScope("COMPANY")}
            className={`flex items-center gap-1 px-3 py-1 rounded-full font-semibold transition ${
              scope === "COMPANY"
                ? "bg-white dark:bg-white/10 text-slate-900 dark:text-white shadow-xs"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            <Globe className="size-3 text-[#C9A227]" /> Company
          </button>
          <button
            type="button"
            onClick={() => setScope("DEPARTMENT")}
            className={`flex items-center gap-1 px-3 py-1 rounded-full font-semibold transition ${
              scope === "DEPARTMENT"
                ? "bg-white dark:bg-white/10 text-slate-900 dark:text-white shadow-xs"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            <Layers className="size-3 text-sky-600" /> {user?.department || "Dept"}
          </button>
        </div>
      </div>

      {/* Post Type Selector Tabs */}
      <div className="flex items-center gap-2 mb-3 border-b border-black/[0.05] dark:border-white/[0.07] pb-2.5">
        <button
          type="button"
          onClick={() => setPostType("POST")}
          className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition ${
            postType === "POST"
              ? "bg-[#201c10] text-white dark:bg-white dark:text-slate-950"
              : "text-slate-500 hover:bg-black/[0.04] dark:hover:bg-white/[0.05]"
          }`}
        >
          <FileText className="size-3.5" /> General Post
        </button>
        <button
          type="button"
          onClick={() => setPostType("RECOGNITION")}
          className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition ${
            postType === "RECOGNITION"
              ? "bg-[#C9A227] text-white"
              : "text-slate-500 hover:bg-[#C9A227]/10 hover:text-[#C9A227]"
          }`}
        >
          <Award className="size-3.5" /> Kudos &amp; Recognition
        </button>
      </div>

      {/* Recognition Customization Bar */}
      {postType === "RECOGNITION" && (
        <div className="mb-3 space-y-3 rounded-2xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-800/40 p-3.5">
          <div className="flex flex-col sm:flex-row items-center gap-3">
            <div className="w-full sm:w-1/2">
              <label className="block text-[11px] font-semibold text-amber-800 dark:text-amber-300 uppercase tracking-wider mb-1">
                Recognize Colleague
              </label>
              <input
                type="text"
                value={recognitionTo}
                onChange={(e) => setRecognitionTo(e.target.value)}
                placeholder="Type name (e.g. Maria Santos)"
                className="w-full rounded-xl border border-amber-200 dark:border-amber-800/60 bg-white dark:bg-[#201c10] px-3 py-1.5 text-xs text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-[#C9A227]"
              />
            </div>
            <div className="w-full sm:w-1/2">
              <label className="block text-[11px] font-semibold text-amber-800 dark:text-amber-300 uppercase tracking-wider mb-1">
                Badge Award
              </label>
              <div className="flex flex-wrap gap-1.5">
                {BADGES.map((b) => (
                  <button
                    key={b.label}
                    type="button"
                    onClick={() => setSelectedBadge(b.label)}
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold border transition ${
                      selectedBadge === b.label
                        ? `${b.color} ring-1 ring-current shadow-2xs`
                        : "bg-white dark:bg-white/[0.05] text-slate-500 border-black/[0.08] dark:border-white/[0.10]"
                    }`}
                  >
                    {b.emoji} {b.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Text Area */}
      <div className="relative">
        <textarea
          rows={postType === "RECOGNITION" ? 2 : 3}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder={
            postType === "RECOGNITION"
              ? "Share what made their hospitality contribution extraordinary… (@mention colleagues)"
              : "Share news, service wins, or team milestones with your hotel colleagues… (@mention enabled)"
          }
          className="w-full resize-none rounded-2xl border border-black/[0.08] dark:border-white/[0.10] bg-white dark:bg-white/[0.04] p-3.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#C9A227]/40 focus:border-[#C9A227]/60 transition"
        />
      </div>

      {/* Attachment Previews */}
      {attachments.length > 0 && (
        <div className="flex flex-wrap gap-2 mt-2">
          {attachments.map((att, idx) => (
            <div
              key={idx}
              className="flex items-center gap-1.5 rounded-xl border border-black/[0.08] dark:border-white/[0.10] bg-slate-50 dark:bg-white/[0.05] px-2.5 py-1 text-xs text-slate-700 dark:text-slate-300"
            >
              {att.fileType === "image" ? <ImageIcon className="size-3.5 text-emerald-600" /> : <Paperclip className="size-3.5 text-[#C9A227]" />}
              <span className="max-w-[140px] truncate font-medium">{att.fileName}</span>
              <button
                type="button"
                onClick={() => removeAttachment(idx)}
                className="text-slate-400 hover:text-rose-500 ml-1"
              >
                <X className="size-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Attachment Input Form */}
      {showAttachInput && (
        <div className="mt-2.5 flex flex-col sm:flex-row items-center gap-2 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-black/[0.06] dark:border-white/[0.08] p-2.5">
          <input
            type="url"
            value={attachUrl}
            onChange={(e) => setAttachUrl(e.target.value)}
            placeholder="Attachment URL (https://images... or document link)"
            className="flex-1 rounded-lg border border-black/[0.08] dark:border-white/[0.10] bg-white dark:bg-white/[0.05] px-3 py-1.5 text-xs text-slate-900 dark:text-white outline-none"
          />
          <input
            type="text"
            value={attachName}
            onChange={(e) => setAttachName(e.target.value)}
            placeholder="Label (optional)"
            className="w-full sm:w-32 rounded-lg border border-black/[0.08] dark:border-white/[0.10] bg-white dark:bg-white/[0.05] px-3 py-1.5 text-xs text-slate-900 dark:text-white outline-none"
          />
          <div className="flex gap-1 w-full sm:w-auto justify-end">
            <Button variant="secondary" className="h-7 text-xs px-2.5" onClick={() => setShowAttachInput(false)}>
              Cancel
            </Button>
            <Button className="h-7 text-xs px-3" onClick={addAttachment}>
              Add
            </Button>
          </div>
        </div>
      )}

      {/* Bottom Bar: Action buttons */}
      <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-black/[0.04] dark:border-white/[0.06]">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowAttachInput(!showAttachInput)}
            className="flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition"
          >
            <Paperclip className="size-3.5 text-[#C9A227]" /> Attach
          </button>
          <button
            type="button"
            onClick={() => setShowAiModal(true)}
            className="flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold text-[#8B7319] bg-amber-500/10 hover:bg-amber-500/20 transition cursor-pointer"
          >
            <Sparkles className="size-3.5 text-[#C9A227]" /> AI Assist
          </button>
        </div>

        <Button
          onClick={() => createPostMutation.mutate()}
          disabled={!content.trim() || createPostMutation.isPending}
          className="h-9 px-4 text-xs font-semibold"
        >
          <Send className="size-3.5 mr-1" />
          {createPostMutation.isPending ? "Sharing…" : "Publish Post"}
        </Button>
      </div>

      {/* Shared Platform AI Assistant Modal */}
      <CommunicationAiModal
        isOpen={showAiModal}
        onClose={() => setShowAiModal(false)}
        onInsertContent={(generatedText) => setContent(generatedText)}
        currentContent={content}
        mode={postType === "RECOGNITION" ? "recognition" : "post"}
      />
    </Card>
  );
}
