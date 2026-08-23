import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ChevronRight, Plus, MapPin, Lock } from "lucide-react";
import { toast } from "sonner";
import { fetcher, api } from "@/services/api";
import { useAuth } from "@/contexts/AuthContext";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

type CareerPath = {
  id: string;
  department: string;
  level: number;
  title: string;
  nextTitle: string | null;
  requiredMonths: number;
  coreSkills: string[];
  salaryRange: string | null;
};

type Profile = {
  skills: { id: string; name: string }[];
  currentCareer: { currentTitle: string; targetTitle: string; promotionReady: boolean; requiredSkills: string[] } | null;
  missingSkills: string[];
};

const DEPT_COLORS: Record<string, string> = {
  "Front Office": "bg-sky-100 text-sky-800",
  "Food & Beverage": "bg-amber-100 text-amber-800",
  "Housekeeping": "bg-violet-100 text-violet-800",
  "Concierge": "bg-rose-100 text-rose-800",
  "Finance": "bg-emerald-100 text-emerald-800",
  "Spa & Wellness": "bg-teal-100 text-teal-800",
};

const LEVEL_LABELS = ["", "Entry Level", "Senior", "Supervisor", "Manager", "Executive"];

export default function CareerRoadmapTab() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const isAdmin = ["ADMINISTRATOR", "HR_MANAGER"].includes(user?.role ?? "");

  const [activeDept, setActiveDept] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    department: "", level: 1, title: "", nextTitle: "", requiredMonths: 12,
    coreSkills: "", salaryRange: "",
  });

  const { data: pathData, isLoading: pathsLoading } = useQuery({
    queryKey: ["career-paths", activeDept],
    queryFn: () => fetcher<{ data: CareerPath[] }>(`/performance/career-paths${activeDept ? `?department=${encodeURIComponent(activeDept)}` : ""}`),
  });

  const { data: profileData } = useQuery({
    queryKey: ["performance-profile"],
    queryFn: () => fetcher<{ data: Profile }>("/performance/career-profile"),
  });

  const paths = pathData?.data ?? [];
  const profile = profileData?.data;
  const mySkills = profile?.skills.map((s) => s.name.toLowerCase().trim()) ?? [];

  const departments = [...new Set(paths.map((p) => p.department))];

  const createPath = useMutation({
    mutationFn: (body: typeof form) => api.post("/performance/career-paths", {
      ...body,
      level: Number(body.level),
      requiredMonths: Number(body.requiredMonths),
      coreSkills: body.coreSkills.split(",").map((s) => s.trim()).filter(Boolean),
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["career-paths"] });
      setCreating(false);
      toast.success("Career path created");
    },
    onError: () => toast.error("Could not create career path"),
  });

  // Group by department
  const grouped: Record<string, CareerPath[]> = {};
  paths.forEach((p) => {
    if (!grouped[p.department]) grouped[p.department] = [];
    (grouped[p.department] as CareerPath[]).push(p);
    (grouped[p.department] as CareerPath[]).sort((a, b) => a.level - b.level);
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="text-sm text-slate-500 dark:text-slate-400">
          Hotel career progression paths from entry level to executive roles.
        </div>
        {isAdmin && (
          <Button onClick={() => setCreating(!creating)}>
            <Plus className="size-4" /> Add Position
          </Button>
        )}
      </div>

      {/* Create Form */}
      {creating && (
        <Card className="p-6">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4">Add Career Path Position</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
              Department
              <input
                placeholder="e.g., Front Office"
                value={form.department}
                onChange={(e) => setForm((f) => ({ ...f, department: e.target.value }))}
                className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.04] px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#C9A227]/40"
              />
            </label>
            <label className="grid gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
              Level (1–5)
              <select
                value={form.level}
                onChange={(e) => setForm((f) => ({ ...f, level: Number(e.target.value) }))}
                className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.04] px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#C9A227]/40"
              >
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>{n} — {LEVEL_LABELS[n]}</option>
                ))}
              </select>
            </label>
            <label className="grid gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
              Position Title
              <input
                placeholder="e.g., Front Desk Agent"
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.04] px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#C9A227]/40"
              />
            </label>
            <label className="grid gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
              Next Title
              <input
                placeholder="e.g., Front Desk Supervisor"
                value={form.nextTitle}
                onChange={(e) => setForm((f) => ({ ...f, nextTitle: e.target.value }))}
                className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.04] px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#C9A227]/40"
              />
            </label>
            <label className="grid gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
              Min. Months in Role
              <input
                type="number" min={0}
                value={form.requiredMonths}
                onChange={(e) => setForm((f) => ({ ...f, requiredMonths: Number(e.target.value) }))}
                className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.04] px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#C9A227]/40"
              />
            </label>
            <label className="grid gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
              Salary Range
              <input
                placeholder="e.g., AED 5,000 – 8,000"
                value={form.salaryRange}
                onChange={(e) => setForm((f) => ({ ...f, salaryRange: e.target.value }))}
                className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.04] px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#C9A227]/40"
              />
            </label>
            <label className="grid gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 sm:col-span-2">
              Core Skills (comma-separated)
              <input
                placeholder="e.g., Guest Satisfaction, Opera PMS, Conflict Resolution"
                value={form.coreSkills}
                onChange={(e) => setForm((f) => ({ ...f, coreSkills: e.target.value }))}
                className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.04] px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#C9A227]/40"
              />
            </label>
            <div className="flex gap-2 sm:col-span-2">
              <Button onClick={() => createPath.mutate(form)} disabled={createPath.isPending}>
                {createPath.isPending ? "Creating…" : "Create Position"}
              </Button>
              <Button variant="secondary" onClick={() => setCreating(false)}>Cancel</Button>
            </div>
          </div>
        </Card>
      )}

      {pathsLoading ? (
        <div className="text-sm text-slate-400 text-center p-8">Loading career paths…</div>
      ) : paths.length === 0 ? (
        <Card className="p-12 text-center">
          <MapPin className="size-10 text-slate-300 mx-auto mb-3" />
          <h3 className="font-bold text-slate-800 dark:text-white">No career paths yet</h3>
          <p className="text-xs text-slate-400 mt-1">
            {isAdmin ? "Add hotel positions to create your career roadmap." : "Your HR team hasn't configured career paths yet."}
          </p>
        </Card>
      ) : (
        Object.entries(grouped).map(([dept, deptPaths]) => (
          <div key={dept}>
            <div className="flex items-center gap-2 mb-4">
              <span className={`rounded-full px-3 py-1 text-xs font-bold ${DEPT_COLORS[dept] || "bg-slate-100 text-slate-700"}`}>
                {dept}
              </span>
              <div className="flex-1 h-px bg-slate-200 dark:bg-white/10" />
            </div>

            {/* Ladder visualization */}
            <div className="flex items-start gap-0 overflow-x-auto pb-4">
              {deptPaths.map((path, index) => {
                const hasAllSkills = path.coreSkills.every((s) =>
                  mySkills.some((ms) => ms.includes(s.toLowerCase()) || s.toLowerCase().includes(ms))
                );
                const isCurrent = profile?.currentCareer?.currentTitle === path.title;
                const isTarget = profile?.currentCareer?.targetTitle === path.title;

                return (
                  <div key={path.id} className="flex items-center gap-0">
                    <div
                      className={`relative rounded-2xl p-4 min-w-[180px] max-w-[200px] border-2 transition-all ${
                        isCurrent
                          ? "border-[#C9A227] bg-[#FAF5E6] dark:bg-amber-950/30"
                          : isTarget
                          ? "border-emerald-400 bg-emerald-50 dark:bg-emerald-950/20"
                          : "border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.03]"
                      }`}
                    >
                      {isCurrent && (
                        <span className="absolute -top-2 left-3 rounded-full bg-[#C9A227] px-2 py-0.5 text-[10px] font-bold text-white">
                          YOU ARE HERE
                        </span>
                      )}
                      {isTarget && (
                        <span className="absolute -top-2 left-3 rounded-full bg-emerald-500 px-2 py-0.5 text-[10px] font-bold text-white">
                          TARGET
                        </span>
                      )}

                      <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                        {LEVEL_LABELS[path.level]}
                      </div>
                      <div className="text-sm font-bold text-slate-900 dark:text-white leading-tight mb-2">
                        {path.title}
                      </div>
                      <div className="text-[11px] text-slate-400 mb-2">
                        Min. {path.requiredMonths}mo experience
                      </div>
                      {path.salaryRange && (
                        <div className="text-[11px] text-slate-500 mb-2">
                          {path.salaryRange}
                        </div>
                      )}
                      <div className="flex flex-wrap gap-1">
                        {path.coreSkills.map((skill) => {
                          const owned = mySkills.some((ms) => ms.includes(skill.toLowerCase()) || skill.toLowerCase().includes(ms));
                          return (
                            <span
                              key={skill}
                              className={`rounded-full px-1.5 py-0.5 text-[10px] font-medium ${
                                owned
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-rose-50 text-rose-600"
                              }`}
                            >
                              {skill}
                            </span>
                          );
                        })}
                      </div>
                    </div>

                    {index < deptPaths.length - 1 && (
                      <div className="flex items-center px-2 shrink-0">
                        <ChevronRight className="size-5 text-slate-300" />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex items-center gap-4 mt-2 mb-6 text-[11px] text-slate-400">
              <div className="flex items-center gap-1.5">
                <div className="size-2.5 rounded-full bg-emerald-200" /> Skill acquired
              </div>
              <div className="flex items-center gap-1.5">
                <div className="size-2.5 rounded-full bg-rose-200" /> Missing skill
              </div>
              <div className="flex items-center gap-1.5">
                <div className="size-2.5 rounded-full border-2 border-[#C9A227]" /> Your current position
              </div>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
