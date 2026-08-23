import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Star, ClipboardList, CheckCircle2, Clock, AlertCircle, User, ChevronDown, ChevronUp } from "lucide-react";
import { toast } from "sonner";
import { fetcher, api } from "@/services/api";
import { useAuth } from "@/contexts/AuthContext";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

type Review = {
  id: string;
  cycleName: string;
  status: "PENDING_SELF" | "PENDING_MANAGER" | "COMPLETED";
  selfScore: number | null;
  selfAssessment: string | null;
  managerScore: number | null;
  managerFeedback: string | null;
  finalScore: number | null;
  reviewedAt: string | null;
  employee: { id: string; name: string; title: string; avatar: string | null; department: string };
  reviewer: { id: string; name: string; title: string; avatar: string | null; department: string };
  createdAt: string;
};

const STATUS_MAP: Record<Review["status"], { label: string; color: string; icon: React.ReactNode }> = {
  PENDING_SELF: {
    label: "Self-Assessment Due",
    color: "bg-amber-50 text-amber-700",
    icon: <AlertCircle className="size-3.5 text-amber-500" />,
  },
  PENDING_MANAGER: {
    label: "Manager Review Due",
    color: "bg-sky-50 text-sky-700",
    icon: <Clock className="size-3.5 text-sky-500" />,
  },
  COMPLETED: {
    label: "Completed",
    color: "bg-emerald-50 text-emerald-700",
    icon: <CheckCircle2 className="size-3.5 text-emerald-500" />,
  },
};

export default function ReviewsTab() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const isManager = ["ADMINISTRATOR", "HR_MANAGER", "DEPARTMENT_MANAGER"].includes(user?.role ?? "");

  const [expanded, setExpanded] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [selfForm, setSelfForm] = useState({ score: 7, assessment: "" });
  const [managerForm, setManagerForm] = useState({ score: 7, feedback: "" });
  const [newForm, setNewForm] = useState({ cycleName: "", employeeId: "" });

  const { data, isLoading } = useQuery({
    queryKey: ["perf-reviews"],
    queryFn: () => fetcher<{ data: Review[] }>("/performance/reviews"),
  });

  const { data: empData } = useQuery({
    queryKey: ["employees-light"],
    queryFn: () => fetcher<{ data: { id: string; name: string; title: string; department: string }[] }>("/employees?limit=200"),
    enabled: isManager,
  });

  const reviews = data?.data ?? [];
  const employees = empData?.data ?? [];
  const refresh = () => qc.invalidateQueries({ queryKey: ["perf-reviews"] });

  const createCycle = useMutation({
    mutationFn: (body: typeof newForm) => api.post("/performance/reviews", body),
    onSuccess: () => { refresh(); setCreating(false); setNewForm({ cycleName: "", employeeId: "" }); toast.success("Review cycle started"); },
    onError: () => toast.error("Could not create review cycle"),
  });

  const submitSelf = useMutation({
    mutationFn: ({ id, body }: { id: string; body: { selfScore: number; selfAssessment: string } }) =>
      api.post(`/performance/reviews/${id}/self`, body),
    onSuccess: () => { refresh(); setExpanded(null); toast.success("Self-assessment submitted"); },
    onError: () => toast.error("Could not submit self-assessment"),
  });

  const submitManager = useMutation({
    mutationFn: ({ id, body }: { id: string; body: { managerScore: number; managerFeedback: string } }) =>
      api.post(`/performance/reviews/${id}/manager`, body),
    onSuccess: () => { refresh(); setExpanded(null); toast.success("Manager review submitted. Review completed!"); },
    onError: () => toast.error("Could not submit manager review"),
  });

  return (
    <div className="space-y-6">
      {/* Manager: Create Cycle */}
      {isManager && (
        <div className="flex justify-end">
          <Button onClick={() => setCreating(!creating)}>
            <Plus className="size-4" /> Start Review Cycle
          </Button>
        </div>
      )}

      {creating && (
        <Card className="p-6">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4">New Performance Review Cycle</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
              Cycle Name *
              <input
                autoFocus
                placeholder="e.g., Q3 2026 Performance Review"
                value={newForm.cycleName}
                onChange={(e) => setNewForm((f) => ({ ...f, cycleName: e.target.value }))}
                className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.04] px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#C9A227]/40"
              />
            </label>
            <label className="grid gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
              Employee *
              <select
                value={newForm.employeeId}
                onChange={(e) => setNewForm((f) => ({ ...f, employeeId: e.target.value }))}
                className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.04] px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#C9A227]/40"
              >
                <option value="">Select employee…</option>
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.name} — {emp.department}
                  </option>
                ))}
              </select>
            </label>
            <div className="flex gap-2 sm:col-span-2">
              <Button
                onClick={() => {
                  if (!newForm.cycleName.trim() || !newForm.employeeId) return toast.error("All fields required");
                  createCycle.mutate(newForm);
                }}
                disabled={createCycle.isPending}
              >
                {createCycle.isPending ? "Starting…" : "Start Cycle"}
              </Button>
              <Button variant="secondary" onClick={() => setCreating(false)}>Cancel</Button>
            </div>
          </div>
        </Card>
      )}

      {/* Review List */}
      {isLoading ? (
        <div className="text-sm text-slate-400 text-center p-8">Loading reviews…</div>
      ) : reviews.length === 0 ? (
        <Card className="p-12 text-center">
          <ClipboardList className="size-10 text-slate-300 mx-auto mb-3" />
          <h3 className="font-bold text-slate-800 dark:text-white">No performance reviews yet</h3>
          <p className="text-xs text-slate-400 mt-1">
            {isManager ? "Start a new review cycle to kick off the process." : "Your manager hasn't started a review cycle yet."}
          </p>
        </Card>
      ) : (
        <div className="space-y-4">
          {reviews.map((review) => {
            const meta = STATUS_MAP[review.status];
            const isOpen = expanded === review.id;
            const canSelf = review.status === "PENDING_SELF" && review.employee.id === user?.id;
            const canManager = review.status === "PENDING_MANAGER" && (review.reviewer.id === user?.id || ["ADMINISTRATOR", "HR_MANAGER"].includes(user?.role ?? ""));

            return (
              <Card key={review.id} className="overflow-hidden">
                <div
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-5 cursor-pointer"
                  onClick={() => setExpanded(isOpen ? null : review.id)}
                >
                  <div className="flex items-start gap-4">
                    <div className="size-10 rounded-full bg-[#FAF5E6] flex items-center justify-center text-sm font-bold text-[#8B7319] shrink-0">
                      {review.employee.name[0]}
                    </div>
                    <div>
                      <div className="text-sm font-bold text-slate-900 dark:text-white">{review.cycleName}</div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {review.employee.name} · {review.employee.department} · Reviewer: {review.reviewer.name}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${meta.color}`}>
                      {meta.icon} {meta.label}
                    </div>
                    {review.status === "COMPLETED" && review.finalScore && (
                      <div className="flex items-center gap-1 text-sm font-bold text-[#C9A227]">
                        <Star className="size-4 fill-[#C9A227]" />{review.finalScore}/10
                      </div>
                    )}
                    {isOpen ? <ChevronUp className="size-4 text-slate-400" /> : <ChevronDown className="size-4 text-slate-400" />}
                  </div>
                </div>

                {isOpen && (
                  <div className="border-t border-slate-100 dark:border-white/[0.06] p-5 space-y-5">
                    {/* Scores */}
                    {review.status !== "PENDING_SELF" && (
                      <div className="grid grid-cols-3 gap-4 text-center">
                        <div>
                          <div className="text-xl font-bold text-slate-900 dark:text-white">{review.selfScore ?? "—"}</div>
                          <div className="text-[11px] text-slate-400 mt-0.5">Self Score</div>
                        </div>
                        <div>
                          <div className="text-xl font-bold text-slate-900 dark:text-white">{review.managerScore ?? "—"}</div>
                          <div className="text-[11px] text-slate-400 mt-0.5">Manager Score</div>
                        </div>
                        <div>
                          <div className="text-xl font-bold text-[#C9A227]">{review.finalScore ?? "—"}</div>
                          <div className="text-[11px] text-slate-400 mt-0.5">Final Score</div>
                        </div>
                      </div>
                    )}

                    {/* Assessments */}
                    {review.selfAssessment && (
                      <div>
                        <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Self Assessment</div>
                        <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">{review.selfAssessment}</p>
                      </div>
                    )}
                    {review.managerFeedback && (
                      <div>
                        <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Manager Feedback</div>
                        <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">{review.managerFeedback}</p>
                      </div>
                    )}

                    {/* Self Assessment Form */}
                    {canSelf && (
                      <div className="space-y-4 rounded-xl bg-amber-50 dark:bg-amber-950/20 p-4 border border-amber-200/60">
                        <h4 className="text-sm font-bold text-amber-800 dark:text-amber-300">Submit Your Self-Assessment</h4>
                        <label className="grid gap-1.5 text-xs font-medium text-slate-700">
                          Self Score (1–10): <strong className="text-[#C9A227]">{selfForm.score}/10</strong>
                          <input
                            type="range" min={1} max={10}
                            value={selfForm.score}
                            onChange={(e) => setSelfForm((f) => ({ ...f, score: Number(e.target.value) }))}
                            className="accent-[#C9A227]"
                          />
                        </label>
                        <label className="grid gap-1.5 text-xs font-medium text-slate-700">
                          Self Assessment *
                          <textarea
                            rows={5}
                            value={selfForm.assessment}
                            onChange={(e) => setSelfForm((f) => ({ ...f, assessment: e.target.value }))}
                            placeholder="Describe your achievements, challenges, and growth areas this period…"
                            className="resize-none rounded-xl border border-amber-200 bg-white px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#C9A227]/40"
                          />
                        </label>
                        <Button
                          onClick={() => {
                            if (selfForm.assessment.trim().length < 10) return toast.error("Minimum 10 characters for assessment");
                            submitSelf.mutate({ id: review.id, body: { selfScore: selfForm.score, selfAssessment: selfForm.assessment } });
                          }}
                          disabled={submitSelf.isPending}
                        >
                          {submitSelf.isPending ? "Submitting…" : "Submit Self-Assessment"}
                        </Button>
                      </div>
                    )}

                    {/* Manager Assessment Form */}
                    {canManager && (
                      <div className="space-y-4 rounded-xl bg-sky-50 dark:bg-sky-950/20 p-4 border border-sky-200/60">
                        <h4 className="text-sm font-bold text-sky-800 dark:text-sky-300">Submit Manager Review</h4>
                        <label className="grid gap-1.5 text-xs font-medium text-slate-700">
                          Manager Score (1–10): <strong className="text-sky-600">{managerForm.score}/10</strong>
                          <input
                            type="range" min={1} max={10}
                            value={managerForm.score}
                            onChange={(e) => setManagerForm((f) => ({ ...f, score: Number(e.target.value) }))}
                            className="accent-sky-500"
                          />
                        </label>
                        <label className="grid gap-1.5 text-xs font-medium text-slate-700">
                          Manager Feedback *
                          <textarea
                            rows={5}
                            value={managerForm.feedback}
                            onChange={(e) => setManagerForm((f) => ({ ...f, feedback: e.target.value }))}
                            placeholder="Provide constructive feedback, recognition of strengths, and development areas…"
                            className="resize-none rounded-xl border border-sky-200 bg-white px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-sky-400/40"
                          />
                        </label>
                        <Button
                          onClick={() => {
                            if (managerForm.feedback.trim().length < 10) return toast.error("Minimum 10 characters required");
                            submitManager.mutate({ id: review.id, body: { managerScore: managerForm.score, managerFeedback: managerForm.feedback } });
                          }}
                          disabled={submitManager.isPending}
                        >
                          {submitManager.isPending ? "Submitting…" : "Complete Review"}
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
