import { Award, BookOpen, KeyRound, Settings, type LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { PageShell } from "@/components/ui/PageShell";
import { useAuth } from "@/contexts/AuthContext";

const profileCards: Array<{ title: string; copy: string; Icon: LucideIcon }> = [
  { title: "Recognition", copy: "Badges and peer comments", Icon: Award },
  { title: "Certificates", copy: "Completed learning records", Icon: BookOpen },
  { title: "Password", copy: "Security and reset settings", Icon: KeyRound },
  { title: "Preferences", copy: "Theme and notifications", Icon: Settings }
];

export default function ProfilePage() {
  const { user } = useAuth();
  return (
    <PageShell eyebrow="Personal workspace" title="Profile" description="Manage personal information, recognition, certificates, courses, security, and notification preferences.">
      <Card><div className="flex flex-wrap items-center gap-5"><img src={user?.avatar} alt="" className="size-24 rounded-lg object-cover shadow-lg" /><div><p className="text-sm font-semibold uppercase tracking-wide text-gold">{user?.department}</p><h2 className="text-3xl font-semibold text-ink">{user?.name}</h2><p className="mt-1 text-muted-foreground">{user?.email}</p></div></div></Card>
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">{profileCards.map(({ title, copy, Icon }) => <Card key={title}><Icon className="mb-5 size-5 text-gold" /><h2 className="font-semibold text-ink">{title}</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">{copy}</p></Card>)}</div>
    </PageShell>
  );
}
