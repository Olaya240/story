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
  Wifi,
  WifiOff,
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
  meta?: Pick<AgentResponse, "agent" | "confidence" | "sources">;
};

type Conversation = {
  id: string;
  title: string;
  updatedAt: string;
};

/* Role-aware starter suggestions shown on the empty state */
const STARTERS: Record<string, { icon: LucideIcon; text: string }[]> = {
  ADMINISTRATOR: [
    { icon: Shield, text: "What are the top system events from this week?" },
    { icon: BarChart2, text: "Generate a platform engagement health summary." },
    { icon: Bot, text: "Which AI agents are most used across the platform?" },
    { icon: Lock, text: "Explain the RBAC permission model for HR_MANAGER vs EMPLOYEE." },
  ],
  HR_MANAGER: [
    { icon: ClipboardList, text: "Summarise the annual leave and sick leave policy." },
    { icon: GraduationCap, text: "Create a 90-day onboarding training roadmap for Front Desk staff." },
    { icon: Megaphone, text: "Draft an announcement about our upcoming Service Excellence Week." },
    { icon: BarChart2, text: "What are the key themes from recent pulse survey results?" },
  ],
  DEPARTMENT_MANAGER: [
    { icon: Users, text: "Give me a performance snapshot of the Rooms department." },
    { icon: Award, text: "Write a recognition message for an employee who handled a VIP complaint." },
    { icon: Target, text: "What coaching strategies work for a mid-performing Front Desk Agent?" },
    { icon: Calendar, text: "Help me structure a 10-minute shift debrief for my team." },
  ],
  EMPLOYEE: [
    { icon: BookOpen, text: "What is the paid leave policy and how do I request time off?" },
    { icon: Rocket, text: "How do I progress from Front Desk Agent to Guest Relations Supervisor?" },
    { icon: GraduationCap, text: "Which training course should I take next to advance my career?" },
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

  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    loadConversations();
    aiService.checkHealth().then((h) => setAiOnline(h.status === "online"));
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
          ? { agent: m.agent, confidence: m.confidence, sources: m.sources ?? [] }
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

    // Save user message
    try {
      await aiService.saveMessage(convoId, { role: "user", content: text });
    } catch { /* non-fatal */ }

    // Streaming AI response
    const streamMsgId = `ai-stream-${Date.now()}`;
    const startTime = Date.now();
    let streamingStarted = false;

    await aiService.chatStream(
      text,

      // onToken: called for each incoming token
      (token: string) => {
        if (!streamingStarted) {
          // First token received — hide typing dots, add empty AI bubble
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
          // Append token to existing AI bubble
          setMessages((prev) =>
            prev.map((m) =>
              m.id === streamMsgId ? { ...m, text: m.text + token } : m
            )
          );
        }
      },

      // onDone: called when stream finishes with full metadata
      async (meta) => {
        const responseTimeMs = Date.now() - startTime;
        setStreamingMsgId(null);

        // Attach agent metadata to the bubble
        setMessages((prev) =>
          prev.map((m) =>
            m.id === streamMsgId
              ? {
                  ...m,
                  text: meta.answer || m.text, // use final authoritative answer
                  meta: {
                    agent: meta.agent,
                    confidence: meta.confidence,
                    sources: meta.sources,
                  },
                }
              : m
          )
        );

        // Save completed AI message to server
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

      // onError: called if streaming fails
      (errMsg: string) => {
        setStreamingMsgId(null);
        const isOffline =
          errMsg.toLowerCase().includes("offline") ||
          errMsg.toLowerCase().includes("cannot reach") ||
          errMsg.toLowerCase().includes("econnrefused");

        const fallbackText = isOffline
          ? `⚠️ **Story AI is currently offline.**\n\nThe local AI model (Ollama/FastAPI) is not running. To enable AI responses:\n\n1. Start the FastAPI service: \`cd ai-service && python main.py\`\n2. Make sure Ollama is running: \`ollama serve\`\n\nYour message has been saved and will be processed once the AI service is back online.`
          : `⚠️ **Could not reach Story AI.**\n\n${errMsg}\n\nPlease try again in a moment.`;

        if (streamingStarted) {
          // Replace partial stream content with error
          setMessages((prev) =>
            prev.map((m) =>
              m.id === streamMsgId ? { ...m, text: fallbackText } : m
            )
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
        setIsTyping(false);
      },
    );
  };

  const starters = STARTERS[role] || STARTERS.EMPLOYEE || [];

  return (
    <div className="max-w-[1400px] mx-auto h-[calc(100vh-112px)] flex gap-5 pb-4">

      {/* ─── LEFT: Conversation History ─────────────────────────── */}
      <div className="w-64 bg-white rounded-2xl border border-gray-100 shadow-sm flex flex-col overflow-hidden shrink-0">
        <div className="p-3.5 border-b border-gray-100">
          <button
            onClick={createNewChat}
            className="w-full flex items-center justify-center gap-2 bg-gray-900 hover:bg-gray-800 text-white py-2.5 rounded-xl text-sm font-semibold transition-colors"
          >
            <Plus className="w-4 h-4" />
            New Chat
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-2.5 space-y-0.5">
          {conversations.map((c) => (
            <div
              key={c.id}
              onClick={() => setActiveConversationId(c.id)}
              className={`group flex items-center justify-between p-3 rounded-xl cursor-pointer transition-colors ${
                activeConversationId === c.id
                  ? "bg-[#FAF8F0] text-gray-900"
                  : "hover:bg-gray-50 text-gray-600"
              }`}
            >
              <div className="flex items-center gap-2.5 overflow-hidden">
                <MessageSquare className="w-3.5 h-3.5 shrink-0 opacity-40" />
                {editingId === c.id ? (
                  <form onSubmit={(e) => saveEdit(c.id, e)} className="flex-1 min-w-0">
                    <input
                      autoFocus
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      onBlur={() => saveEdit(c.id)}
                      className="w-full bg-white border border-gray-300 rounded px-2 py-0.5 text-xs focus:outline-none"
                    />
                  </form>
                ) : (
                  <span className="text-xs font-medium truncate">{c.title}</span>
                )}
              </div>
              {!editingId && (
                <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                  <button
                    onClick={(e) => startEdit(c, e)}
                    className="p-1 rounded hover:text-[#C9A227] transition-colors"
                  >
                    <Pencil className="w-3 h-3" />
                  </button>
                  <button
                    onClick={(e) => deleteChat(c.id, e)}
                    className="p-1 rounded hover:text-rose-500 transition-colors"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>
          ))}
          {conversations.length === 0 && (
            <p className="text-center text-xs text-gray-400 mt-10 px-3">
              No conversations yet. Start a new chat!
            </p>
          )}
        </div>
      </div>

      {/* ─── RIGHT: Chat Interface ──────────────────────────────── */}
      <div className="flex-1 bg-white rounded-2xl border border-gray-100 shadow-sm flex flex-col overflow-hidden min-w-0">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 shrink-0">
          <div className="flex items-center gap-3">
            <div className="relative w-10 h-10 rounded-xl bg-[#6B5B1E] flex items-center justify-center shadow-sm">
              <Bot className="w-5 h-5 text-white" />
              <span
                className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-white ${
                  aiOnline === null ? "bg-gray-300" : aiOnline ? "bg-emerald-400" : "bg-red-500"
                }`}
              />
            </div>
            <div>
              <p className="text-sm font-bold text-gray-900">Story AI Assistant</p>
              <p className={`text-[10px] font-bold uppercase tracking-widest flex items-center gap-1 ${
                aiOnline === null ? "text-gray-400" : aiOnline ? "text-emerald-500" : "text-red-500"
              }`}>
                {aiOnline === null ? (
                  "Checking…"
                ) : aiOnline ? (
                  <><Wifi className="w-3 h-3" /> Online · Ready</>
                ) : (
                  <><WifiOff className="w-3 h-3" /> Offline · AI service not running</>
                )}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-[#FAF5E6] border border-[#F0E4C3] text-[#8B7319] text-[10px] font-bold uppercase tracking-wider flex items-center gap-1">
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

        {/* Messages area */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
          {/* Empty state with starter suggestions */}
          {messages.length === 0 && !isTyping && (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-lg mx-auto gap-6">
              <div>
                <div className="w-14 h-14 rounded-2xl bg-[#FAF5E6] border border-[#F0E4C3] flex items-center justify-center mx-auto mb-4">
                  <Sparkles className="w-7 h-7 text-[#C9A227]" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-1">How can I help you?</h3>
                <p className="text-sm text-gray-500">
                  Ask me about HR policies, training plans, career advice, or operational questions.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2.5 w-full">
                {starters.map((s) => {
                  const Icon = s.icon;
                  return (
                    <button
                      key={s.text}
                      onClick={() => sendMessage(s.text)}
                      className="text-left p-3.5 rounded-xl border border-gray-200 bg-gray-50 hover:bg-[#FAF8F0] hover:border-[#C9A227]/40 transition-all text-sm text-gray-700 group"
                    >
                      <Icon className="w-4 h-4 text-[#C9A227] mb-1.5" />
                      <span className="font-medium text-xs leading-snug block">{s.text}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Messages */}
          {messages.map((msg) => (
            <div key={msg.id} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
              <div className="max-w-[85%] space-y-1.5">
                <div
                  className={`rounded-2xl px-5 py-4 text-sm leading-relaxed ${
                    msg.role === "ai"
                      ? "bg-[#FAF8F0] text-gray-800 rounded-tl-sm prose prose-sm max-w-none prose-p:my-1.5 prose-ul:my-1.5 prose-li:my-0.5 prose-strong:text-gray-900 prose-code:text-[#6B5B1E] prose-code:bg-amber-50 prose-code:rounded prose-code:px-1"
                      : "bg-gray-900 text-white rounded-tr-sm"
                  }`}
                >
                  {msg.role === "ai" ? (
                    <>
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.text}</ReactMarkdown>
                      {streamingMsgId === msg.id && (
                        <span
                          className="inline-block w-[3px] h-[1.1em] bg-[#C9A227] ml-0.5 align-middle"
                          style={{ animation: "blink 0.8s step-start infinite" }}
                        />
                      )}
                    </>
                  ) : (
                    msg.text
                  )}
                </div>

                {/* AI meta row: agent + confidence bar + sources toggle */}
                {msg.role === "ai" && msg.meta && (
                  <div className="flex flex-wrap items-center gap-2.5 px-1">
                    {msg.meta.agent && (
                      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                        {msg.meta.agent}
                      </span>
                    )}
                    {msg.meta.confidence != null && (
                      <div className="flex items-center gap-1.5">
                        <div className="w-20 h-1 bg-gray-200 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${
                              msg.meta.confidence >= 0.8
                                ? "bg-emerald-500"
                                : msg.meta.confidence >= 0.6
                                ? "bg-amber-400"
                                : "bg-red-400"
                            }`}
                            style={{ width: `${Math.round(msg.meta.confidence * 100)}%` }}
                          />
                        </div>
                        <span className="text-[10px] text-gray-400 font-semibold">
                          {Math.round(msg.meta.confidence * 100)}% confidence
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
                        {expandedSources[msg.id] ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                        {msg.meta.sources.length} source{msg.meta.sources.length > 1 ? "s" : ""}
                      </button>
                    )}
                    <span className="text-[10px] text-gray-300 ml-auto">{msg.time}</span>
                  </div>
                )}

                {/* Expandable sources */}
                {msg.role === "ai" && msg.meta?.sources && expandedSources[msg.id] && (
                  <div className="px-1 space-y-1">
                    {msg.meta.sources.map((s, i) => (
                      <div
                        key={i}
                        className="flex items-center gap-2 text-[11px] text-gray-500 bg-gray-50 rounded-xl px-3 py-2 border border-gray-100"
                      >
                        <ExternalLink className="w-3 h-3 text-[#C9A227] shrink-0" />
                        <span className="font-medium truncate">{s.title}</span>
                        {s.source_type && (
                          <span className="text-gray-400 shrink-0">· {s.source_type}</span>
                        )}
                        {s.score != null && (
                          <span className="ml-auto text-gray-400 shrink-0">
                            {Math.round(s.score * 100)}%
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Timestamp for user messages */}
                {msg.role === "user" && (
                  <p className="text-[10px] text-gray-400 text-right px-1">{msg.time}</p>
                )}
              </div>
            </div>
          ))}

          {/* Typing indicator */}
          {isTyping && (
            <div className="flex justify-start">
              <div className="bg-[#FAF8F0] text-gray-500 rounded-2xl rounded-tl-sm px-5 py-4 flex gap-1.5 items-center">
                <span className="w-2 h-2 bg-[#C9A227] rounded-full animate-bounce" />
                <span className="w-2 h-2 bg-[#C9A227] rounded-full animate-bounce [animation-delay:0.15s]" />
                <span className="w-2 h-2 bg-[#C9A227] rounded-full animate-bounce [animation-delay:0.3s]" />
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Input bar */}
        <div className="p-4 bg-white border-t border-gray-100 shrink-0">
          <div className="relative max-w-4xl mx-auto">
            <div className="flex items-end gap-2 bg-gray-50 border border-gray-200 focus-within:border-[#C9A227] focus-within:ring-4 focus-within:ring-[#C9A227]/10 rounded-2xl px-4 py-3 transition-all shadow-sm">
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
                className="flex-1 bg-transparent text-sm text-gray-900 placeholder:text-gray-400 resize-none outline-none leading-relaxed"
                style={{ minHeight: "24px", maxHeight: "150px" }}
              />
              <button
                onClick={() => sendMessage()}
                disabled={!inputVal.trim() || isTyping}
                className="p-2 bg-[#6B5B1E] hover:bg-[#8A7527] disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-xl transition-all shadow-sm shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
            <p className="text-center text-[10px] text-gray-400 mt-2.5 font-medium">
              AI generated responses may be inaccurate. Please verify important information.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
