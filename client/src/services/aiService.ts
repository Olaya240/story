import axios from "axios";
import { api } from "@/services/api";
import type { AgentResponse } from "@/types/ai";

export const aiClient = axios.create({
  baseURL: "/ai-api",
  headers: { "Content-Type": "application/json" },
  timeout: 300000, // 5 minutes for local CPU inference
});

const DEMO_CONVERSATIONS = [
  { id: "convo-demo-1", title: "Welcome to Story AI", updatedAt: new Date().toISOString(), _count: { messages: 2 } }
];

export const aiService = {
  async chat(message: string): Promise<AgentResponse> {
    try {
      const response = await aiClient.post<AgentResponse>("/chat", { message });
      return response.data;
    } catch (error: any) {
      if (error.response?.status === 504) throw new Error("The AI model took too long to respond (timeout). Please try again.");
      if (error.response?.status === 503) throw new Error("The AI backend service is offline. Please ensure Ollama & FastAPI service are running.");
      if (error.code === "ECONNABORTED" || error.message?.includes("timeout")) throw new Error("Request timed out waiting for local AI inference.");
      throw new Error(error.response?.data?.detail || "Failed to get AI response. Please check connection.");
    }
  },

  /**
   * Stream AI response token-by-token via SSE.
   * @param message    User message to send.
   * @param onToken    Called with each new token string as it arrives.
   * @param onDone     Called with full AgentResponse metadata when streaming is complete.
   * @param onError    Called with an error message if streaming fails.
   */
  async chatStream(
    message: string,
    onToken: (token: string) => void,
    onDone: (meta: AgentResponse) => void,
    onError: (errMsg: string) => void,
  ): Promise<void> {
    const AI_BASE_URL = (import.meta as any).env?.VITE_AI_API_URL ?? "/ai-api";
    try {
      const res = await fetch(`${AI_BASE_URL}/chat/stream`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message }),
        signal: AbortSignal.timeout(300_000), // 5 min timeout
      });

      if (!res.ok || !res.body) {
        throw new Error(`Stream request failed: ${res.status} ${res.statusText}`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? ""; // keep incomplete last line

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const payload = line.slice(6); // strip "data: "

          if (payload.startsWith("[DONE]")) {
            // Final event — parse agent metadata
            try {
              const meta: AgentResponse = JSON.parse(payload.slice(6));
              onDone(meta);
            } catch {
              onDone({ answer: "", agent: "", intent: "", confidence: 0, sources: [] });
            }
            return;
          }

          if (payload.startsWith("__OFFLINE__")) {
            onError("⚠️ Story AI is offline. Make sure Ollama and the FastAPI service are running.");
            return;
          }

          if (payload.startsWith("__ERROR__:")) {
            onError(payload.slice(10));
            return;
          }

          // Normal token — unescape newlines that were escaped for SSE transport
          const token = payload.replace(/\\n/g, "\n");
          onToken(token);
        }
      }
    } catch (error: any) {
      const msg =
        error?.name === "TimeoutError"
          ? "Request timed out waiting for AI response."
          : error?.message?.includes("fetch")
          ? "Cannot reach the AI service. Make sure it is running."
          : error?.message ?? "Streaming failed. Please try again.";
      onError(msg);
    }
  },

  async checkHealth(): Promise<{ service: string; status: string }> {
    try {
      const res = await aiClient.get<{ service: string; status: string }>("/");
      return res.data;
    } catch {
      return { service: "Story Connect AI", status: "offline" };
    }
  },

  // Database-backed Conversation APIs (Node.js) — gracefully fall back to demo data
  async getConversations() {
    try {
      const res = await api.get("/ai/conversations");
      return res.data ?? DEMO_CONVERSATIONS;
    } catch {
      return DEMO_CONVERSATIONS;
    }
  },

  async getConversation(id: string) {
    try {
      const res = await api.get(`/ai/conversations/${id}`);
      return res.data;
    } catch {
      return {
        id,
        title: "Conversation",
        messages: [
          { id: "m-welcome", role: "ai", content: "👋 Hello! I'm **Story AI**, your luxury hospitality assistant. How can I help you today?", createdAt: new Date().toISOString() }
        ]
      };
    }
  },

  async createConversation(title?: string) {
    try {
      const res = await api.post("/ai/conversations", { title });
      return res.data;
    } catch {
      // Local fallback
      return { id: `local-${Date.now()}`, title: title || "New Chat", updatedAt: new Date().toISOString() };
    }
  },

  async renameConversation(id: string, title: string) {
    try {
      const res = await api.patch(`/ai/conversations/${id}`, { title });
      return res.data;
    } catch {
      return { id, title };
    }
  },

  async deleteConversation(id: string) {
    try {
      const res = await api.delete(`/ai/conversations/${id}`);
      return res.data;
    } catch {
      return { success: true };
    }
  },

  async saveMessage(conversationId: string, messageData: any) {
    try {
      const res = await api.post(`/ai/conversations/${conversationId}/messages`, messageData);
      return res.data;
    } catch {
      return { id: `msg-local-${Date.now()}`, ...messageData };
    }
  },

  // Analytics APIs — all fall back gracefully
  async getAnalyticsOverview() {
    try {
      const res = await api.get("/admin/ai/analytics/overview");
      return res.data;
    } catch {
      return null;
    }
  },

  async getAgentUsage() {
    try {
      const res = await api.get("/admin/ai/analytics/agents");
      return res.data;
    } catch {
      return [];
    }
  },

  async getIntentDistribution() {
    try {
      const res = await api.get("/admin/ai/analytics/intents");
      return res.data;
    } catch {
      return [];
    }
  },

  async getRecentRequests() {
    try {
      const res = await api.get("/admin/ai/analytics/requests");
      return res.data;
    } catch {
      return [];
    }
  }
};
