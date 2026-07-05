import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Bell, CheckCircle2, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PageShell } from "@/components/ui/PageShell";
import { fetcher } from "@/services/api";

type Notification = { id: string; type: string; title: string; unread: boolean; createdAt: string };

export default function NotificationsPage() {
  const { data } = useQuery({ queryKey: ["notifications"], queryFn: () => fetcher<{ data: Notification[] }>("/notifications") });
  const [notifications, setNotifications] = useState<Notification[]>([]);

  useEffect(() => {
    if (data?.data) setNotifications(data.data);
  }, [data?.data]);

  const unreadCount = notifications.filter((notification) => notification.unread).length;

  return (
    <PageShell
      eyebrow="Real-time reminders"
      title="Notifications"
      description="Prioritize employee experience updates, training reminders, survey nudges, recognition alerts, and system messages."
      actions={<Button variant="secondary" onClick={() => setNotifications((current) => current.map((notification) => ({ ...notification, unread: false })))}><CheckCircle2 className="size-4" />Mark all read</Button>}
    >
      <Card>
        <div className="mb-4 flex items-center justify-between gap-3"><p className="text-sm font-semibold text-muted-foreground">{unreadCount} unread reminder{unreadCount === 1 ? "" : "s"}</p><Button variant="ghost" onClick={() => setNotifications([])}><Trash2 className="size-4" />Clear all</Button></div>
        <div className="space-y-3">
          {notifications.length ? notifications.map((notification) => (
            <button key={notification.id} className="flex w-full items-center gap-4 rounded-lg border border-border bg-muted/60 p-4 text-left transition hover:bg-muted" onClick={() => setNotifications((current) => current.map((item) => item.id === notification.id ? { ...item, unread: false } : item))}>
              <div className="grid size-10 place-items-center rounded-full bg-gold/15 text-gold">{notification.unread ? <Bell className="size-5" /> : <CheckCircle2 className="size-5" />}</div>
              <div className="min-w-0 flex-1"><p className="font-semibold text-ink">{notification.title}</p><p className="text-sm text-muted-foreground">{notification.createdAt}</p></div>
              <Badge tone={notification.unread ? "gold" : "slate"}>{notification.type}</Badge>
              <span className="rounded-lg px-2 py-1 text-xs font-semibold text-muted-foreground transition hover:bg-white" onClick={(event) => { event.stopPropagation(); setNotifications((current) => current.filter((item) => item.id !== notification.id)); }}>Remove</span>
            </button>
          )) : <p className="rounded-lg border border-border bg-muted/60 p-6 text-center text-sm text-muted-foreground">No notifications left.</p>}
        </div>
      </Card>
    </PageShell>
  );
}
