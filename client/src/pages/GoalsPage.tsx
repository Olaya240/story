import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Circle, Plus, Target, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api, fetcher } from "@/services/api";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState, PageLoadingState } from "@/components/ui/State";
import { PageShell } from "@/components/ui/PageShell";

type Goal = {
  id: string; title: string; description: string | null; dueDate: string; progress: number;
  status: "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED" | "ON_HOLD";
  employee: { id: string; name: string; department: string };
};
const statusLabel: Record<Goal["status"], string> = { NOT_STARTED: "Not started", IN_PROGRESS: "In progress", COMPLETED: "Completed", ON_HOLD: "On hold" };

export default function GoalsPage() {
  const client = useQueryClient();
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState("");
  const { data, isLoading, isError, refetch } = useQuery({ queryKey: ["goals"], queryFn: () => fetcher<{ data: Goal[] }>("/goals") });
  const goals = data?.data ?? [];
  const averageProgress = useMemo(() => goals.length ? Math.round(goals.reduce((total, goal) => total + goal.progress, 0) / goals.length) : 0, [goals]);
  const refresh = () => client.invalidateQueries({ queryKey: ["goals"] });
  const create = useMutation({
    mutationFn: (body: { title: string; description?: string; dueDate: string }) => api.post("/goals", body),
    onSuccess: () => { refresh(); setCreating(false); setTitle(""); setDescription(""); setDueDate(""); toast.success("Goal created"); },
    onError: () => toast.error("We could not create this goal. Please try again.")
  });
  const update = useMutation({ mutationFn: ({ id, body }: { id: string; body: Partial<Pick<Goal, "status" | "progress">> }) => api.patch(`/goals/${id}`, body), onSuccess: refresh, onError: () => toast.error("We could not update this goal.") });
  const remove = useMutation({ mutationFn: (id: string) => api.delete(`/goals/${id}`), onSuccess: () => { refresh(); toast.success("Goal removed"); }, onError: () => toast.error("We could not remove this goal.") });
  const submit = (event: React.FormEvent) => { event.preventDefault(); if (!title.trim() || !dueDate) return toast.error("Add a goal title and due date."); create.mutate({ title: title.trim(), description: description.trim() || undefined, dueDate }); };

  if (isLoading) return <PageLoadingState />;
  if (isError) return <EmptyState title="Goals could not be loaded" description="Check your connection and try again." action={<Button onClick={() => refetch()}>Try again</Button>} />;
  return <PageShell eyebrow="Goals" title="Goals that move work forward" description="Keep priorities, progress, and deadlines connected to the people responsible for them." actions={<Button onClick={() => setCreating(true)}><Plus className="size-4" /> Create goal</Button>}>
    <div className="grid gap-4 sm:grid-cols-3"><Metric label="Visible goals" value={String(goals.length)} /><Metric label="Average progress" value={`${averageProgress}%`} /><Metric label="Completed" value={String(goals.filter((goal) => goal.status === "COMPLETED").length)} /></div>
    {creating && <Card className="p-6"><form onSubmit={submit} className="grid gap-4 md:grid-cols-2">
      <label className="grid gap-1.5 text-sm font-medium text-ink">Goal title<input autoFocus value={title} onChange={(event) => setTitle(event.target.value)} maxLength={140} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none ring-gold/20 focus:ring-4 dark:border-white/10 dark:bg-white/5 dark:text-white" /></label>
      <label className="grid gap-1.5 text-sm font-medium text-ink">Due date<input type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none ring-gold/20 focus:ring-4 dark:border-white/10 dark:bg-white/5 dark:text-white" /></label>
      <label className="grid gap-1.5 text-sm font-medium text-ink md:col-span-2">Description <span className="font-normal text-slate-400">(optional)</span><textarea value={description} onChange={(event) => setDescription(event.target.value)} maxLength={1000} rows={3} className="resize-none rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none ring-gold/20 focus:ring-4 dark:border-white/10 dark:bg-white/5 dark:text-white" /></label>
      <div className="flex gap-2 md:col-span-2"><Button type="submit" disabled={create.isPending}>{create.isPending ? "Creating…" : "Create goal"}</Button><Button type="button" variant="secondary" onClick={() => setCreating(false)}>Cancel</Button></div>
    </form></Card>}
    {goals.length === 0 ? <EmptyState title="No goals yet" description="Create the first goal to start tracking progress here." action={<Button onClick={() => setCreating(true)}><Plus className="size-4" /> Create goal</Button>} /> : <div className="grid gap-3">{goals.map((goal) => {
      const complete = goal.status === "COMPLETED";
      return <Card key={goal.id} className="p-5"><div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between"><div className="flex min-w-0 gap-3"><button type="button" aria-label={complete ? "Reopen goal" : "Mark goal complete"} onClick={() => update.mutate({ id: goal.id, body: complete ? { status: "IN_PROGRESS", progress: Math.min(goal.progress, 99) } : { status: "COMPLETED", progress: 100 } })} disabled={update.isPending} className="mt-0.5 shrink-0 text-gold disabled:opacity-50">{complete ? <CheckCircle2 className="size-5" /> : <Circle className="size-5" />}</button><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h2 className="font-semibold text-ink dark:text-white">{goal.title}</h2><span className="rounded-full bg-gold/10 px-2 py-0.5 text-[11px] font-semibold text-[#8c6c00] dark:text-[#e5be44]">{statusLabel[goal.status]}</span></div>{goal.description && <p className="mt-1.5 text-sm leading-6 text-slate-500 dark:text-slate-400">{goal.description}</p>}<p className="mt-3 text-xs text-slate-400">{goal.employee.name} · {goal.employee.department} · Due {new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" }).format(new Date(goal.dueDate))}</p></div></div><div className="flex items-center gap-3 sm:justify-end"><label className="flex items-center gap-2 text-xs font-medium text-slate-500">Progress<input aria-label={`Progress for ${goal.title}`} type="number" min="0" max="100" value={goal.progress} onChange={(event) => update.mutate({ id: goal.id, body: { progress: Math.max(0, Math.min(100, Number(event.target.value))) } })} disabled={update.isPending || complete} className="w-14 rounded-lg border border-slate-200 bg-white px-2 py-1 text-right text-xs text-ink dark:border-white/10 dark:bg-white/5 dark:text-white" />%</label><button type="button" onClick={() => { if (window.confirm(`Remove “${goal.title}”?`)) remove.mutate(goal.id); }} disabled={remove.isPending} className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50" aria-label={`Remove ${goal.title}`}><Trash2 className="size-4" /></button></div></div><div className="mt-4 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-white/10"><div className="h-full rounded-full bg-[#C9A227] transition-all" style={{ width: `${goal.progress}%` }} /></div></Card>;
    })}</div>}
  </PageShell>;
}

function Metric({ label, value }: { label: string; value: string }) { return <Card className="p-5"><div className="flex items-center justify-between"><p className="text-sm font-medium text-slate-500 dark:text-slate-400">{label}</p><Target className="size-4 text-gold" /></div><p className="mt-3 text-3xl font-semibold tracking-[-0.05em] text-ink dark:text-white">{value}</p></Card>; }
