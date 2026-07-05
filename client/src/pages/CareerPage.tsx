import { CheckCircle2, Flag, Target, TrendingUp } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card, SectionHeader } from "@/components/ui/Card";
import { PageShell } from "@/components/ui/PageShell";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { useAuth } from "@/contexts/AuthContext";

export default function CareerPage() {
  const { user } = useAuth();
  const roadmap = ["Current position review", "Required skills mapping", "Mentor assignment", "Promotion readiness panel"];
  return (
    <PageShell eyebrow="Growth roadmap" title="Career development" description="Give employees and managers a shared view of current role, future opportunities, readiness, and recommended learning.">
      <div className="grid gap-5 lg:grid-cols-[.75fr_1.25fr]">
        <Card><Target className="mb-5 size-6 text-gold" /><Badge tone="navy">Current position</Badge><h2 className="mt-4 text-2xl font-semibold text-ink">{user?.title}</h2><p className="mt-3 leading-7 text-muted-foreground">A guided career plan keeps goals, skills, recommendations, and promotion opportunities visible.</p><ProgressBar value={74} className="mt-6" /></Card>
        <Card><SectionHeader title="Roadmap" eyebrow="Next 90 days" action={<TrendingUp className="size-5 text-gold" />} /><div className="space-y-4">{roadmap.map((step, index) => <div key={step} className="flex gap-4 rounded-lg border border-border bg-muted/60 p-4"><div className="grid size-9 place-items-center rounded-full bg-gold/15 text-gold">{index < 2 ? <CheckCircle2 className="size-5" /> : <Flag className="size-5" />}</div><div><p className="font-semibold text-ink">{step}</p><p className="text-sm text-muted-foreground">{index < 2 ? "On track" : "Planned with manager"}</p></div></div>)}</div></Card>
      </div>
    </PageShell>
  );
}
