import { api } from "@/services/api";

// ─── Notification API ──────────────────────────────────────────────
export const notificationService = {
  async list() {
    const res = await api.get("/notifications");
    return res.data;
  },
  async getUnreadCount(): Promise<number> {
    const res = await api.get("/notifications/unread-count");
    return res.data.count;
  },
  async markRead(id: string) {
    const res = await api.patch(`/notifications/${id}/read`);
    return res.data;
  },
  async markAllRead() {
    const res = await api.patch("/notifications/read-all");
    return res.data;
  },
  async delete(id: string) {
    const res = await api.delete(`/notifications/${id}`);
    return res.data;
  },
  async clearAll() {
    const res = await api.delete("/notifications/clear-all");
    return res.data;
  }
};

// ─── File Upload API ───────────────────────────────────────────────
export const uploadService = {
  async upload(file: File, onProgress?: (pct: number) => void) {
    const formData = new FormData();
    formData.append("file", file);
    const res = await api.post("/upload", formData, {
      headers: { "Content-Type": "multipart/form-data" },
      onUploadProgress: (e) => {
        if (onProgress && e.total) onProgress(Math.round((e.loaded / e.total) * 100));
      }
    });
    return res.data;
  },
  async list() {
    const res = await api.get("/uploads");
    return res.data;
  },
  async delete(id: string) {
    const res = await api.delete(`/uploads/${id}`);
    return res.data;
  }
};
