import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { BookOpen, Plus, Trash2, Filter } from "lucide-react";
import { toast } from "sonner";
import { fetcher, api } from "@/services/api";
import { useAuth } from "@/contexts/AuthContext";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

type Competency = {
  id: string;
  name: string;
  category: "Service" | "Technical" | "Leadership" | "Compliance";
  level: number;
  description: string | null;
  department: string | null;
  createdAt: string;
};

const CATEGORY_COLORS: Record<Competency["category"], string> = {
  Service: "bg-amber-50 text-amber-800 border border-amber-200",
  Technical: "bg-sky-50 text-sky-800 border border-sky-200",
  Leadership: "bg-violet-50 text-violet-800 border border-violet-200",
  Compliance: "bg-rose-50 text-rose-800 border border-rose-200",
};

const LEVEL_DOTS = ["", "●○○○", "●●○○", "●●●○", "●●●●"];
const LEVEL_LABEL = ["", "Foundational", "Proficient", "Advanced", "Expert"];

export default function CompetencyTab() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const isAdmin = ["ADMINISTRATOR", "HR_MANAGER"].includes(user?.role ?? "");

  const [filterCategory, setFilterCategory] = useState<string>("ALL");
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    name: "", category: "Service" as Competency["category"],
    level: 1, description: "", department: "",
  });

  const { data, isLoading } = useQuery({
    queryKey: ["competencies", filterCategory],
    queryFn: () => {
      const p = new URLSearchParams();
      if (filterCategory !== "ALL") p.append("category", filterCategory);
      return fetcher<{ data: Competency[] }>(`/performance/competencies?${p}`);
    },
  });

  const competencies = data?.data ?? [];
  const refresh = () => qc.invalidateQueries({ queryKey: ["competencies"] });

  const create = useMutation({
    mutationFn: (body: typeof form) => api.post("/performance/competencies", { ...body, level: Number(body.level) }),
    onSuccess: () => { refresh(); setCreating(false); toast.success("Competency added"); },
    onError: () => toast.error("Could not add competency"),
  });

  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/performance/competencies/${id}`),
    onSuccess: () => { refresh(); toast.success("Competency removed"); },
    onError: () => toast.error("Could not remove competency"),
  });

  // Group by category
  const grouped: Record<string, Competency[]> = {};
  competencies.forEach((c) => {
    if (!grouped[c.category]) grouped[c.category] = [];
    (grouped[c.category] as Competency[]).push(c);
  });

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <Filter className="size-3.5 text-slate-400" />
          {["ALL", "Service", "Technical", "Leadership", "Compliance"].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilterCategory(cat)}
              className={`px-3 py-1 rounded-full text-xs font-semibold transition ${
                filterCategory === cat
                  ? "bg-[#201c10] text-white"
                  : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
        {isAdmin && (
          <Button onClick={() => setCreating(!creating)}>
            <Plus className="size-4" /> Add Competency
          </Button>
        )}
      </div>

      {/* Create Form */}
      {creating && (
        <Card className="p-6">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4">Add Competency</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 sm:col-span-2">
              Competency Name *
              <input
                autoFocus
                placeholder="e.g., VIP Guest Recovery, Opera PMS Proficiency"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.04] px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#C9A227]/40"
              />
            </label>
            <label className="grid gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
              Category
              <select
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value as Competency["category"] }))}
                className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.04] px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#C9A227]/40"
              >
                <option>Service</option>
                <option>Technical</option>
                <option>Leadership</option>
                <option>Compliance</option>
              </select>
            </label>
            <label className="grid gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
              Level
              <select
                value={form.level}
                onChange={(e) => setForm((f) => ({ ...f, level: Number(e.target.value) }))}
                className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.04] px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#C9A227]/40"
              >
                {[1, 2, 3, 4].map((n) => (
                  <option key={n} value={n}>{n} — {LEVEL_LABEL[n]}</option>
                ))}
              </select>
            </label>
            <label className="grid gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
              Department (optional)
              <input
                placeholder="Leave blank for all departments"
                value={form.department}
                onChange={(e) => setForm((f) => ({ ...f, department: e.target.value }))}
                className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.04] px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#C9A227]/40"
              />
            </label>
            <label className="grid gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 sm:col-span-2">
              Description
              <textarea
                rows={2}
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                placeholder="What does this competency look like in practice?"
                className="resize-none rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.04] px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#C9A227]/40"
              />
            </label>
            <div className="flex gap-2 sm:col-span-2">
              <Button onClick={() => { if (!form.name.trim()) return toast.error("Name required"); create.mutate(form); }} disabled={create.isPending}>
                {create.isPending ? "Adding…" : "Add Competency"}
              </Button>
              <Button variant="secondary" onClick={() => setCreating(false)}>Cancel</Button>
            </div>
          </div>
        </Card>
      )}

      {/* Competency Matrix */}
      {isLoading ? (
        <div className="text-sm text-slate-400 text-center p-8">Loading competencies…</div>
      ) : competencies.length === 0 ? (
        <Card className="p-12 text-center">
          <BookOpen className="size-10 text-slate-300 mx-auto mb-3" />
          <h3 className="font-bold text-slate-800 dark:text-white">No competencies defined</h3>
          <p className="text-xs text-slate-400 mt-1">
            {isAdmin ? "Add competencies to build your hotel's skills framework." : "HR hasn't configured competencies yet."}
          </p>
        </Card>
      ) : (
        <div className="space-y-6">
          {Object.entries(grouped).map(([category, items]) => (
            <div key={category}>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">{category}</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {items.map((comp) => (
                  <Card key={comp.id} className="p-4 hover:shadow-sm transition-shadow">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${CATEGORY_COLORS[comp.category as Competency["category"]]}`}>
                            {comp.category}
                          </span>
                          {comp.department && (
                            <span className="text-[10px] text-slate-400">{comp.department}</span>
                          )}
                        </div>
                        <h4 className="text-sm font-semibold text-slate-900 dark:text-white leading-tight">{comp.name}</h4>
                        {comp.description && (
                          <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">{comp.description}</p>
                        )}
                        <div className="flex items-center gap-2 mt-2">
                          <span className="text-[#C9A227] text-xs font-mono">{LEVEL_DOTS[comp.level]}</span>
                          <span className="text-[11px] text-slate-400">{LEVEL_LABEL[comp.level]}</span>
                        </div>
                      </div>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => { if (window.confirm(`Remove "${comp.name}"?`)) remove.mutate(comp.id); }}
                          disabled={remove.isPending}
                          className="rounded-lg p-1.5 text-slate-300 hover:bg-rose-50 hover:text-rose-500 transition shrink-0"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      )}
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
