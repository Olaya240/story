import React, { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  Bot, Send, Sparkles, X, ExternalLink,
  Wifi, WifiOff, ChevronDown, ChevronUp,
  Shield, Search, BarChart2, ClipboardList, GraduationCap,
  Megaphone, Users, Target, Award, Calendar, BookOpen, Rocket, Heart,
  Maximize2, Minimize2, AlertCircle, RotateCcw, FileText, Plus, CheckCircle2,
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
  isError?: boolean;
  meta?: Pick<AgentResponse, "agent" | "confidence" | "sources">;
};

/* Role-aware quick prompts with explicit icons -------------------------------- */
const QUICK_PROMPTS: Record<string, { label: string; icon: LucideIcon; prompt: string }[]> = {
  ADMINISTRATOR: [
    { icon: Shield, label: "System Status", prompt: "Summarise current platform usage, active users and any anomalies." },
    { icon: Search, label: "Audit Summary", prompt: "What were the most significant system events in the last 7 days?" },
    { icon: Bot, label: "AI Usage", prompt: "What is the current status and usage of the Story AI backend agents?" },
    { icon: BarChart2, label: "Platform Overview", prompt: "Generate a quick engagement health report for all departments." },
  ],
  HR_MANAGER: [
    { icon: ClipboardList, label: "Leave Policy", prompt: "Summarise the annual leave and sick leave policy for hotel staff." },
    { icon: GraduationCap, label: "Training Analytics", prompt: "Recommend a 90-day training roadmap for newly onboarded Front Desk agents." },
    { icon: Megaphone, label: "Draft Announcement", prompt: "Draft an internal announcement about our upcoming Service Excellence Week." },
    { icon: BarChart2, label: "Satisfaction Analysis", prompt: "What are the top engagement themes from recent pulse surveys?" },
  ],
  DEPARTMENT_MANAGER: [
    { icon: Users, label: "Team Overview", prompt: "Summarise key performance and engagement signals for my Rooms department." },
    { icon: Target, label: "Coaching Tips", prompt: "Give me coaching strategies for a mid-performing Front Desk Agent." },
    { icon: Award, label: "Recognition Help", prompt: "Write a recognition message for an employee who handled a VIP complaint exceptionally." },
    { icon: Calendar, label: "Shift Briefing", prompt: "Help me structure a 10-minute shift debrief for my housekeeping team." },
  ],
  EMPLOYEE: [
    { icon: BookOpen, label: "Ask HR Policy", prompt: "What is the paid leave policy and how do I request time off?" },
    { icon: Rocket, label: "My Career Goals", prompt: "How can I progress from Front Desk Agent to Guest Relations Supervisor?" },
    { icon: GraduationCap, label: "My Training Progress", prompt: "Explain the difference between the Concierge Excellence and VIP Protocol courses." },
    { icon: Heart, label: "Recognition", prompt: "What employee recognition and wellness programmes are available to me?" },
  ],
};

const STARTER_CARDS: Record<string, string[]> = {
  ADMINISTRATOR: [
    "What are the top system events from this week?",
    "Generate a platform engagement health summary.",
    "Which AI agents are most used across the platform?",
    "Explain the RBAC permission model for system roles."
  ],
  HR_MANAGER: [
    "Summarise the annual leave and sick leave policy.",
    "Create a 90-day onboarding training roadmap for staff.",
    "Draft an announcement about Service Excellence Week.",
    "What are the key themes from recent pulse surveys?"
  ],
  DEPARTMENT_MANAGER: [
    "Give me a performance snapshot of my department.",
    "Write a recognition message for outstanding VIP service.",
    "What coaching strategies work for mid-performing staff?",
    "Help me structure a 10-minute shift debrief for my team."
  ],
  EMPLOYEE: [
    "What is the paid leave policy and how do I request time off?",
    "How do I progress from Front Desk Agent to Supervisor?",
    "Which training course should I take next to advance?",
    "What employee wellness programmes are available to me?"
  ]
};

const WELCOME: Record<string, string> = {
  ADMINISTRATOR: "Welcome, Administrator. I have full access to platform analytics, user insights, and system agent controls. How can I assist you today?",
  HR_MANAGER: "Hello! I am your HR Intelligence Assistant. I can assist with policy lookups, training roadmaps, announcements, and survey insights.",
  DEPARTMENT_MANAGER: "Welcome! I'm here to support your operational leadership with team coaching, recognition drafts, briefing prep, and performance guidance.",
  EMPLOYEE: "Welcome to Story AI — your personal workplace concierge for HR policy questions, career progression, training recommendations, and recognition.",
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
  const [isMaximized, setIsMaximized] = useState(false);
  const [lastUserPrompt, setLastUserPrompt] = useState<string>("");

  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (isOpen) {
      aiService.checkHealth().then((h) => setAiOnline(h.status === "online"));
      setTimeout(() => inputRef.current?.focus(), 120);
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

    setLastUserPrompt(text);
    const now = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const userMsg: ChatMsg = { id: `u-${Date.now()}`, role: "user", text, time: now };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    if (inputRef.current) {
      inputRef.current.style.height = "auto";
    }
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
        ? `We couldn't connect to the AI backend service (FastAPI/Ollama). Please verify that the local AI service is running or check your connection.`
        : err?.message ?? "An unexpected error occurred while communicating with Story AI.";

      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "ai",
          text: fallbackText,
          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          isError: true,
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  const retryLastPrompt = () => {
    if (lastUserPrompt) {
      send(lastUserPrompt);
    }
  };

  const quickPrompts = QUICK_PROMPTS[roleKey] || QUICK_PROMPTS.EMPLOYEE || [];
  const starters = STARTER_CARDS[roleKey] || STARTER_CARDS.EMPLOYEE || [];

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/45 backdrop-blur-md p-2 sm:p-4 md:p-6 transition-all duration-200"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="story-ai-title"
    >
      <div
        className={`relative w-full bg-white rounded-2xl sm:rounded-3xl shadow-2xl border border-stone-200/90 flex flex-col overflow-hidden transition-all duration-200 ${
          isMaximized
            ? "max-w-none h-full rounded-none"
            : "max-w-[780px] h-[min(90vh,740px)]"
        }`}
      >
        {/* ── Luxury Header Bar ── */}
        <div className="px-5 sm:px-6 py-4 bg-gradient-to-r from-stone-900 via-stone-900 to-[#1A1D20] text-white flex items-center justify-between shrink-0 border-b border-stone-800">
          <div className="flex items-center gap-3.5">
            {/* AI Icon with subtle gold halo */}
            <div className="relative w-10 h-10 rounded-xl bg-gradient-to-br from-[#C9A227]/25 to-[#C9A227]/5 border border-[#C9A227]/40 flex items-center justify-center shadow-inner shrink-0">
              <Sparkles className="w-5 h-5 text-[#C9A227]" />
            </div>

            <div>
              <div className="flex items-center gap-2">
                <h2 id="story-ai-title" className="text-sm font-bold text-white tracking-tight">
                  Story AI Assistant
                </h2>
                <span className="hidden sm:inline-block px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider bg-[#C9A227]/15 text-[#D4AF37] border border-[#C9A227]/30 rounded-md">
                  Luxury HR
                </span>
              </div>
              <p className="text-[11px] text-stone-400 font-medium leading-tight mt-0.5">
                Intelligent HR & Employee Experience Assistant
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Subtle Status Indicator */}
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-[11px] font-medium text-stone-300">
              <span className={`w-2 h-2 rounded-full ${
                aiOnline === null ? "bg-amber-400/80 animate-pulse" : aiOnline ? "bg-emerald-400" : "bg-stone-500"
              }`} />
              <span className="hidden xs:inline">
                {aiOnline === null ? "Connecting" : aiOnline ? "Online" : "Offline"}
              </span>
            </div>

            {/* Window Controls */}
            <div className="flex items-center gap-1 pl-2 border-l border-stone-800">
              <button
                onClick={() => setIsMaximized((prev) => !prev)}
                className="p-1.5 text-stone-400 hover:text-white rounded-lg hover:bg-white/10 transition-colors hidden sm:block"
                title={isMaximized ? "Restore size" : "Maximize"}
                aria-label="Toggle full screen modal size"
              >
                {isMaximized ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </button>
              <button
                onClick={onClose}
                className="p-1.5 text-stone-400 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
                title="Close"
                aria-label="Close Story AI Assistant"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        {/* ── Quick Prompt Chips ── */}
        <div className="px-4 sm:px-6 py-2.5 bg-stone-50/70 border-b border-stone-100 flex items-center gap-2 overflow-x-auto shrink-0 scrollbar-none">
          <span className="text-[10px] uppercase font-bold text-stone-400 tracking-wider shrink-0 mr-1 hidden sm:inline">
            Quick Actions:
          </span>
          {quickPrompts.map((q) => {
            const Icon = q.icon;
            return (
              <button
                key={q.label}
                onClick={() => send(q.prompt)}
                disabled={isTyping}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-stone-200/80 text-stone-700 hover:border-[#C9A227] hover:bg-white hover:text-[#9A7B1C] hover:shadow-xs transition-all text-xs font-semibold whitespace-nowrap shrink-0 focus:outline-none focus:ring-2 focus:ring-[#C9A227]/30"
              >
                <Icon className="w-3.5 h-3.5 text-[#C9A227]" />
                {q.label}
              </button>
            );
          })}
        </div>

        {/* ── Messages Workspace ── */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-5 bg-[#FCFCFB]">
          {/* Empty State / Welcome Screen */}
          {messages.length === 1 && messages[0]?.id === "welcome" && (
            <div className="my-6 max-w-lg mx-auto text-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-[#FAF5E6] border border-[#E8DAB5] flex items-center justify-center mx-auto text-[#C9A227] shadow-sm">
                <Sparkles className="w-7 h-7" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-stone-900">How can I help you today?</h3>
                <p className="text-xs text-stone-500 mt-1 max-w-md mx-auto leading-relaxed">
                  Ask about HR policies, training, recognition, career development, or operational briefings.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 text-left">
                {starters.map((starterText) => (
                  <button
                    key={starterText}
                    onClick={() => send(starterText)}
                    className="p-3 rounded-xl border border-stone-200/80 bg-white hover:bg-[#FAF8F0] hover:border-[#C9A227]/60 transition-all text-xs font-medium text-stone-700 leading-snug shadow-2xs group"
                  >
                    <span className="text-[#C9A227] group-hover:translate-x-0.5 inline-block transition-transform mr-1">
                      →
                    </span>
                    {starterText}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Conversation Bubbles */}
          {messages.map((msg) => (
            <div key={msg.id} className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"}`}>
              {/* User Bubble */}
              {msg.role === "user" && (
                <div className="max-w-[85%] space-y-1">
                  <div className="bg-[#1A1D20] text-white rounded-2xl rounded-tr-xs px-4 sm:px-5 py-3 text-sm leading-relaxed shadow-2xs">
                    {msg.text}
                  </div>
                  <p className="text-[10px] text-stone-400 text-right px-1 font-medium">{msg.time}</p>
                </div>
              )}

              {/* AI Bubble */}
              {msg.role === "ai" && !msg.isError && (
                <div className="max-w-[90%] sm:max-w-[88%] space-y-2">
                  <div className="flex items-center gap-2 mb-1">
                    <div className="w-6 h-6 rounded-lg bg-[#C9A227]/15 border border-[#C9A227]/30 flex items-center justify-center shrink-0">
                      <Bot className="w-3.5 h-3.5 text-[#C9A227]" />
                    </div>
                    <span className="text-xs font-bold text-stone-800">Story AI</span>

                    {/* Active Agent Badge near response */}
                    {msg.meta?.agent && (
                      <span className="px-2 py-0.5 rounded-md bg-stone-100 border border-stone-200/80 text-[10px] font-semibold text-stone-600 flex items-center gap-1">
                        <CheckCircle2 className="w-2.5 h-2.5 text-[#C9A227]" />
                        {msg.meta.agent}
                      </span>
                    )}

                    {/* Confidence percentage bar */}
                    {msg.meta?.confidence != null && (
                      <div className="flex items-center gap-1.5 ml-auto text-[10px] text-stone-500 font-medium">
                        <div className="w-12 h-1.5 bg-stone-200 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#C9A227] rounded-full"
                            style={{ width: `${Math.round(msg.meta.confidence * 100)}%` }}
                          />
                        </div>
                        <span>{Math.round(msg.meta.confidence * 100)}%</span>
                      </div>
                    )}
                  </div>

                  <div className="bg-[#FAF9F5] border border-[#EFECE3] text-stone-800 rounded-2xl rounded-tl-xs px-4 sm:px-5 py-4 text-sm leading-relaxed shadow-2xs prose prose-stone prose-sm max-w-none prose-p:my-1.5 prose-strong:text-stone-900 prose-ul:my-1.5 prose-li:my-0.5">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.text}</ReactMarkdown>
                  </div>

                  {/* RAG Sources Citations Drawer */}
                  {msg.meta?.sources && msg.meta.sources.length > 0 && (
                    <div className="px-1 pt-1">
                      <button
                        onClick={() =>
                          setExpandedSources((prev) => ({ ...prev, [msg.id]: !prev[msg.id] }))
                        }
                        className="flex items-center gap-1.5 text-xs font-semibold text-[#8B7319] hover:text-[#6B5B1E] transition-colors"
                      >
                        <FileText className="w-3.5 h-3.5 text-[#C9A227]" />
                        Sources ({msg.meta.sources.length})
                        {expandedSources[msg.id] ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </button>

                      {expandedSources[msg.id] && (
                        <div className="mt-2 space-y-1.5 pl-1">
                          {msg.meta.sources.map((src, idx) => (
                            <div
                              key={idx}
                              className="flex items-center justify-between text-xs bg-white border border-stone-200/80 rounded-xl px-3 py-2 shadow-2xs"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <ExternalLink className="w-3.5 h-3.5 text-[#C9A227] shrink-0" />
                                <span className="font-medium text-stone-800 truncate">{src.title}</span>
                                {src.source_type && (
                                  <span className="text-[10px] text-stone-400 bg-stone-100 px-1.5 py-0.5 rounded font-mono shrink-0">
                                    {src.source_type}
                                  </span>
                                )}
                              </div>
                              {src.score != null && (
                                <span className="text-[10px] font-semibold text-stone-500 shrink-0 ml-2">
                                  {Math.round(src.score * 100)}% match
                                </span>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  <p className="text-[10px] text-stone-400 px-1 font-medium">{msg.time}</p>
                </div>
              )}

              {/* Inline Error State Card */}
              {msg.role === "ai" && msg.isError && (
                <div className="max-w-[90%] sm:max-w-[88%] w-full bg-amber-50/90 border border-amber-200/80 text-amber-950 rounded-2xl p-4 shadow-2xs space-y-2">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-amber-950 uppercase tracking-wider">
                        Story AI temporarily unavailable
                      </p>
                      <p className="text-xs text-amber-900 mt-1 leading-relaxed">{msg.text}</p>
                    </div>
                  </div>
                  <div className="flex justify-end pt-1">
                    <button
                      onClick={retryLastPrompt}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#C9A227] hover:bg-[#B8921F] text-white rounded-xl text-xs font-semibold transition-all shadow-2xs"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Try again
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}

          {/* AI Thinking / Loading Animation */}
          {isTyping && (
            <div className="flex justify-start my-2">
              <div className="bg-[#FAF9F5] border border-[#EFECE3] rounded-2xl rounded-tl-xs px-4 py-3 flex items-center gap-3 shadow-2xs">
                <div className="w-6 h-6 rounded-lg bg-[#C9A227]/15 border border-[#C9A227]/30 flex items-center justify-center shrink-0">
                  <Sparkles className="w-3.5 h-3.5 text-[#C9A227] animate-pulse" />
                </div>
                <span className="text-xs font-semibold text-stone-600">Story AI is analyzing your request...</span>
                <div className="flex items-center gap-1 ml-1">
                  <span className="w-1.5 h-1.5 bg-[#C9A227] rounded-full animate-bounce" />
                  <span className="w-1.5 h-1.5 bg-[#C9A227] rounded-full animate-bounce [animation-delay:0.15s]" />
                  <span className="w-1.5 h-1.5 bg-[#C9A227] rounded-full animate-bounce [animation-delay:0.3s]" />
                </div>
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* ── Fixed Bottom Composer Input ── */}
        <div className="p-3 sm:p-4 bg-white border-t border-stone-200/80 shrink-0">
          <div className="flex items-end gap-2 bg-stone-50 border border-stone-200/80 focus-within:border-[#C9A227] focus-within:ring-2 focus-within:ring-[#C9A227]/20 rounded-2xl px-3 py-2 transition-all shadow-2xs">
            <button
              type="button"
              className="p-2 text-stone-400 hover:text-stone-700 hover:bg-stone-200/60 rounded-xl transition-all shrink-0 mb-0.5 hidden xs:block"
              title="Add attachment or prompt context"
              aria-label="Add prompt option"
            >
              <Plus className="w-4 h-4" />
            </button>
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
              className="flex-1 bg-transparent text-sm text-stone-900 placeholder:text-stone-400 resize-none outline-none leading-relaxed min-h-[28px] max-h-[120px] py-1"
            />
            <button
              onClick={() => send()}
              disabled={!input.trim() || isTyping}
              className="p-2.5 bg-[#C9A227] hover:bg-[#B8921F] disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-xl transition-all shadow-2xs shrink-0 mb-0.5 font-medium flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-[#C9A227]/40"
              title="Send message"
              aria-label="Send message to Story AI"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
          <p className="text-center text-[10px] text-stone-400 mt-2 font-medium">
            Story AI Assistant · Luxury Hospitality Workplace Companion
          </p>
        </div>
      </div>
    </div>,
    document.body
  );
};

