import axios from "axios";
import { api } from "@/services/api";
import type { AgentResponse } from "@/types/ai";

export const aiClient = axios.create({
  baseURL: "/ai-api",
  headers: { "Content-Type": "application/json" },
  timeout: 300000, // 5 minutes for local CPU inference
});

aiClient.interceptors.request.use((config) => {
  const token = window.localStorage.getItem("story-token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const aiService = {
  async chat(message: string, action: string = "chat", conversationId?: string): Promise<AgentResponse> {
    if (action === "chat") {
      try {
        const response = await aiClient.post<AgentResponse>("/chat", {
          message,
          ...(conversationId ? { conversation_id: conversationId } : {}),
        });
        return response.data;
      } catch (error: any) {
        throw new Error(error.response?.data?.detail || error.message || "Failed to get AI response. Please check connection.");
      }
    }

    try {
      const response = await api.post<AgentResponse>("/ai/query", { prompt: message, action, conversationId });
      return response.data;
    } catch (error: any) {
      try {
        const response = await aiClient.post<AgentResponse>("/chat", {
          message,
          ...(conversationId ? { conversation_id: conversationId } : {}),
        });
        return response.data;
      } catch {
        throw new Error(error.response?.data?.detail || error.message || "Failed to get AI response. Please check connection.");
      }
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
      const token = window.localStorage.getItem("story-token");
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }

      const res = await fetch(`${AI_BASE_URL}/chat/stream`, {
        method: "POST",
        headers,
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

  async indexKnowledgeDocument(payload: {
    title: string;
    content: string;
    source_type: string;
    metadata?: Record<string, any>;
    tenant_id?: string;
  }): Promise<{ title: string; source_type: string; chunks_indexed: number; collection: string; message: string }> {
    const res = await aiClient.post("/knowledge/upload", payload);
    return res.data;
  },

  async uploadKnowledgeFile(
    file: File,
    source_type: string = "hr_policy",
    tenant_id: string = "default",
  ): Promise<{ title: string; source_type: string; chunks_indexed: number; collection: string; message: string }> {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("source_type", source_type);
    formData.append("tenant_id", tenant_id);
    const res = await aiClient.post("/knowledge/upload-file", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data;
  },

  async deleteKnowledgeDocument(
    docId: string,
    params?: { title?: string; source_type?: string; tenant_id?: string },
  ): Promise<{ doc_id: string; deleted_collections: string[]; message: string }> {
    const res = await aiClient.delete(`/knowledge/${encodeURIComponent(docId)}`, { params });
    return res.data;
  },

  // Database-backed Conversation APIs (Node.js)
  async getConversations() {
    try {
      const res = await api.get("/ai/conversations");
      return res.data ?? [];
    } catch {
      return [];
    }
  },

  async getConversation(id: string) {
    const res = await api.get(`/ai/conversations/${id}`);
    return res.data;
  },

  async createConversation(title?: string) {
    const res = await api.post("/ai/conversations", { title });
    return res.data;
  },

  async renameConversation(id: string, title: string) {
    const res = await api.patch(`/ai/conversations/${id}`, { title });
    return res.data;
  },

  async deleteConversation(id: string) {
    const res = await api.delete(`/ai/conversations/${id}`);
    return res.data;
  },

  async saveMessage(conversationId: string, messageData: any) {
    const res = await api.post(`/ai/conversations/${conversationId}/messages`, messageData);
    return res.data;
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
