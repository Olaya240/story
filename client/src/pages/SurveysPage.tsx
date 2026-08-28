import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  BarChart3,
  Calendar,
  CheckCircle2,
  Edit3,
  Eye,
  Filter,
  Lock,
  Plus,
  Search,
  Star,
  Trash2,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { api, fetcher } from "@/services/api";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState, PageLoadingState } from "@/components/ui/State";
import { PageShell } from "@/components/ui/PageShell";
import { EditSurveyModal } from "@/components/surveys/EditSurveyModal";
import { DeleteSurveyModal } from "@/components/surveys/DeleteSurveyModal";

type Question = {
  id: string;
  prompt: string;
  type: string;
  options: string[];
};

type Survey = {
  id: string;
  title: string;
  description?: string;
  anonymous: boolean;
  status: string;
  targetDepartment?: string | null;
  closesAt: string;
  questions: Question[];
  responseCount: number;
  participated: boolean;
};

export default function SurveysPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const staff = ["ADMINISTRATOR", "HR_MANAGER", "DEPARTMENT_MANAGER"].includes(user?.role ?? "");

  const [draft, setDraft] = useState(false);
  const [active, setActive] = useState<Survey | null>(null);
  const [surveyToEdit, setSurveyToEdit] = useState<Survey | null>(null);
  const [surveyToDelete, setSurveyToDelete] = useState<{ id: string; title: string } | null>(null);

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [deptFilter, setDeptFilter] = useState<string>("ALL");

  const [form, setForm] = useState({
    title: "",
    description: "",
    closesAt: "",
    anonymous: false,
    prompt: "",
    type: "RATING_5",
  });
  const [answers, setAnswers] = useState<Record<string, unknown>>({});

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["surveys", { scope: staff ? "manage" : "employee" }],
    queryFn: () =>
      fetcher<{ data: Survey[] }>(`/surveys${staff ? "?scope=manage" : ""}`),
  });

  const { data: deptData } = useQuery<{ data: { id: string; name: string }[] }>({
    queryKey: ["departments"],
    queryFn: () => fetcher<{ data: { id: string; name: string }[] }>("/departments"),
  });
  const departments = deptData?.data ?? [];

  const surveys = data?.data ?? [];
  const refresh = () => qc.invalidateQueries({ queryKey: ["surveys"] });

  const create = useMutation({
    mutationFn: () =>
      api.post("/surveys", {
        title: form.title,
        description: form.description,
        closesAt: form.closesAt,
        anonymous: form.anonymous,
        questions: [{ prompt: form.prompt, type: form.type, options: [] }],
      }),
    onSuccess: () => {
      refresh();
      setDraft(false);
      toast.success("Survey published successfully");
    },
    onError: () => toast.error("Could not publish survey"),
  });

  const submit = useMutation({
    mutationFn: () => api.post(`/surveys/${active?.id}/responses`, { answers }),
    onSuccess: () => {
      refresh();
      setActive(null);
      setAnswers({});
      toast.success("Thank you! Your response has been recorded.");
    },
    onError: () => toast.error("Could not submit response"),
  });

  // Filtered surveys
  const filteredSurveys = surveys.filter((s) => {
    if (statusFilter !== "ALL" && s.status !== statusFilter) return false;
    if (deptFilter !== "ALL" && s.targetDepartment !== deptFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        s.title.toLowerCase().includes(q) ||
        (s.description ?? "").toLowerCase().includes(q) ||
        (s.targetDepartment ?? "").toLowerCase().includes(q)
      );
    }
    return true;
  });

  if (isLoading) return <PageLoadingState />;
  if (isError) {
    return (
      <EmptyState
        title="Surveys unavailable"
        description="Could not load employee feedback programs. Please try again."
        action={<Button onClick={() => refetch()}>Try again</Button>}
      />
    );
  }

  return (
    <PageShell
      eyebrow="Surveys & Feedback"
      title="Survey Management"
      description="Design, deploy, and analyze employee pulse checks and engagement surveys."
      actions={
        staff ? (
          <Button onClick={() => setDraft(true)}>
            <Plus className="size-4" />
            New Survey
          </Button>
        ) : undefined
      }
    >
      {/* ── Quick Create Drawer ── */}
      {draft && (
        <Card className="p-6 relative overflow-hidden">
          <div className="absolute right-0 top-0 h-28 w-48 bg-[radial-gradient(circle,rgba(201,168,76,.15),transparent_70%)] pointer-events-none" />
          <h3 className="text-base font-semibold text-slate-900 dark:text-white mb-4">
            Quick Survey Creator
          </h3>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              create.mutate();
            }}
            className="grid gap-4 md:grid-cols-2"
          >
            <input
              required
              placeholder="Survey title"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="rounded-xl border border-black/[0.08] dark:border-white/[0.10] bg-white dark:bg-white/[0.05] p-3 text-sm"
            />
            <input
              required
              type="date"
              value={form.closesAt}
              onChange={(e) => setForm({ ...form, closesAt: e.target.value })}
              className="rounded-xl border border-black/[0.08] dark:border-white/[0.10] bg-white dark:bg-white/[0.05] p-3 text-sm"
            />
            <textarea
              required
              placeholder="Survey description or context for respondents"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              rows={2}
              className="rounded-xl border border-black/[0.08] dark:border-white/[0.10] bg-white dark:bg-white/[0.05] p-3 text-sm md:col-span-2"
            />
            <input
              required
              placeholder="Initial prompt / question"
              value={form.prompt}
              onChange={(e) => setForm({ ...form, prompt: e.target.value })}
              className="rounded-xl border border-black/[0.08] dark:border-white/[0.10] bg-white dark:bg-white/[0.05] p-3 text-sm"
            />
            <select
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value })}
              className="rounded-xl border border-black/[0.08] dark:border-white/[0.10] bg-white dark:bg-white/[0.05] p-3 text-sm"
            >
              <option value="RATING_5">Rating scale (1–5)</option>
              <option value="RATING_10">Rating scale (1–10)</option>
              <option value="TEXT">Text response</option>
              <option value="YES_NO">Yes / No option</option>
            </select>
            <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300 md:col-span-2">
              <input
                type="checkbox"
                checked={form.anonymous}
                onChange={(e) => setForm({ ...form, anonymous: e.target.checked })}
                className="size-4 accent-[#C9A227] rounded"
              />
              Enable anonymous mode (participant identities will not be recorded)
            </label>
            <div className="flex gap-2 md:col-span-2">
              <Button disabled={create.isPending}>
                {create.isPending ? "Publishing…" : "Publish Survey"}
              </Button>
              <Button type="button" variant="secondary" onClick={() => setDraft(false)}>
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* ── Active Survey Taking Form ── */}
      {active ? (
        <Card className="p-7 max-w-2xl mx-auto">
          <div className="flex items-center justify-between border-b border-black/[0.06] dark:border-white/[0.08] pb-4">
            <div>
              <h2 className="text-xl font-semibold text-slate-900 dark:text-white">{active.title}</h2>
              <p className="mt-1 text-xs text-slate-500">
                {active.anonymous
                  ? "🔒 Anonymous Survey — your identity is hidden in results."
                  : "👤 Named Survey — response is linked to your profile."}
              </p>
            </div>
            <span className="rounded-full bg-[#C9A227]/10 px-3 py-1 text-xs font-semibold text-[#C9A227]">
              {active.questions.length} question{active.questions.length > 1 ? "s" : ""}
            </span>
          </div>

          <div className="mt-6 space-y-6">
            {active.questions.map((q, idx) => (
              <fieldset key={q.id || idx} className="space-y-3">
                <legend className="font-semibold text-slate-900 dark:text-white text-sm">
                  {idx + 1}. {q.prompt}
                </legend>

                {q.type.startsWith("RATING") ? (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {Array.from(
                      { length: q.type === "RATING_10" ? 10 : 5 },
                      (_, i) => {
                        const val = i + 1;
                        const isSelected = answers[q.id] === val;
                        return (
                          <button
                            type="button"
                            key={i}
                            onClick={() => setAnswers({ ...answers, [q.id]: val })}
                            className={`size-10 rounded-xl font-bold text-sm transition-all ${
                              isSelected
                                ? "bg-[#C9A227] text-white shadow-md scale-105"
                                : "bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-200 hover:bg-[#C9A227]/20"
                            }`}
                          >
                            {val}
                          </button>
                        );
                      }
                    )}
                  </div>
                ) : q.type === "TEXT" ? (
                  <textarea
                    rows={3}
                    placeholder="Type your feedback here…"
                    onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
                    className="w-full rounded-xl border border-black/[0.08] dark:border-white/[0.10] bg-white dark:bg-white/[0.05] p-3 text-sm text-slate-900 dark:text-white"
                  />
                ) : (
                  <select
                    onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
                    className="w-full rounded-xl border border-black/[0.08] dark:border-white/[0.10] bg-white dark:bg-white/[0.05] p-3 text-sm text-slate-900 dark:text-white"
                  >
                    <option value="">Select an option</option>
                    {(q.options.length ? q.options : ["Yes", "No"]).map((x) => (
                      <option key={x} value={x}>
                        {x}
                      </option>
                    ))}
                  </select>
                )}
              </fieldset>
            ))}
          </div>

          <div className="mt-8 flex items-center justify-between border-t border-black/[0.06] dark:border-white/[0.08] pt-4">
            <Button
              onClick={() => submit.mutate()}
              disabled={
                submit.isPending ||
                Object.keys(answers).length !== active.questions.length
              }
            >
              {submit.isPending ? "Submitting…" : "Submit Response"}
            </Button>
            <Button variant="secondary" onClick={() => setActive(null)}>
              Cancel
            </Button>
          </div>
        </Card>
      ) : (
        <>
          {/* ── Search & Filter Controls ── */}
          <Card className="p-4">
            <div className="flex flex-col md:flex-row items-center justify-between gap-3">
              <div className="relative w-full md:w-80">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search surveys by name or department…"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full rounded-xl border border-black/[0.08] dark:border-white/[0.10] bg-white dark:bg-white/[0.05] pl-10 pr-4 py-2 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#C9A227]/40"
                />
              </div>

              <div className="flex items-center gap-2 w-full md:w-auto">
                <Filter className="size-4 text-slate-400" />
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="rounded-xl border border-black/[0.08] dark:border-white/[0.10] bg-white dark:bg-white/[0.05] px-3.5 py-2 text-sm text-slate-800 dark:text-white"
                >
                  <option value="ALL">All Statuses</option>
                  <option value="ACTIVE">Active</option>
                  <option value="DRAFT">Draft</option>
                  <option value="CLOSED">Closed</option>
                  <option value="ARCHIVED">Archived</option>
                </select>

                <select
                  value={deptFilter}
                  onChange={(e) => setDeptFilter(e.target.value)}
                  className="rounded-xl border border-black/[0.08] dark:border-white/[0.10] bg-white dark:bg-white/[0.05] px-3.5 py-2 text-sm text-slate-800 dark:text-white"
                >
                  <option value="ALL">All Departments</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.name}>{d.name}</option>
                  ))}
                </select>
              </div>
            </div>
          </Card>

          {/* ── Survey Cards Grid ── */}
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {filteredSurveys.length ? (
              filteredSurveys.map((s) => (
                <Card key={s.id} className="p-6 flex flex-col justify-between group">
                  <div>
                    {/* Card Header with Badges & Actions */}
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#C9A227]/10 px-2.5 py-0.5 text-[11px] font-bold text-[#C9A227]">
                        {s.anonymous ? <Lock className="size-3" /> : <Users className="size-3" />}
                        {s.anonymous ? "Anonymous" : "Standard"}
                      </span>

                      {staff && (
                        <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
                          {/* Edit button */}
                          <button
                            type="button"
                            onClick={() => setSurveyToEdit(s)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-[#C9A227] hover:bg-black/[0.04] dark:hover:bg-white/[0.08] transition"
                            title="Edit Survey"
                          >
                            <Edit3 className="size-3.5" />
                          </button>

                          {/* Delete button */}
                          <button
                            type="button"
                            onClick={() => setSurveyToDelete({ id: s.id, title: s.title })}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition"
                            title="Delete Survey"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    <Link to={`/app/surveys/${s.id}`} className="block group-hover:text-[#C9A227] transition">
                      <h2 className="font-semibold text-slate-900 dark:text-white line-clamp-1">
                        {s.title}
                      </h2>
                    </Link>

                    <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 line-clamp-2 min-h-[32px]">
                      {s.description || "Employee pulse feedback module"}
                    </p>

                    <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-slate-400 border-t border-black/[0.04] dark:border-white/[0.06] pt-3">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="size-3 text-slate-400" />
                        {new Date(s.closesAt).toLocaleDateString()}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <CheckCircle2 className="size-3 text-[#C9A227]" />
                        {s.responseCount} completed
                      </span>
                    </div>
                  </div>

                  {/* Card Bottom CTA */}
                  <div className="mt-5 flex gap-2">
                    {staff ? (
                      <>
                        <Link to={`/app/surveys/${s.id}`} className="flex-1">
                          <Button variant="secondary" className="w-full justify-center h-10 text-xs">
                            <Eye className="size-3.5" />
                            View Details
                          </Button>
                        </Link>
                        {!s.participated && s.status === "ACTIVE" && (
                          <Button
                            className="justify-center h-10 text-xs px-3"
                            onClick={() => setActive(s)}
                          >
                            Take
                          </Button>
                        )}
                      </>
                    ) : (
                      <Button
                        className="w-full justify-center"
                        onClick={() => setActive(s)}
                        disabled={s.participated || s.status !== "ACTIVE"}
                      >
                        {s.participated ? "Completed" : s.status !== "ACTIVE" ? s.status : "Open Survey"}
                      </Button>
                    )}
                  </div>
                </Card>
              ))
            ) : (
              <div className="col-span-full">
                <EmptyState
                  title="No surveys found"
                  description="Try clearing your search query or status filter."
                />
              </div>
            )}
          </div>
        </>
      )}

      {/* ── Edit Survey Modal ── */}
      {surveyToEdit && (
        <EditSurveyModal
          survey={surveyToEdit}
          onClose={() => setSurveyToEdit(null)}
        />
      )}

      {/* ── Delete Survey Modal ── */}
      {surveyToDelete && (
        <DeleteSurveyModal
          survey={surveyToDelete}
          onClose={() => setSurveyToDelete(null)}
        />
      )}
    </PageShell>
  );
}
