import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { Survey } from "@story/shared";
import { BarChart3, Clock3, MessageSquareText, Plus, Send, X } from "lucide-react";
import { SurveyPieChart } from "@/components/charts/Charts";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PageShell } from "@/components/ui/PageShell";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { fetcher } from "@/services/api";

export default function SurveysPage() {
  const { data } = useQuery({ queryKey: ["surveys"], queryFn: () => fetcher<{ data: Survey[] }>("/surveys") });
  const [createdSurveys, setCreatedSurveys] = useState<Survey[]>([]);
  const [activeSurvey, setActiveSurvey] = useState<Survey | null>(null);
  const [showBuilder, setShowBuilder] = useState(false);
  const [draftTitle, setDraftTitle] = useState("");
  const surveys = useMemo(() => [...createdSurveys, ...(data?.data ?? [])], [createdSurveys, data?.data]);

  const buildSurvey = () => {
    if (!draftTitle.trim()) return;
    setCreatedSurveys((current) => [{ id: `local-survey-${Date.now()}`, title: draftTitle.trim(), type: "Pulse", participation: 0, score: 0, closesAt: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10), responses: 0 }, ...current]);
    setDraftTitle("");
    setShowBuilder(false);
  };

  return (
    <PageShell eyebrow="Employee voice" title="Surveys" description="Collect honest feedback, monitor participation, and give leaders confidence in the quality of employee sentiment data." actions={<Button onClick={() => setShowBuilder((value) => !value)}><Plus className="size-4" />Build survey</Button>}>
      {showBuilder ? <Card><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-lg font-semibold text-ink">Build survey</h2><p className="mt-1 text-sm text-muted-foreground">Creates a local survey draft.</p></div><Button variant="ghost" onClick={() => setShowBuilder(false)}><X className="size-4" />Close</Button></div><div className="mt-5 grid gap-3 md:grid-cols-[1fr_auto]"><input className="h-11 rounded-xl border border-border bg-muted/60 px-3 text-sm outline-none focus:ring-2 focus:ring-gold/30" placeholder="Survey title" value={draftTitle} onChange={(event) => setDraftTitle(event.target.value)} /><Button onClick={buildSurvey}><Send className="size-4" />Create</Button></div></Card> : null}
      {activeSurvey ? <Card><div className="flex flex-wrap items-start justify-between gap-3"><div><Badge tone="navy">{activeSurvey.type}</Badge><h2 className="mt-3 text-xl font-semibold text-ink">{activeSurvey.title}</h2><p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-600"><span className="inline-flex items-center gap-1"><MessageSquareText className="size-3.5 text-gold" />{activeSurvey.responses} responses</span><span className="inline-flex items-center gap-1"><span className="size-1.5 rounded-full bg-slate-400" />score {activeSurvey.score}</span><span className="inline-flex items-center gap-1"><Clock3 className="size-3.5 text-gold" />closes {activeSurvey.closesAt}</span></p></div><Button variant="ghost" onClick={() => setActiveSurvey(null)}><X className="size-4" />Close</Button></div></Card> : null}
      <div className="grid gap-5 xl:grid-cols-[1fr_22rem]">
        <Card><div className="space-y-4">{surveys.map((survey) => <button key={survey.id} className="grid w-full gap-4 rounded-lg border border-border bg-muted/60 p-4 text-left transition hover:bg-muted md:grid-cols-[1fr_auto_auto] md:items-center" onClick={() => setActiveSurvey(survey)}><div><div className="flex flex-wrap gap-2"><p className="font-semibold text-ink">{survey.title}</p><Badge tone="navy">{survey.type}</Badge></div><p className="mt-1 text-sm text-muted-foreground">Closes {survey.closesAt}</p><ProgressBar value={survey.participation} className="mt-3" /></div><span className="inline-flex items-center gap-2 text-sm text-muted-foreground"><MessageSquareText className="size-4" />{survey.responses} responses</span><span className="inline-flex items-center gap-2 font-semibold text-gold"><BarChart3 className="size-4" />{survey.score}</span></button>)}</div></Card>
        <SurveyPieChart />
      </div>
    </PageShell>
  );
}
