import { LifeBuoy, MessageCircle, Search } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { PageShell } from "@/components/ui/PageShell";

export default function HelpCenterPage() {
  return (
    <PageShell eyebrow="Support" title="Help center" description="Give employees and managers quick access to guidance, policies, workflow support, and People & Culture contact paths.">
      <Card>
        <label className="mb-6 flex h-12 items-center gap-2 rounded-xl border border-border bg-muted/70 px-3">
          <Search className="size-4 text-muted-foreground" />
          <input className="w-full bg-transparent outline-none" placeholder="Search guides, policies, and workflows" />
        </label>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-lg border border-border bg-muted/60 p-5"><LifeBuoy className="mb-4 size-5 text-gold" /><Badge tone="navy">Guides</Badge><h2 className="mt-4 font-semibold text-ink">Platform guides</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">Learn how to manage employees, send recognition, publish news, and review analytics.</p></div>
          <div className="rounded-lg border border-border bg-muted/60 p-5"><MessageCircle className="mb-4 size-5 text-gold" /><Badge tone="gold">Support</Badge><h2 className="mt-4 font-semibold text-ink">Contact People & Culture</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">Route policy questions, employee concerns, and system requests to the right owner.</p></div>
        </div>
      </Card>
    </PageShell>
  );
}
