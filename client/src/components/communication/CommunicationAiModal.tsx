import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import {
  Sparkles,
  Loader2,
  Wand2,
  Check,
  RefreshCw,
  Copy,
  X,
  Award,
  Building2,
  Layers,
  Volume2,
  Languages,
  Scissors,
  Maximize2,
  ShieldCheck,
  Clock,
  Send,
} from "lucide-react";
import { toast } from "sonner";
import { aiService } from "@/services/aiService";
import { Button } from "@/components/ui/Button";

export interface CommunicationAiModalProps {
  isOpen: boolean;
  onClose: () => void;
  onInsertContent: (generatedText: string) => void;
  currentContent?: string;
  defaultAction?: string;
  mode?: "post" | "announcement" | "recognition";
}

interface ActionPreset {
  id: string;
  label: string;
  icon: any;
  action: string;
  placeholder: string;
  defaultPrompt: (currentText: string) => string;
}

const ACTION_PRESETS: ActionPreset[] = [
  {
    id: "announcement",
    label: "Announcement",
    icon: Volume2,
    action: "generate_announcement",
    placeholder: "Describe the announcement, event, operational update, or executive communication...",
    defaultPrompt: (text) => text || "Quarterly Hospitality Standards & Safety Guidelines",
  },
  {
    id: "company_update",
    label: "Company Update",
    icon: Building2,
    action: "generate_company_update",
    placeholder: "Describe the company achievement, milestone, property success, or business update...",
    defaultPrompt: (text) => text || "100% Guest Satisfaction rating achieved across all properties this week",
  },
  {
    id: "department_update",
    label: "Department Update",
    icon: Layers,
    action: "generate_department_update",
    placeholder: "Describe the department accomplishment, operational improvement, or team update...",
    defaultPrompt: (text) => text || "Front Office shift transition and suite readiness procedures",
  },
  {
    id: "recognition",
    label: "Recognition",
    icon: Award,
    action: "generate_recognition",
    placeholder: "Describe the employee or team achievement you want to recognize...",
    defaultPrompt: (text) => text || "Sarah Jenkins for outstanding poise during VIP check-in",
  },
  {
    id: "rewrite_pro",
    label: "Rewrite",
    icon: Wand2,
    action: "rewrite_professional",
    placeholder: "Paste the content you want to rewrite professionally...",
    defaultPrompt: (text) => text || "Please check room readiness before 2pm today.",
  },
  {
    id: "improve_tone",
    label: "Improve Tone",
    icon: Sparkles,
    action: "improve_tone",
    placeholder: "Paste the content that needs a more professional hospitality tone...",
    defaultPrompt: (text) => text || "Make sure everyone attends the morning meeting.",
  },
  {
    id: "shorten",
    label: "Shorten",
    icon: Scissors,
    action: "shorten_content",
    placeholder: "Paste the content to create a shorter version...",
    defaultPrompt: (text) => text,
  },
  {
    id: "expand",
    label: "Expand",
    icon: Maximize2,
    action: "expand_content",
    placeholder: "Paste the content and AI will create a more detailed version...",
    defaultPrompt: (text) => text,
  },
  {
    id: "translate",
    label: "Translate",
    icon: Languages,
    action: "translate_content",
    placeholder: "Paste the content and select the target language...",
    defaultPrompt: (text) => text,
  },
];

export function CommunicationAiModal({
  isOpen,
  onClose,
  onInsertContent,
  currentContent = "",
  mode = "post",
}: CommunicationAiModalProps) {
  const initialPreset: ActionPreset =
    mode === "announcement"
      ? ACTION_PRESETS[0]!
      : mode === "recognition"
      ? ACTION_PRESETS[3]!
      : ACTION_PRESETS[1]!;

  const [selectedPreset, setSelectedPreset] = useState<ActionPreset>(initialPreset);
  const [promptInput, setPromptInput] = useState(currentContent || initialPreset.defaultPrompt(currentContent));
  const [generatedOutput, setGeneratedOutput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [agentMeta, setAgentMeta] = useState<{
    agent?: string;
    confidence?: number;
    sources?: string[];
    timestamp?: string;
  } | null>(null);

  const modalRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);

  // Keyboard accessibility: Escape to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  // Focus textarea when modal opens or preset changes
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        textareaRef.current?.focus();
      }, 50);
    }
  }, [isOpen, selectedPreset]);

  // Scroll to preview after generation
  useEffect(() => {
    if (generatedOutput && previewRef.current) {
      previewRef.current.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [generatedOutput]);

  if (!isOpen) return null;

  const handleGenerate = async () => {
    if (!promptInput.trim()) {
      toast.error("Please enter context or draft text");
      return;
    }

    setIsLoading(true);
    setCopied(false);

    try {
      const res = await aiService.chat(promptInput.trim(), selectedPreset.action);
      setGeneratedOutput(res.answer);

      const rawSources = res.sources || [];
      const formattedSources = rawSources.map((s: any) =>
        typeof s === "string" ? s : s.title || JSON.stringify(s)
      );

      const now = new Date();
      const timeStr = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

      setAgentMeta({
        agent: res.agent || "StoryAssistant",
        confidence: res.confidence || 0.95,
        sources: formattedSources,
        timestamp: timeStr,
      });
      toast.success("AI draft prepared!");
    } catch (err: any) {
      toast.error(err.message || "Failed to generate AI content");
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!generatedOutput.trim()) return;
    try {
      await navigator.clipboard.writeText(generatedOutput.trim());
      setCopied(true);
      toast.success("Copied to clipboard!");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Failed to copy text");
    }
  };

  const handleApply = () => {
    if (!generatedOutput.trim()) return;
    onInsertContent(generatedOutput.trim());
    toast.success(mode === "announcement" ? "Inserted into announcement directive!" : "Inserted into post composer!");
    onClose();
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={modalRef}
        className="bg-white dark:bg-[#181714] w-full max-w-[800px] max-h-[80vh] rounded-2xl shadow-2xl border border-stone-200 dark:border-white/[0.08] overflow-hidden flex flex-col transition-all"
      >
        {/* ─── STICKY HEADER ─── */}
        <header className="sticky top-0 z-10 px-6 py-4 border-b border-slate-100 dark:border-white/[0.08] bg-white/95 dark:bg-[#181714]/95 backdrop-blur-md flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="size-9 rounded-xl bg-[#C9A227] flex items-center justify-center text-white shadow-sm ring-2 ring-[#C9A227]/20">
              <Sparkles className="size-5" />
            </div>
            <div>
              <h2 id="ai-modal-title" className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                Story AI Communications Assistant
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Enterprise AI Copilot tailored for 5-star hotel communications
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.05] transition cursor-pointer"
          >
            <X className="size-5" />
          </button>
        </header>

        {/* ─── ACTION TABS STRIP ─── */}
        <nav
          aria-label="AI Action Presets"
          className="px-6 py-3 border-b border-slate-100 dark:border-white/[0.08] bg-slate-50/70 dark:bg-white/[0.01] overflow-x-auto scrollbar-none"
        >
          <div className="flex items-center gap-2 flex-nowrap min-w-max">
            {ACTION_PRESETS.map((preset) => {
              const Icon = preset.icon;
              const isSelected = selectedPreset.id === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setSelectedPreset(preset);
                    if (!currentContent) {
                      setPromptInput(preset.defaultPrompt(""));
                    }
                  }}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition cursor-pointer select-none ${
                    isSelected
                      ? "bg-[#201c10] text-white dark:bg-white dark:text-slate-950 shadow-sm"
                      : "bg-white dark:bg-white/[0.05] border border-slate-200/80 dark:border-transparent text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10"
                  }`}
                >
                  <Icon className={`size-3.5 ${isSelected ? "text-[#C9A227]" : "text-slate-400"}`} />
                  <span>{preset.label}</span>
                </button>
              );
            })}
          </div>
        </nav>

        {/* ─── SCROLLABLE BODY ─── */}
        <main className="p-6 overflow-y-auto space-y-5 flex-1 focus:outline-none">
          {/* Prompt / Input Section */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label htmlFor="ai-prompt-input" className="text-xs font-bold text-slate-700 dark:text-slate-300">
                {selectedPreset.label} Prompt & Context
              </label>
              <span className="text-[10px] text-slate-400 font-medium">
                Connected to Shared AI Service (POST /api/ai/query)
              </span>
            </div>
            <textarea
              id="ai-prompt-input"
              ref={textareaRef}
              rows={3}
              value={promptInput}
              onChange={(e) => setPromptInput(e.target.value)}
              placeholder={selectedPreset.placeholder}
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.04] p-3.5 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-[#C9A227]/40 focus:border-[#C9A227]/60 resize-none font-sans leading-relaxed transition"
            />
          </div>

          {/* Action Trigger Button (Initial or Re-generate) */}
          <div className="flex items-center justify-end gap-2">
            <Button
              onClick={handleGenerate}
              disabled={isLoading || !promptInput.trim()}
              className="text-xs px-4 h-8"
            >
              {isLoading ? (
                <>
                  <Loader2 className="size-3.5 animate-spin mr-1.5" />
                  Generating content...
                </>
              ) : (
                <>
                  <Wand2 className="size-3.5 mr-1.5 text-[#C9A227]" />
                  {generatedOutput ? "Regenerate Content" : "Generate with AI"}
                </>
              )}
            </Button>
          </div>

          {/* Dedicated Generated Content Preview Section */}
          {generatedOutput && (
            <section
              ref={previewRef}
              aria-label="AI Generated Result"
              className="space-y-3 pt-2 animate-in fade-in slide-in-from-bottom-2 duration-200"
            >
              {/* Preview Card Header */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Check className="size-3.5 text-emerald-500" />
                    Generated Content Preview
                  </span>
                  {agentMeta?.agent && (
                    <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-white/[0.06] px-2.5 py-0.5 rounded-full flex items-center gap-1">
                      <ShieldCheck className="size-3 text-[#C9A227]" />
                      {agentMeta.agent}
                    </span>
                  )}
                </div>

                {agentMeta?.confidence && (
                  <div className="flex items-center gap-2 text-[11px] text-slate-400">
                    <span>Confidence: <strong className="text-slate-700 dark:text-slate-200">{Math.round(agentMeta.confidence * 100)}%</strong></span>
                    {agentMeta.timestamp && (
                      <span className="flex items-center gap-0.5 text-[10px]">
                        <Clock className="size-2.5" /> {agentMeta.timestamp}
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Styled Preview Card with Typography & Max Height Scrolling */}
              <div className="rounded-xl border border-[#C9A227]/30 dark:border-[#C9A227]/20 bg-[#FAF8F0]/90 dark:bg-amber-950/20 p-4.5 shadow-inner">
                <div className="max-h-56 overflow-y-auto pr-1 text-xs text-slate-800 dark:text-slate-200 font-sans leading-relaxed whitespace-pre-wrap selection:bg-[#C9A227]/30">
                  {generatedOutput}
                </div>
              </div>

              {/* Inline Secondary Action Toolbar */}
              <div className="flex items-center justify-between pt-1 text-xs">
                {agentMeta?.sources && agentMeta.sources.length > 0 ? (
                  <div className="text-[11px] text-slate-400 flex items-center gap-1.5 truncate max-w-sm">
                    <span className="font-semibold text-slate-500">Sources:</span>
                    <span className="truncate">{agentMeta.sources.join(" · ")}</span>
                  </div>
                ) : (
                  <div />
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.06] border border-slate-200 dark:border-white/10 transition cursor-pointer"
                  >
                    {copied ? <Check className="size-3 text-emerald-600" /> : <Copy className="size-3 text-slate-400" />}
                    {copied ? "Copied" : "Copy Content"}
                  </button>

                  <button
                    type="button"
                    onClick={handleGenerate}
                    disabled={isLoading}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold text-[#8B7319] hover:bg-amber-500/10 border border-amber-300/60 dark:border-amber-800/40 transition cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`size-3 text-[#C9A227] ${isLoading ? "animate-spin" : ""}`} />
                    Regenerate
                  </button>
                </div>
              </div>
            </section>
          )}
        </main>

        {/* ─── STICKY FOOTER ACTIONS ─── */}
        <footer className="sticky bottom-0 z-10 px-6 py-3.5 border-t border-slate-100 dark:border-white/[0.08] bg-slate-50/95 dark:bg-[#181714]/95 backdrop-blur-md flex items-center justify-between">
          <Button variant="secondary" onClick={onClose} className="text-xs h-8 px-3.5">
            Close
          </Button>

          <div className="flex items-center gap-2">
            <Button
              onClick={handleApply}
              disabled={!generatedOutput.trim() || isLoading}
              className="text-xs h-8 px-4 font-semibold"
            >
              <Send className="size-3.5 mr-1.5" />
              {mode === "announcement" ? "Insert Into Announcement" : "Insert Into Post"}
            </Button>
          </div>
        </footer>
      </div>
    </div>,
    document.body
  );
}
