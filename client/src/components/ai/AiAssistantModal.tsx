import React, { useState, useRef, useEffect } from "react";
import {
  Bot, Send, Sparkles, X, ExternalLink,
  Wifi, WifiOff, ChevronDown, ChevronUp,
  Shield, Search, BarChart2, ClipboardList, GraduationCap,
  Megaphone, Users, Target, Award, Calendar, BookOpen, Rocket, Heart,
  type LucideIcon,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { aiService } from "@/services/aiService";
import { useAuth } from "@/contexts/AuthContext";
import { useAIPermissions } from "@/hooks/useAIPermissions";
import type { AgentResponse } from "@/types/ai";

interface AiAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Optional pre-filled prompt (e.g. from a contextual FAB) */
  initialPrompt?: string;
}

type ChatMsg = {
  id: string;
  role: "user" | "ai";
  text: string;
  time: string;
  meta?: Pick<AgentResponse, "agent" | "confidence" | "sources">;
};

/* Role-aware quick prompts ------------------------------------------------ */
const QUICK_PROMPTS: Record<string, { label: string; icon: LucideIcon; prompt: string }[]> = {
  ADMINISTRATOR: [
    { icon: Shield, label: "System Status", prompt: "Summarise current platform usage, active users and any anomalies." },
    { icon: Search, label: "Audit Summary", prompt: "What were the most significant system events in the last 7 days?" },
    { icon: Bot, label: "AI Health", prompt: "What is the current status of the Story AI backend agents?" },
    { icon: BarChart2, label: "Engagement Report", prompt: "Generate a quick engagement health report for all departments." },
  ],
  HR_MANAGER: [
    { icon: ClipboardList, label: "Leave Policy", prompt: "Summarise the annual leave and sick leave policy for hotel staff." },
    { icon: GraduationCap, label: "Training Plan", prompt: "Recommend a 90-day training roadmap for newly onboarded Front Desk agents." },
    { icon: Megaphone, label: "Draft Announcement", prompt: "Draft an internal announcement about our upcoming Service Excellence Week." },
    { icon: BarChart2, label: "Survey Insights", prompt: "What are the top engagement themes from recent pulse surveys?" },
  ],
  DEPARTMENT_MANAGER: [
    { icon: Users, label: "Team Overview", prompt: "Summarise key performance and engagement signals for my Rooms department." },
    { icon: Target, label: "Coaching Tips", prompt: "Give me coaching strategies for a mid-performing Front Desk Agent." },
    { icon: Award, label: "Recognition Help", prompt: "Write a recognition message for an employee who handled a VIP complaint exceptionally." },
    { icon: Calendar, label: "Shift Debrief", prompt: "Help me structure a 10-minute shift debrief for my housekeeping team." },
  ],
  EMPLOYEE: [
    { icon: BookOpen, label: "HR Policy", prompt: "What is the paid leave policy and how do I request time off?" },
    { icon: Rocket, label: "Career Path", prompt: "How can I progress from Front Desk Agent to Guest Relations Supervisor?" },
    { icon: GraduationCap, label: "Course Help", prompt: "Explain the difference between the Concierge Excellence and VIP Protocol courses." },
    { icon: Heart, label: "Benefits", prompt: "What employee benefits and wellness programmes are available to me?" },
  ],
};

const WELCOME: Record<string, string> = {
  ADMINISTRATOR: "Welcome, Admin. I have full access to platform data, system analytics, and AI agent performance. What would you like to investigate?",
  HR_MANAGER: "Hello! I'm your HR intelligence assistant. I can help with policy lookup, training plans, announcements, and workforce insights.",
  DEPARTMENT_MANAGER: "Hi! I'm here to support you with team coaching, recognition drafts, briefing prep, and operational guidance.",
  EMPLOYEE: "Welcome! I'm Story AI — your personal concierge for HR questions, career advice, training support, and hotel policies.",
};

export const AiAssistantModal: React.FC<AiAssistantModalProps> = ({
  isOpen,
  onClose,
  initialPrompt,
}) => {
  const { user } = useAuth();
  const { role } = useAIPermissions();
  const roleKey = role || "EMPLOYEE";

  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      id: "welcome",
      role: "ai",
      text: WELCOME[roleKey] || WELCOME.EMPLOYEE || "Welcome to Story AI!",
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    },
  ]);
  const [input, setInput] = useState(initialPrompt ?? "");
  const [isTyping, setIsTyping] = useState(false);
  const [aiOnline, setAiOnline] = useState<boolean | null>(null);
  const [expandedSources, setExpandedSources] = useState<Record<string, boolean>>({});

  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (isOpen) {
      aiService.checkHealth().then((h) => setAiOnline(h.status === "online"));
      setTimeout(() => inputRef.current?.focus(), 100);
      if (initialPrompt) {
        setInput(initialPrompt);
      }
    }
  }, [isOpen, initialPrompt]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  if (!isOpen) return null;

  const send = async (overrideText?: string) => {
    const text = (overrideText ?? input).trim();
    if (!text) return;

    const now = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const userMsg: ChatMsg = { id: `u-${Date.now()}`, role: "user", text, time: now };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsTyping(true);

    try {
      const res = await aiService.chat(text);
      const aiMsg: ChatMsg = {
        id: `ai-${Date.now()}`,
        role: "ai",
        text: res.answer,
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        meta: { agent: res.agent, confidence: res.confidence, sources: res.sources },
      };
      setMessages((prev) => [...prev, aiMsg]);
    } catch (err: any) {
      const isOffline =
        err?.message?.includes("offline") ||
        err?.message?.includes("timeout") ||
        err?.message?.includes("Network");

      const fallbackText = isOffline
        ? `⚠️ **Story AI is currently offline.**\n\nThe AI backend (Ollama/FastAPI) is not running. Start it with:\n\`\`\`\ncd ai && python main.py\n\`\`\`\nYour question has been noted.`
        : `⚠️ **Could not reach Story AI.**\n\n${err?.message ?? "An unexpected error occurred."}\n\nPlease try again in a moment.`;

      setMessages((prev) => [
        ...prev,
        { id: `err-${Date.now()}`, role: "ai", text: fallbackText, time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  const quickPrompts = QUICK_PROMPTS[roleKey] || QUICK_PROMPTS.EMPLOYEE || [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="relative w-full sm:max-w-2xl bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl border border-gray-200 flex flex-col overflow-hidden"
        style={{ height: "min(92vh, 720px)" }}
      >
        {/* ── Gold accent bar ── */}
        <div className="h-1 bg-gradient-to-r from-[#C9A227] via-[#E5BE44] to-[#6B5B1E] shrink-0" />

        {/* ── Header ── */}
        <div className="px-5 py-4 bg-[#1A1D20] text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="relative w-10 h-10 rounded-xl bg-[#C9A227]/20 border border-[#C9A227]/30 flex items-center justify-center shrink-0">
              <Bot className="w-5 h-5 text-[#C9A227]" />
              <span
                className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-[#1A1D20] ${
                  aiOnline === null ? "bg-gray-500" : aiOnline ? "bg-emerald-400" : "bg-red-500"
                }`}
              />
            </div>
            <div>
              <p className="text-sm font-bold leading-tight">Story AI Assistant</p>
              <p className={`text-[10px] font-bold uppercase tracking-widest ${
                aiOnline === null ? "text-gray-500" : aiOnline ? "text-emerald-400" : "text-red-400"
              }`}>
                {aiOnline === null
                  ? "Checking…"
                  : aiOnline
                  ? <span className="flex items-center gap-1"><Wifi className="w-3 h-3 inline" /> Online · Ready</span>
                  : <span className="flex items-center gap-1"><WifiOff className="w-3 h-3 inline" /> Offline</span>
                }
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden sm:block px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest bg-[#C9A227]/20 text-[#C9A227] border border-[#C9A227]/30 rounded-full">
              {user?.name?.split(" ")[0] ?? roleKey}
            </span>
            <button
              onClick={onClose}
              className="p-1.5 text-gray-400 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* ── Quick prompts ── */}
        <div className="flex gap-2 px-4 py-2.5 bg-[#FAF9F5] border-b border-gray-100 overflow-x-auto shrink-0 scrollbar-none">
          {quickPrompts.map((q) => {
            const Icon = q.icon;
            return (
              <button
                key={q.label}
                onClick={() => send(q.prompt)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-gray-200 text-gray-700 hover:border-[#C9A227] hover:text-[#8B7319] transition-all text-xs font-semibold whitespace-nowrap shadow-xs shrink-0"
              >
                <Icon className="w-3.5 h-3.5 text-[#C9A227]" />
                {q.label}
              </button>
            );
          })}
        </div>

        {/* ── Messages ── */}
        <div className="flex-1 overflow-y-auto px-4 py-5 space-y-5">
          {messages.map((msg) => (
            <div key={msg.id} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
              <div className="max-w-[88%] space-y-1.5">
                <div
                  className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    msg.role === "user"
                      ? "bg-[#1A1D20] text-white rounded-tr-sm"
                      : "bg-[#FAF8F0] text-gray-800 rounded-tl-sm prose prose-sm prose-p:my-1 prose-ul:my-1 prose-li:my-0.5 prose-strong:text-gray-900 max-w-none"
                  }`}
                >
                  {msg.role === "ai" ? (
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.text}</ReactMarkdown>
                  ) : (
                    msg.text
                  )}
                </div>

                {/* AI metadata: agent + confidence + sources */}
                {msg.role === "ai" && msg.meta && msg.id !== "welcome" && (
                  <div className="flex flex-wrap items-center gap-2 px-1">
                    {msg.meta.agent && (
                      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                        {msg.meta.agent}
                      </span>
                    )}
                    {msg.meta.confidence != null && (
                      <div className="flex items-center gap-1">
                        <div className="w-16 h-1 bg-gray-200 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#C9A227] rounded-full"
                            style={{ width: `${Math.round(msg.meta.confidence * 100)}%` }}
                          />
                        </div>
                        <span className="text-[10px] text-gray-400 font-semibold">
                          {Math.round(msg.meta.confidence * 100)}%
                        </span>
                      </div>
                    )}
                    {msg.meta.sources && msg.meta.sources.length > 0 && (
                      <button
                        onClick={() =>
                          setExpandedSources((prev) => ({ ...prev, [msg.id]: !prev[msg.id] }))
                        }
                        className="flex items-center gap-0.5 text-[10px] text-[#C9A227] font-bold hover:underline"
                      >
                        {expandedSources[msg.id] ? (
                          <ChevronUp className="w-3 h-3" />
                        ) : (
                          <ChevronDown className="w-3 h-3" />
                        )}
                        {msg.meta.sources.length} source{msg.meta.sources.length > 1 ? "s" : ""}
                      </button>
                    )}
                    <span className="text-[10px] text-gray-300">{msg.time}</span>
                  </div>
                )}

                {/* Sources list */}
                {msg.role === "ai" &&
                  msg.meta?.sources &&
                  expandedSources[msg.id] && (
                    <div className="px-1 space-y-1">
                      {msg.meta.sources.map((s, i) => (
                        <div
                          key={i}
                          className="flex items-center gap-1.5 text-[11px] text-gray-500 bg-gray-50 rounded-lg px-2.5 py-1.5 border border-gray-100"
                        >
                          <ExternalLink className="w-3 h-3 text-[#C9A227] shrink-0" />
                          <span className="font-medium truncate">{s.title}</span>
                          {s.source_type && (
                            <span className="text-gray-400 shrink-0">· {s.source_type}</span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                {/* Timestamp for user msgs */}
                {msg.role === "user" && (
                  <p className="text-[10px] text-gray-400 text-right px-1">{msg.time}</p>
                )}
              </div>
            </div>
          ))}

          {/* Typing indicator */}
          {isTyping && (
            <div className="flex justify-start">
              <div className="bg-[#FAF8F0] rounded-2xl rounded-tl-sm px-5 py-3.5 flex gap-1 items-center">
                <span className="w-1.5 h-1.5 bg-[#C9A227] rounded-full animate-bounce" />
                <span className="w-1.5 h-1.5 bg-[#C9A227] rounded-full animate-bounce [animation-delay:0.15s]" />
                <span className="w-1.5 h-1.5 bg-[#C9A227] rounded-full animate-bounce [animation-delay:0.3s]" />
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* ── Input ── */}
        <div className="px-4 py-3 bg-white border-t border-gray-100 shrink-0">
          <div className="flex items-end gap-2 bg-gray-50 rounded-2xl border border-gray-200 focus-within:border-[#C9A227] focus-within:ring-2 focus-within:ring-[#C9A227]/15 px-4 py-2.5 transition-all">
            <textarea
              ref={inputRef}
              rows={1}
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                e.target.style.height = "auto";
                e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`;
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
              placeholder="Ask Story AI anything… (Enter to send, Shift+Enter for new line)"
              className="flex-1 bg-transparent text-sm text-gray-900 placeholder:text-gray-400 resize-none outline-none leading-relaxed max-h-[120px] py-0.5"
              style={{ minHeight: "24px" }}
            />
            <button
              onClick={() => send()}
              disabled={!input.trim() || isTyping}
              className="p-2 bg-[#C9A227] hover:bg-[#B8921F] disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-xl transition-all shadow-sm shrink-0 mb-0.5"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
          <p className="text-center text-[10px] text-gray-400 mt-2 font-medium">
            AI responses may be inaccurate. Verify important information independently.
          </p>
        </div>
      </div>
    </div>
  );
};
