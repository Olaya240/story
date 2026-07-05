import { useState } from "react";
import { Download, FileText, X } from "lucide-react";
import { DepartmentBarChart, ExperienceTrendChart, SurveyPieChart } from "@/components/charts/Charts";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, SectionHeader } from "@/components/ui/Card";
import { PageShell } from "@/components/ui/PageShell";

export default function AnalyticsPage() {
  const reports = ["Employee satisfaction", "Training completion", "Recognition statistics", "Turnover risk", "Survey participation"];
  const [exported, setExported] = useState(false);
  const [selectedReport, setSelectedReport] = useState<string | null>(null);

  return (
    <PageShell eyebrow="HR intelligence" title="Analytics" description="Turn engagement, learning, recognition, and survey data into executive-ready insight and targeted manager action." actions={<Button onClick={() => setExported(true)}><Download className="size-4" />Export reports</Button>}>
      {exported ? <Card><div className="flex flex-wrap items-start justify-between gap-3"><div><Badge tone="green">Export ready</Badge><h2 className="mt-3 text-lg font-semibold text-ink">Executive reports exported</h2><p className="mt-1 text-sm text-muted-foreground">A local export package has been prepared for satisfaction, training, recognition, risk, and survey participation.</p></div><Button variant="ghost" onClick={() => setExported(false)}><X className="size-4" />Dismiss</Button></div></Card> : null}
      {selectedReport ? <Card><div className="flex flex-wrap items-start justify-between gap-3"><div><Badge tone="gold">Executive</Badge><h2 className="mt-3 text-lg font-semibold text-ink">{selectedReport}</h2><p className="mt-1 text-sm text-muted-foreground">Report opened with department filters, date ranges, and summary metrics.</p></div><Button variant="ghost" onClick={() => setSelectedReport(null)}><X className="size-4" />Close</Button></div></Card> : null}
      <div className="grid gap-5 xl:grid-cols-2"><ExperienceTrendChart /><DepartmentBarChart /></div>
      <div className="grid gap-5 xl:grid-cols-[22rem_1fr]"><SurveyPieChart /><Card><SectionHeader title="Report library" eyebrow="Ready to export" /><div className="grid gap-3 md:grid-cols-2">{reports.map((report) => <button key={report} className="rounded-lg border border-border bg-muted/60 p-4 text-left transition hover:bg-muted" onClick={() => setSelectedReport(report)}><Badge tone="gold">Executive</Badge><p className="mt-3 font-semibold text-ink">{report}</p><p className="mt-2 text-sm leading-6 text-muted-foreground">Includes department filters, date ranges, and summary metrics.</p><span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-gold"><FileText className="size-4" />Open report</span></button>)}</div></Card></div>
    </PageShell>
  );
}
