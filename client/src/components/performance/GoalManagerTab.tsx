import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Target, Trash2, CheckCircle2, Circle, ChevronDown, ChevronUp, Edit2, X, Check } from "lucide-react";
import { toast } from "sonner";
import { fetcher, api } from "@/services/api";
import { useAuth } from "@/contexts/AuthContext";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

type Goal = {
  id: string;
  title: string;
  description: string | null;
  dueDate: string;
  status: "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED" | "ON_HOLD";
  progress: number;
  category: "INDIVIDUAL" | "DEPARTMENT" | "ORGANIZATIONAL";
  department: string | null;
  employee: { id: string; name: string; title: string; avatar: string | null; department: string };
  createdAt: string;
};

const STATUS_COLORS: Record<string, string> = {
  NOT_STARTED: "bg-slate-100 text-slate-600",
  IN_PROGRESS: "bg-amber-50 text-amber-700",
  COMPLETED: "bg-emerald-50 text-emerald-700",
  ON_HOLD: "bg-rose-50 text-rose-600",
};

const CATEGORY_BADGE: Record<string, string> = {
  INDIVIDUAL: "bg-sky-50 text-sky-700",
  DEPARTMENT: "bg-violet-50 text-violet-700",
  ORGANIZATIONAL: "bg-orange-50 text-orange-700",
};

export default function GoalManagerTab() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const isManager = ["ADMINISTRATOR", "HR_MANAGER", "DEPARTMENT_MANAGER"].includes(user?.role ?? "");

  const [creating, setCreating] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [filterCategory, setFilterCategory] = useState("ALL");

  const [form, setForm] = useState({
    title: "", description: "", dueDate: "",
    category: "INDIVIDUAL" as Goal["category"],
    department: "", status: "IN_PROGRESS" as Goal["status"], progress: 0,
  });

  const { data, isLoading } = useQuery({
    queryKey: ["perf-goals", filterStatus, filterCategory],
    queryFn: () => {
      const p = new URLSearchParams();
      if (filterStatus !== "ALL") p.append("status", filterStatus);
      if (filterCategory !== "ALL") p.append("category", filterCategory);
      return fetcher<{ data: Goal[] }>(`/performance/goals?${p}`);
    },
  });

  const goals = data?.data ?? [];
  const refresh = () => qc.invalidateQueries({ queryKey: ["perf-goals"] });

  const resetForm = () => setForm({ title: "", description: "", dueDate: "", category: "INDIVIDUAL", department: "", status: "IN_PROGRESS", progress: 0 });

  const create = useMutation({
    mutationFn: (body: typeof form) => api.post("/performance/goals", body),
    onSuccess: () => { refresh(); setCreating(false); resetForm(); toast.success("Goal created"); },
    onError: () => toast.error("Could not create goal"),
  });

  const update = useMutation({
    mutationFn: ({ id, body }: { id: string; body: Partial<typeof form> }) => api.patch(`/performance/goals/${id}`, body),
    onSuccess: () => { refresh(); setEditId(null); toast.success("Goal updated"); },
    onError: () => toast.error("Could not update goal"),
  });

  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/performance/goals/${id}`),
    onSuccess: () => { refresh(); toast.success("Goal removed"); },
    onError: () => toast.error("Could not remove goal"),
  });

  const toggleComplete = (g: Goal) => {
    const done = g.status === "COMPLETED";
    update.mutate({ id: g.id, body: { status: done ? "IN_PROGRESS" : "COMPLETED", progress: done ? 50 : 100 } });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.dueDate) return toast.error("Title and due date are required.");
    if (editId) {
      update.mutate({ id: editId, body: form });
    } else {
      create.mutate(form);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          {["ALL", "NOT_STARTED", "IN_PROGRESS", "COMPLETED", "ON_HOLD"].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setFilterStatus(s)}
              className={`px-3 py-1 rounded-full text-xs font-semibold transition ${
                filterStatus === s ? "bg-[#201c10] text-white" : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              {s === "ALL" ? "All" : s.replace("_", " ")}
            </button>
          ))}
        </div>
        <Button onClick={() => { setCreating(true); setEditId(null); resetForm(); }}>
          <Plus className="size-4" /> New Goal
        </Button>
      </div>

      {/* Create / Edit Form */}
      {(creating || editId) && (
        <Card className="p-6">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4">
            {editId ? "Edit Goal" : "Create New Goal"}
          </h3>
          <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 sm:col-span-2">
              Title *
              <input
                autoFocus
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                maxLength={200}
                placeholder="e.g., Achieve 95% guest satisfaction in Q4"
                className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.04] px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#C9A227]/40"
              />
            </label>
            <label className="grid gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
              Category
              <select
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value as Goal["category"] }))}
                className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.04] px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#C9A227]/40"
              >
                <option value="INDIVIDUAL">Individual</option>
                <option value="DEPARTMENT">Department</option>
                <option value="ORGANIZATIONAL">Organizational</option>
              </select>
            </label>
            <label className="grid gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
              Due Date *
              <input
                type="date"
                value={form.dueDate}
                onChange={(e) => setForm((f) => ({ ...f, dueDate: e.target.value }))}
                className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.04] px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#C9A227]/40"
              />
            </label>
            <label className="grid gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 sm:col-span-2">
              Description
              <textarea
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                rows={3}
                maxLength={1000}
                placeholder="Describe the success criteria…"
                className="resize-none rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.04] px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#C9A227]/40"
              />
            </label>
            {editId && (
              <label className="grid gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                Progress ({form.progress}%)
                <input
                  type="range"
                  min={0} max={100}
                  value={form.progress}
                  onChange={(e) => setForm((f) => ({ ...f, progress: Number(e.target.value) }))}
                  className="accent-[#C9A227]"
                />
              </label>
            )}
            <div className="flex gap-2 sm:col-span-2">
              <Button type="submit" disabled={create.isPending || update.isPending}>
                {create.isPending || update.isPending ? "Saving…" : editId ? "Update Goal" : "Create Goal"}
              </Button>
              <Button type="button" variant="secondary" onClick={() => { setCreating(false); setEditId(null); resetForm(); }}>
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* Goal Cards */}
      {isLoading ? (
        <div className="text-sm text-slate-400 text-center p-8">Loading goals…</div>
      ) : goals.length === 0 ? (
        <Card className="p-12 text-center">
          <Target className="size-10 text-slate-300 mx-auto mb-3" />
          <h3 className="font-bold text-slate-800 dark:text-white">No goals found</h3>
          <p className="text-xs text-slate-400 mt-1">Create your first goal to start tracking progress.</p>
        </Card>
      ) : (
        <div className="grid gap-3">
          {goals.map((goal) => {
            const complete = goal.status === "COMPLETED";
            const overdue = !complete && new Date(goal.dueDate) < new Date();
            return (
              <Card key={goal.id} className={`p-5 ${overdue ? "border-rose-200 dark:border-rose-900/40" : ""}`}>
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                  <div className="flex gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => toggleComplete(goal)}
                      disabled={update.isPending}
                      className="mt-0.5 shrink-0 text-[#C9A227] disabled:opacity-50"
                    >
                      {complete ? <CheckCircle2 className="size-5" /> : <Circle className="size-5" />}
                    </button>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <h3 className={`font-semibold text-sm ${complete ? "line-through text-slate-400" : "text-slate-900 dark:text-white"}`}>
                          {goal.title}
                        </h3>
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${STATUS_COLORS[goal.status]}`}>
                          {goal.status.replace("_", " ")}
                        </span>
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${CATEGORY_BADGE[goal.category]}`}>
                          {goal.category}
                        </span>
                        {overdue && (
                          <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold uppercase text-rose-600">
                            Overdue
                          </span>
                        )}
                      </div>
                      {goal.description && (
                        <p className="text-xs text-slate-500 mt-1 leading-relaxed">{goal.description}</p>
                      )}
                      <p className="text-[11px] text-slate-400 mt-2">
                        {goal.employee.name} · {goal.employee.department} · Due {new Date(goal.dueDate).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditId(goal.id);
                        setCreating(false);
                        setForm({
                          title: goal.title,
                          description: goal.description ?? "",
                          dueDate: (goal.dueDate.split("T")[0]) ?? "",
                          category: goal.category,
                          department: goal.department ?? "",
                          status: goal.status,
                          progress: goal.progress,
                        });
                      }}
                      className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-50 hover:text-slate-700"
                    >
                      <Edit2 className="size-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => { if (window.confirm(`Remove "${goal.title}"?`)) remove.mutate(goal.id); }}
                      disabled={remove.isPending}
                      className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                </div>
                <div className="mt-4 space-y-1">
                  <div className="flex justify-between text-[11px] text-slate-400">
                    <span>Progress</span>
                    <span>{goal.progress}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-100 dark:bg-white/10 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${overdue ? "bg-rose-400" : complete ? "bg-emerald-500" : "bg-[#C9A227]"}`}
                      style={{ width: `${goal.progress}%` }}
                    />
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
