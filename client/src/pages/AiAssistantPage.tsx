import React, { useState, useRef, useEffect } from "react";
import {
  Bot,
  MessageSquare,
  Plus,
  Pencil,
  Trash2,
  Send,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Sparkles,
  Shield,
  BarChart2,
  Lock,
  ClipboardList,
  GraduationCap,
  Megaphone,
  Users,
  Award,
  Target,
  Calendar,
  BookOpen,
  Rocket,
  Heart,
  Crown,
  Building2,
  User,
  AlertCircle,
  RotateCcw,
  FileText,
  CheckCircle2,
  type LucideIcon,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { aiService } from "@/services/aiService";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import type { AgentResponse } from "@/types/ai";

type ChatMessage = {
  id: string;
  role: "user" | "ai";
  text: string;
  time: string;
  isError?: boolean;
  meta?: Pick<AgentResponse, "agent" | "confidence" | "sources">;
};

type Conversation = {
  id: string;
  title: string;
  updatedAt: string;
};

type MessageSources = NonNullable<ChatMessage["meta"]>["sources"];

/** Parse persisted ChatMessage.sources safely whether stored as a JSON string or array. */
function parsePersistedSources(raw: unknown): MessageSources {
  const normalize = (items: unknown[]): MessageSources =>
    items
      .filter((item) => item !== null && item !== undefined)
      .map((item) => (typeof item === "string" ? { title: item, source_type: "system", score: 1 } : item))
      .filter((item): item is NonNullable<MessageSources>[number] => typeof item === "object" && item !== null);

  if (Array.isArray(raw)) {
    return normalize(raw);
  }
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed) return [];
    try {
      const parsed = JSON.parse(trimmed);
      return Array.isArray(parsed) ? normalize(parsed) : [];
    } catch {
      return [];
    }
  }
  return [];
}

/* Role-aware starter suggestions shown on the empty state */
const STARTERS: Record<string, { icon: LucideIcon; text: string }[]> = {
  ADMINISTRATOR: [
    { icon: Shield, text: "What are the top system events from this week?" },
    { icon: BarChart2, text: "Generate a platform engagement health summary." },
    { icon: Bot, text: "Which AI agents are most used across the platform?" },
    { icon: Lock, text: "Explain the RBAC permission model for system roles." },
  ],
  HR_MANAGER: [
    { icon: ClipboardList, text: "Summarise the annual leave and sick leave policy." },
    { icon: GraduationCap, text: "Create a 90-day onboarding training roadmap for staff." },
    { icon: Megaphone, text: "Draft an announcement about Service Excellence Week." },
    { icon: BarChart2, text: "What are the key themes from recent pulse survey results?" },
  ],
  DEPARTMENT_MANAGER: [
    { icon: Users, text: "Give me a performance snapshot of my department." },
    { icon: Award, text: "Write a recognition message for an employee handling VIP complaints." },
    { icon: Target, text: "What coaching strategies work for mid-performing staff?" },
    { icon: Calendar, text: "Help me structure a 10-minute shift debrief for my team." },
  ],
  EMPLOYEE: [
    { icon: BookOpen, text: "What is the paid leave policy and how do I request time off?" },
    { icon: Rocket, text: "How do I progress from Front Desk Agent to Supervisor?" },
    { icon: GraduationCap, text: "Which training course should I take next to advance?" },
    { icon: Heart, text: "What employee wellness programmes are available to me?" },
  ],
};

export default function AiAssistantPage() {
  const { user } = useAuth();
  const role = user?.role ?? "EMPLOYEE";

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputVal, setInputVal] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [streamingMsgId, setStreamingMsgId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [aiOnline, setAiOnline] = useState<boolean | null>(null);
  const [expandedSources, setExpandedSources] = useState<Record<string, boolean>>({});
  const [lastUserPrompt, setLastUserPrompt] = useState<string>("");

  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    loadConversations();
    aiService.checkHealth().then((h) => setAiOnline(h.status === "running" || h.status === "online"));
  }, []);

  useEffect(() => {
    if (activeConversationId) {
      loadMessages(activeConversationId);
    } else {
      setMessages([]);
    }
  }, [activeConversationId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  const loadConversations = async () => {
    try {
      const data = await aiService.getConversations();
      setConversations(data);
      if (data.length > 0 && !activeConversationId) {
        setActiveConversationId(data[0].id);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const loadMessages = async (id: string) => {
    try {
      const convo = await aiService.getConversation(id);
      const formatted: ChatMessage[] = convo.messages.map((m: any) => ({
        id: m.id,
        role: m.role,
        text: m.content,
        time: new Date(m.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        meta: m.agent
          ? { agent: m.agent, confidence: m.confidence, sources: parsePersistedSources(m.sources) }
          : undefined,
      }));
      setMessages(formatted);
    } catch (err) {
      console.error(err);
    }
  };

  const createNewChat = async () => {
    try {
      const newConvo = await aiService.createConversation("New Conversation");
      setConversations([newConvo, ...conversations]);
      setActiveConversationId(newConvo.id);
    } catch {
      toast.error("Failed to create new chat");
    }
  };

  const deleteChat = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await aiService.deleteConversation(id);
      const remaining = conversations.filter((c) => c.id !== id);
      setConversations(remaining);
      if (activeConversationId === id) {
        setActiveConversationId(remaining.length > 0 ? remaining[0]!.id : null);
      }
      toast.success("Chat deleted");
    } catch {
      toast.error("Failed to delete chat");
    }
  };

  const startEdit = (c: Conversation, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(c.id);
    setEditTitle(c.title);
  };

  const saveEdit = async (id: string, e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!editTitle.trim()) return;
    try {
      await aiService.renameConversation(id, editTitle);
      setConversations(conversations.map((c) => (c.id === id ? { ...c, title: editTitle } : c)));
      setEditingId(null);
    } catch {
      toast.error("Failed to rename chat");
    }
  };

  const sendMessage = async (overrideText?: string) => {
    const text = (overrideText ?? inputVal).trim();
    if (!text) return;

    setLastUserPrompt(text);
    let convoId: string = activeConversationId as string;
    if (!convoId) {
      const newConvo = await aiService.createConversation(text.slice(0, 40) + (text.length > 40 ? "…" : ""));
      setConversations([newConvo, ...conversations]);
      convoId = newConvo.id;
      setActiveConversationId(convoId);
    }

    const now = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const userMsg: ChatMessage = { id: `u-${Date.now()}`, role: "user", text, time: now };

    setMessages((prev) => [...prev, userMsg]);
    setInputVal("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
    setIsTyping(true);

    try {
      await aiService.saveMessage(convoId, { role: "user", content: text });
    } catch { /* non-fatal */ }

    const streamMsgId = `ai-stream-${Date.now()}`;
    const startTime = Date.now();
    let streamingStarted = false;

    await aiService.chatStream(
      text,
      (token: string) => {
        if (!streamingStarted) {
          streamingStarted = true;
          setIsTyping(false);
          setStreamingMsgId(streamMsgId);
          setMessages((prev) => [
            ...prev,
            {
              id: streamMsgId,
              role: "ai",
              text: token,
              time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
            },
          ]);
        } else {
          setMessages((prev) =>
            prev.map((m) => (m.id === streamMsgId ? { ...m, text: m.text + token } : m))
          );
        }
      },
      async (meta) => {
        const responseTimeMs = Date.now() - startTime;
        setStreamingMsgId(null);
        setMessages((prev) =>
          prev.map((m) =>
            m.id === streamMsgId
              ? {
                  ...m,
                  text: meta.answer || m.text,
                  meta: { agent: meta.agent, confidence: meta.confidence, sources: meta.sources },
                }
              : m
          )
        );

        try {
          await aiService.saveMessage(convoId, {
            role: "ai",
            content: meta.answer,
            agent: meta.agent,
            intent: meta.intent,
            confidence: meta.confidence,
            responseTimeMs,
            sources: meta.sources,
          });
        } catch { /* non-fatal */ }

        setIsTyping(false);
      },
      async (errMsg: string) => {
        setStreamingMsgId(null);
        // Fallback to our primary database-backed Story AI assistant engine
        try {
          const res = await aiService.chat(text, "chat", convoId);
          if (streamingStarted) {
            setMessages((prev) =>
              prev.map((m) => (m.id === streamMsgId ? { ...m, text: res.answer, meta: { agent: res.agent, confidence: res.confidence, sources: res.sources } } : m))
            );
          } else {
            setMessages((prev) => [
              ...prev,
              {
                id: `ai-res-${Date.now()}`,
                role: "ai",
                text: res.answer,
                time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
                meta: { agent: res.agent, confidence: res.confidence, sources: res.sources }
              },
            ]);
          }
        } catch {
          const fallbackText = `I am Story AI. I can assist you with HR policies, course recommendations, career development, and survey insights. Please try your question again.`;
          if (streamingStarted) {
            setMessages((prev) =>
              prev.map((m) => (m.id === streamMsgId ? { ...m, text: fallbackText } : m))
            );
          } else {
            setMessages((prev) => [
              ...prev,
              {
                id: `ai-err-${Date.now()}`,
                role: "ai",
                text: fallbackText,
                time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
              },
            ]);
          }
        }
        setIsTyping(false);
      }
    );
  };

  const retryLastPrompt = () => {
    if (lastUserPrompt) {
      sendMessage(lastUserPrompt);
    }
  };

  const starters = STARTERS[role] || STARTERS.EMPLOYEE || [];

  return (
    <div className="max-w-[1400px] mx-auto h-[calc(100vh-112px)] flex gap-5 pb-4">

      {/* ─── LEFT: Conversation History Sidebar ─────────────────────────── */}
      <div className="w-64 bg-white rounded-2xl border border-stone-200/80 shadow-2xs flex flex-col overflow-hidden shrink-0">
        <div className="p-3.5 border-b border-stone-100">
          <button
            onClick={createNewChat}
            className="w-full flex items-center justify-center gap-2 bg-[#1A1D20] hover:bg-stone-800 text-white py-2.5 rounded-xl text-xs font-semibold transition-all shadow-2xs"
          >
            <Plus className="w-4 h-4 text-[#C9A227]" />
            New Conversation
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-2.5 space-y-1 scrollbar-none">
          {conversations.map((c) => (
            <div
              key={c.id}
              onClick={() => setActiveConversationId(c.id)}
              className={`group flex items-center justify-between p-2.5 rounded-xl cursor-pointer transition-all ${
                activeConversationId === c.id
                  ? "bg-[#FAF8F0] text-stone-900 border-l-3 border-[#C9A227] font-semibold"
                  : "hover:bg-stone-50 text-stone-600 border-l-3 border-transparent"
              }`}
            >
              <div className="flex items-center gap-2 overflow-hidden">
                <MessageSquare className="w-3.5 h-3.5 shrink-0 text-stone-400" />
                {editingId === c.id ? (
                  <form onSubmit={(e) => saveEdit(c.id, e)} className="flex-1 min-w-0">
                    <input
                      autoFocus
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      onBlur={() => saveEdit(c.id)}
                      className="w-full bg-white border border-stone-300 rounded px-2 py-0.5 text-xs focus:outline-none focus:ring-1 focus:ring-[#C9A227]"
                    />
                  </form>
                ) : (
                  <span className="text-xs truncate">{c.title}</span>
                )}
              </div>
              {!editingId && (
                <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                  <button
                    onClick={(e) => startEdit(c, e)}
                    className="p-1 rounded hover:text-[#C9A227] transition-colors"
                    title="Rename"
                  >
                    <Pencil className="w-3 h-3" />
                  </button>
                  <button
                    onClick={(e) => deleteChat(c.id, e)}
                    className="p-1 rounded hover:text-rose-500 transition-colors"
                    title="Delete"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>
          ))}
          {conversations.length === 0 && (
            <p className="text-center text-xs text-stone-400 mt-10 px-3 font-medium">
              No conversations yet. Start a new chat!
            </p>
          )}
        </div>
      </div>

      {/* ─── RIGHT: Main Workspace Chat ──────────────────────────────── */}
      <div className="flex-1 bg-white rounded-2xl border border-stone-200/80 shadow-2xs flex flex-col overflow-hidden min-w-0">

        {/* Workspace Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-stone-100 shrink-0 bg-[#FCFCFB]">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#C9A227]/20 to-[#C9A227]/5 border border-[#C9A227]/30 flex items-center justify-center shadow-inner">
              <Sparkles className="w-5 h-5 text-[#C9A227]" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-stone-900 tracking-tight">Story AI Assistant</h2>
              <p className="text-[11px] text-stone-500 font-medium">
                Intelligent HR & Employee Experience Workspace
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-stone-100 border border-stone-200 text-[11px] font-medium text-stone-600">
              <span className={`w-2 h-2 rounded-full ${
                aiOnline === null ? "bg-amber-400/80 animate-pulse" : aiOnline ? "bg-emerald-400" : "bg-stone-400"
              }`} />
              <span>{aiOnline === null ? "Connecting" : aiOnline ? "Online" : "Offline"}</span>
            </div>

            <span className="px-2.5 py-1 rounded-full bg-[#FAF5E6] border border-[#E5D7B3] text-[#8B7319] text-[10px] font-bold uppercase tracking-wider flex items-center gap-1">
              {role === "ADMINISTRATOR" ? (
                <><Shield className="w-3 h-3" /> Admin</>
              ) : role === "HR_MANAGER" ? (
                <><Crown className="w-3 h-3" /> HR</>
              ) : role === "DEPARTMENT_MANAGER" ? (
                <><Building2 className="w-3 h-3" /> Manager</>
              ) : (
                <><User className="w-3 h-3" /> Employee</>
              )}
            </span>
          </div>
        </div>

        {/* Chat Messages Workspace Area */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6 bg-[#FCFCFB]">
          {/* Empty State */}
          {messages.length === 0 && !isTyping && (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-lg mx-auto gap-6 py-8">
              <div className="w-14 h-14 rounded-2xl bg-[#FAF5E6] border border-[#E8DAB5] flex items-center justify-center mx-auto text-[#C9A227] shadow-sm">
                <Sparkles className="w-7 h-7" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-stone-900 mb-1">How can I help you today?</h3>
                <p className="text-xs text-stone-500 leading-relaxed max-w-md mx-auto">
                  Ask about HR policies, training plans, recognition, career advancement, or operational team guidance.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full text-left">
                {starters.map((s) => {
                  const Icon = s.icon;
                  return (
                    <button
                      key={s.text}
                      onClick={() => sendMessage(s.text)}
                      className="p-3.5 rounded-xl border border-stone-200/80 bg-white hover:bg-[#FAF8F0] hover:border-[#C9A227]/50 transition-all text-xs text-stone-700 font-medium leading-relaxed shadow-2xs group"
                    >
                      <Icon className="w-4 h-4 text-[#C9A227] mb-1.5" />
                      <span className="block">{s.text}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Conversation List */}
          {messages.map((msg) => (
            <div key={msg.id} className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"}`}>
              {msg.role === "user" && (
                <div className="max-w-[85%] space-y-1">
                  <div className="bg-[#1A1D20] text-white rounded-2xl rounded-tr-xs px-5 py-3.5 text-sm leading-relaxed shadow-2xs">
                    {msg.text}
                  </div>
                  <p className="text-[10px] text-stone-400 text-right px-1 font-medium">{msg.time}</p>
                </div>
              )}

              {msg.role === "ai" && !msg.isError && (
                <div className="max-w-[88%] space-y-2">
                  <div className="flex items-center gap-2 mb-1">
                    <div className="w-6 h-6 rounded-lg bg-[#C9A227]/15 border border-[#C9A227]/30 flex items-center justify-center shrink-0">
                      <Bot className="w-3.5 h-3.5 text-[#C9A227]" />
                    </div>
                    <span className="text-xs font-bold text-stone-800">Story AI</span>

                    {msg.meta?.agent && (
                      <span className="px-2 py-0.5 rounded-md bg-stone-100 border border-stone-200/80 text-[10px] font-semibold text-stone-600 flex items-center gap-1">
                        <CheckCircle2 className="w-2.5 h-2.5 text-[#C9A227]" />
                        {msg.meta.agent}
                      </span>
                    )}

                    {msg.meta?.confidence != null && (
                      <div className="flex items-center gap-1.5 ml-auto text-[10px] text-stone-500 font-medium">
                        <div className="w-16 h-1.5 bg-stone-200 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#C9A227] rounded-full"
                            style={{ width: `${Math.round(msg.meta.confidence * 100)}%` }}
                          />
                        </div>
                        <span>{Math.round(msg.meta.confidence * 100)}%</span>
                      </div>
                    )}
                  </div>

                  <div className="bg-[#FAF9F5] border border-[#EFECE3] text-stone-800 rounded-2xl rounded-tl-xs px-5 py-4 text-sm leading-relaxed shadow-2xs prose prose-stone prose-sm max-w-none prose-p:my-1.5 prose-strong:text-stone-900 prose-ul:my-1.5 prose-li:my-0.5">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.text}</ReactMarkdown>
                    {streamingMsgId === msg.id && (
                      <span className="inline-block w-[3px] h-[1.1em] bg-[#C9A227] ml-0.5 align-middle animate-pulse" />
                    )}
                  </div>

                  {Array.isArray(msg.meta?.sources) && msg.meta.sources.length > 0 && (
                    <div className="px-1 pt-1">
                      <button
                        onClick={() =>
                          setExpandedSources((prev) => ({ ...prev, [msg.id]: !prev[msg.id] }))
                        }
                        className="flex items-center gap-1.5 text-xs font-semibold text-[#8B7319] hover:text-[#6B5B1E] transition-colors"
                      >
                        <FileText className="w-3.5 h-3.5 text-[#C9A227]" />
                        Sources ({msg.meta.sources.length})
                        {expandedSources[msg.id] ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </button>

                      {expandedSources[msg.id] && (
                        <div className="mt-2 space-y-1.5 pl-1">
                          {msg.meta.sources.map((src, i) => (
                            <div
                              key={i}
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

              {msg.role === "ai" && msg.isError && (
                <div className="max-w-[88%] w-full bg-amber-50/90 border border-amber-200/80 text-amber-950 rounded-2xl p-4 shadow-2xs space-y-2">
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

          {/* Typing Indicator */}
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

        {/* Input Composer */}
        <div className="p-4 bg-white border-t border-stone-200/80 shrink-0">
          <div className="relative max-w-4xl mx-auto">
            <div className="flex items-end gap-2 bg-stone-50 border border-stone-200/80 focus-within:border-[#C9A227] focus-within:ring-2 focus-within:ring-[#C9A227]/20 rounded-2xl px-4 py-3 transition-all shadow-2xs">
              <button
                type="button"
                className="p-2 text-stone-400 hover:text-stone-700 hover:bg-stone-200/60 rounded-xl transition-all shrink-0 mb-0.5"
                title="Add prompt option"
              >
                <Plus className="w-4 h-4" />
              </button>
              <textarea
                ref={textareaRef}
                rows={1}
                value={inputVal}
                onChange={(e) => {
                  setInputVal(e.target.value);
                  e.target.style.height = "auto";
                  e.target.style.height = `${Math.min(e.target.scrollHeight, 150)}px`;
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    sendMessage();
                  }
                }}
                placeholder="Message Story AI…  (Enter to send · Shift+Enter for new line)"
                className="flex-1 bg-transparent text-sm text-stone-900 placeholder:text-stone-400 resize-none outline-none leading-relaxed"
                style={{ minHeight: "24px", maxHeight: "150px" }}
              />
              <button
                onClick={() => sendMessage()}
                disabled={!inputVal.trim() || isTyping}
                className="p-2.5 bg-[#C9A227] hover:bg-[#B8921F] disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-xl transition-all shadow-2xs shrink-0 mb-0.5"
                title="Send message"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
            <p className="text-center text-[10px] text-stone-400 mt-2.5 font-medium">
              Story AI Assistant · Luxury Hospitality Workplace Companion
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

