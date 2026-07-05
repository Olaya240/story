import { Building, Globe2, LockKeyhole, Palette, Shield, Users, type LucideIcon } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { PageShell } from "@/components/ui/PageShell";

const settings: Array<{ title: string; copy: string; Icon: LucideIcon; badge: string }> = [
  { title: "Company settings", copy: "Brand, property details, and locations", Icon: Building, badge: "Company" },
  { title: "Departments", copy: "Teams, managers, and reporting lines", Icon: Users, badge: "People" },
  { title: "Permissions", copy: "Role-based access and approval rules", Icon: Shield, badge: "Access" },
  { title: "Theme", copy: "Light and dark mode preferences", Icon: Palette, badge: "Design" },
  { title: "Language", copy: "Regional language and locale defaults", Icon: Globe2, badge: "Locale" },
  { title: "Security", copy: "Session policies and password rules", Icon: LockKeyhole, badge: "Security" }
];

export default function SettingsPage() {
  return (
    <PageShell eyebrow="Administration" title="Settings" description="Configure the company workspace, departments, permissions, security, theme, and localization from one governance surface.">
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {settings.map(({ title, copy, Icon, badge }) => (
          <Card key={title} className="group cursor-pointer">
            <div className="flex items-start justify-between gap-3"><Icon className="size-5 text-gold" /><Badge tone="slate">{badge}</Badge></div>
            <h2 className="mt-6 font-semibold text-ink">{title}</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">{copy}</p>
          </Card>
        ))}
      </div>
    </PageShell>
  );
}
