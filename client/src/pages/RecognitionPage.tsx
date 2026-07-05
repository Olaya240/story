import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { Recognition } from "@story/shared";
import { Award, Heart, MessageCircle, Send, Trophy, X } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, SectionHeader } from "@/components/ui/Card";
import { PageShell } from "@/components/ui/PageShell";
import { fetcher } from "@/services/api";

export default function RecognitionPage() {
  const { data } = useQuery({ queryKey: ["recognitions"], queryFn: () => fetcher<{ data: Recognition[] }>("/recognitions") });
  const [createdRecognitions, setCreatedRecognitions] = useState<Recognition[]>([]);
  const [overrides, setOverrides] = useState<Record<string, Recognition>>({});
  const [showComposer, setShowComposer] = useState(false);
  const [draft, setDraft] = useState({ to: "", message: "" });
  const recognitions = useMemo(() => [...createdRecognitions, ...(data?.data ?? []).map((item) => overrides[item.id] ?? item)], [createdRecognitions, data?.data, overrides]);

  const updateRecognition = (id: string, updater: (recognition: Recognition) => Recognition) => {
    const current = recognitions.find((item) => item.id === id);
    if (!current) return;
    const next = updater(current);
    if (createdRecognitions.some((item) => item.id === id)) setCreatedRecognitions((items) => items.map((item) => item.id === id ? next : item));
    else setOverrides((items) => ({ ...items, [id]: next }));
  };

  const sendRecognition = () => {
    if (!draft.to.trim() || !draft.message.trim()) return;
    setCreatedRecognitions((current) => [{ id: `local-rec-${Date.now()}`, from: "Redoine El Fakir", to: draft.to.trim(), badge: "Service Star", category: "Teamwork", message: draft.message.trim(), reactions: 0, comments: 0, createdAt: new Date().toISOString().slice(0, 10) }, ...current]);
    setDraft({ to: "", message: "" });
    setShowComposer(false);
  };

  return (
    <PageShell eyebrow="Culture rituals" title="Recognition" description="Make excellent service visible, reinforce the right behaviors, and help managers celebrate meaningful contributions." actions={<Button onClick={() => setShowComposer((value) => !value)}><Send className="size-4" />Send recognition</Button>}>
      {showComposer ? <Card><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-lg font-semibold text-ink">Send recognition</h2><p className="mt-1 text-sm text-muted-foreground">Creates a local recognition moment.</p></div><Button variant="ghost" onClick={() => setShowComposer(false)}><X className="size-4" />Close</Button></div><div className="mt-5 grid gap-3 md:grid-cols-[.7fr_1fr_auto]"><input className="h-11 rounded-xl border border-border bg-muted/60 px-3 text-sm outline-none focus:ring-2 focus:ring-gold/30" placeholder="Employee name" value={draft.to} onChange={(event) => setDraft({ ...draft, to: event.target.value })} /><input className="h-11 rounded-xl border border-border bg-muted/60 px-3 text-sm outline-none focus:ring-2 focus:ring-gold/30" placeholder="Recognition message" value={draft.message} onChange={(event) => setDraft({ ...draft, message: event.target.value })} /><Button onClick={sendRecognition}><Send className="size-4" />Send</Button></div></Card> : null}
      <div className="grid gap-6 xl:grid-cols-[1fr_23rem]"><div className="space-y-4">{recognitions.map((recognition) => <Card key={recognition.id}><div className="flex gap-4"><div className="grid size-12 shrink-0 place-items-center rounded-lg bg-gold/15 text-gold"><Award className="size-6" /></div><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><p className="font-semibold text-ink">{recognition.from} recognized {recognition.to}</p><Badge tone="gold">{recognition.badge}</Badge></div><p className="mt-3 leading-7 text-muted-foreground">{recognition.message}</p><div className="mt-4 flex gap-4 text-sm text-muted-foreground"><button className="inline-flex items-center gap-1 rounded-lg px-2 py-1 hover:bg-muted hover:text-ink" onClick={() => updateRecognition(recognition.id, (item) => ({ ...item, reactions: item.reactions + 1 }))}><Heart className="size-4" />{recognition.reactions}</button><button className="inline-flex items-center gap-1 rounded-lg px-2 py-1 hover:bg-muted hover:text-ink" onClick={() => updateRecognition(recognition.id, (item) => ({ ...item, comments: item.comments + 1 }))}><MessageCircle className="size-4" />{recognition.comments}</button></div></div></div></Card>)}</div><Card><SectionHeader title="Leaderboard" eyebrow="This month" action={<Trophy className="size-5 text-gold" />} />{[["Rehab Waaziz", 96], ["Bassma Elmekkaoui", 92], ["Youssef El Ardi", 88], ["Saad Melouni", 84]].map(([name, score], index) => <button key={name as string} className="mb-3 flex w-full items-center justify-between rounded-lg border border-border bg-muted/60 p-3 text-left transition hover:bg-muted"><span className="font-semibold text-ink">{index + 1}. {name as string}</span><Badge tone="gold">{score}</Badge></button>)}</Card></div>
    </PageShell>
  );
}
