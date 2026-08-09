import React, { useEffect, useState, useCallback } from "react";
import { Bell, Check, CheckCheck, Trash2, X, Info, Award, GraduationCap, AlertTriangle, Megaphone } from "lucide-react";
import { notificationService } from "@/services/featureService";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";

type Notification = {
  id: string;
  type: string;
  title: string;
  body?: string;
  link?: string;
  read: boolean;
  createdAt: string;
};

type Tab = "all" | "unread";

function typeIcon(type: string) {
  switch (type.toLowerCase()) {
    case "recognition": return <Award className="w-4 h-4 text-amber-500" />;
    case "training": return <GraduationCap className="w-4 h-4 text-indigo-500" />;
    case "alert": return <AlertTriangle className="w-4 h-4 text-rose-500" />;
    case "announcement": return <Megaphone className="w-4 h-4 text-purple-500" />;
    default: return <Info className="w-4 h-4 text-blue-500" />;
  }
}

function timeAgo(iso: string) {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [tab, setTab] = useState<Tab>("all");
  const [isLoading, setIsLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      setIsLoading(true);
      const data = await notificationService.list();
      setNotifications(data.data || []);
    } catch {
      // Fallback to empty
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const markRead = async (id: string) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
    try { await notificationService.markRead(id); } catch { /* optimistic ok */ }
  };

  const markAllRead = async () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    try { await notificationService.markAllRead(); } catch { /* optimistic ok */ }
  };

  const remove = async (id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
    try { await notificationService.delete(id); } catch { /* optimistic ok */ }
  };

  const clearAll = async () => {
    setNotifications([]);
    try { await notificationService.clearAll(); toast.success("All notifications cleared"); } catch { /* optimistic ok */ }
  };

  const visible = tab === "unread" ? notifications.filter(n => !n.read) : notifications;
  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <div className="max-w-3xl mx-auto pb-12 space-y-6">
      {/* Header */}
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">Notifications</h1>
          <p className="text-sm text-gray-500 mt-1">Stay informed with real-time enterprise updates.</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={markAllRead}
            className="flex items-center gap-2 px-3 py-2 rounded-xl border border-gray-200 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
          >
            <CheckCheck className="w-4 h-4" /> Mark all read
          </button>
          <button
            onClick={clearAll}
            className="flex items-center gap-2 px-3 py-2 rounded-xl bg-rose-50 border border-rose-100 text-sm font-semibold text-rose-600 hover:bg-rose-100 transition-colors"
          >
            <Trash2 className="w-4 h-4" /> Clear all
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-xl w-fit">
        {(["all", "unread"] as Tab[]).map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition-all ${
              tab === t ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"
            }`}
          >
            {t === "all" ? "All" : `Unread`}
            {t === "unread" && unreadCount > 0 && (
              <span className="ml-1.5 inline-flex items-center justify-center w-5 h-5 rounded-full bg-[#C9A227] text-white text-[10px] font-bold">
                {unreadCount}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* List */}
      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center">
            <div className="w-8 h-8 border-4 border-[#C9A227] border-t-transparent rounded-full animate-spin mx-auto" />
          </div>
        ) : visible.length === 0 ? (
          <div className="p-12 text-center">
            <Bell className="w-10 h-10 text-gray-200 mx-auto mb-3" />
            <p className="text-sm font-semibold text-gray-500">
              {tab === "unread" ? "No unread notifications" : "No notifications yet"}
            </p>
            <p className="text-xs text-gray-400 mt-1">We'll notify you about important updates here.</p>
          </div>
        ) : (
          <ul className="divide-y divide-gray-50">
            <AnimatePresence initial={false}>
              {visible.map(n => (
                <motion.li
                  key={n.id}
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: 40, height: 0 }}
                  transition={{ duration: 0.2 }}
                  onClick={() => !n.read && markRead(n.id)}
                  className={`flex items-start gap-4 px-6 py-4 cursor-pointer transition-colors group ${
                    n.read ? "bg-white" : "bg-[#FFFDF5] hover:bg-[#FAF8F0]"
                  }`}
                >
                  <div className={`mt-0.5 w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    n.read ? "bg-gray-50" : "bg-[#FAF8F0]"
                  }`}>
                    {typeIcon(n.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className={`text-sm leading-snug ${n.read ? "text-gray-700" : "font-semibold text-gray-900"}`}>
                        {n.title}
                      </p>
                      {!n.read && (
                        <span className="shrink-0 mt-1 w-2 h-2 rounded-full bg-[#C9A227]" />
                      )}
                    </div>
                    {n.body && <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{n.body}</p>}
                    <div className="flex items-center gap-3 mt-1.5">
                      <span className="text-[10px] text-gray-400 font-medium">{timeAgo(n.createdAt)}</span>
                      <span className="inline-flex px-1.5 py-0.5 rounded bg-gray-100 text-[10px] font-semibold text-gray-500 uppercase tracking-wider">{n.type}</span>
                    </div>
                  </div>
                  <button
                    onClick={e => { e.stopPropagation(); remove(n.id); }}
                    className="shrink-0 p-1.5 rounded-lg opacity-0 group-hover:opacity-100 hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-all"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        )}
      </div>
    </div>
  );
}
