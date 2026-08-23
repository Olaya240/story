import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Award, Plus, ChevronDown, ChevronUp, CheckCircle2, XCircle, Clock, Eye } from "lucide-react";
import { toast } from "sonner";
import { fetcher, api } from "@/services/api";
import { useAuth } from "@/contexts/AuthContext";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

type Promotion = {
  id: string;
  fromTitle: string;
  toTitle: string;
  status: "NOMINATED" | "UNDER_REVIEW" | "APPROVED" | "REJECTED";
  notes: string | null;
  employee: { id: string; name: string; title: string; avatar: string | null; department: string };
  nominator: { id: string; name: string; title: string; department: string };
  createdAt: string;
  updatedAt: string;
};

const STATUS_CONFIG: Record<Promotion["status"], { label: string; color: string; icon: React.ReactNode }> = {
  NOMINATED: {
    label: "Nominated",
    color: "bg-amber-50 text-amber-700 border border-amber-200",
    icon: <Award className="size-3.5 text-amber-500" />,
  },
  UNDER_REVIEW: {
    label: "Under Review",
    color: "bg-sky-50 text-sky-700 border border-sky-200",
    icon: <Clock className="size-3.5 text-sky-500" />,
  },
  APPROVED: {
    label: "Approved",
    color: "bg-emerald-50 text-emerald-700 border border-emerald-200",
    icon: <CheckCircle2 className="size-3.5 text-emerald-500" />,
  },
  REJECTED: {
    label: "Not Approved",
    color: "bg-rose-50 text-rose-700 border border-rose-200",
    icon: <XCircle className="size-3.5 text-rose-500" />,
  },
};

export default function PromotionsTab() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const isManager = ["ADMINISTRATOR", "HR_MANAGER", "DEPARTMENT_MANAGER"].includes(user?.role ?? "");
  const isAdmin = ["ADMINISTRATOR", "HR_MANAGER"].includes(user?.role ?? "");

  const [creating, setCreating] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>("ALL");
  const [form, setForm] = useState({ employeeId: "", fromTitle: "", toTitle: "", notes: "" });
  const [reviewForm, setReviewForm] = useState<{ id: string; status: Promotion["status"]; notes: string } | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["promotions", filterStatus],
    queryFn: () => {
      const p = new URLSearchParams();
      if (filterStatus !== "ALL") p.append("status", filterStatus);
      return fetcher<{ data: Promotion[] }>(`/performance/promotions?${p}`);
    },
  });

  const { data: empData } = useQuery({
    queryKey: ["employees-light"],
    queryFn: () => fetcher<{ data: { id: string; name: string; title: string; department: string }[] }>("/employees?limit=200"),
    enabled: isManager,
  });

  const promotions = data?.data ?? [];
  const employees = empData?.data ?? [];
  const refresh = () => qc.invalidateQueries({ queryKey: ["promotions"] });

  const nominate = useMutation({
    mutationFn: (body: typeof form) => api.post("/performance/promotions", body),
    onSuccess: () => { refresh(); setCreating(false); setForm({ employeeId: "", fromTitle: "", toTitle: "", notes: "" }); toast.success("Promotion nomination submitted"); },
    onError: () => toast.error("Could not submit nomination"),
  });

  const reviewPromotion = useMutation({
    mutationFn: ({ id, body }: { id: string; body: { status: Promotion["status"]; notes?: string } }) =>
      api.patch(`/performance/promotions/${id}`, body),
    onSuccess: () => { refresh(); setReviewForm(null); toast.success("Promotion status updated"); },
    onError: () => toast.error("Could not update promotion"),
  });

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          {["ALL", "NOMINATED", "UNDER_REVIEW", "APPROVED", "REJECTED"].map((s) => {
            const cfg = STATUS_CONFIG[s as Promotion["status"]];
            return (
              <button
                key={s}
                type="button"
                onClick={() => setFilterStatus(s)}
                className={`px-3 py-1 rounded-full text-xs font-semibold transition ${
                  filterStatus === s
                    ? "bg-[#201c10] text-white"
                    : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
              >
                {s === "ALL" ? "All" : cfg?.label || s}
              </button>
            );
          })}
        </div>
        {isManager && (
          <Button onClick={() => setCreating(!creating)}>
            <Plus className="size-4" /> Nominate Employee
          </Button>
        )}
      </div>

      {/* Nominate Form */}
      {creating && (
        <Card className="p-6">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4">Nominate for Promotion</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 sm:col-span-2">
              Employee *
              <select
                value={form.employeeId}
                onChange={(e) => {
                  const emp = employees.find((emp) => emp.id === e.target.value);
                  setForm((f) => ({ ...f, employeeId: e.target.value, fromTitle: emp?.title || "" }));
                }}
                className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.04] px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#C9A227]/40"
              >
                <option value="">Select employee…</option>
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>{emp.name} — {emp.title} ({emp.department})</option>
                ))}
              </select>
            </label>
            <label className="grid gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
              Current Title
              <input
                value={form.fromTitle}
                onChange={(e) => setForm((f) => ({ ...f, fromTitle: e.target.value }))}
                placeholder="e.g., Front Desk Agent"
                className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.04] px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#C9A227]/40"
              />
            </label>
            <label className="grid gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
              Proposed Title *
              <input
                value={form.toTitle}
                onChange={(e) => setForm((f) => ({ ...f, toTitle: e.target.value }))}
                placeholder="e.g., Front Desk Supervisor"
                className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.04] px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#C9A227]/40"
              />
            </label>
            <label className="grid gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 sm:col-span-2">
              Justification Notes
              <textarea
                rows={3}
                value={form.notes}
                onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                placeholder="Describe why this employee deserves this promotion…"
                className="resize-none rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.04] px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#C9A227]/40"
              />
            </label>
            <div className="flex gap-2 sm:col-span-2">
              <Button
                onClick={() => {
                  if (!form.employeeId || !form.toTitle.trim()) return toast.error("Employee and proposed title are required");
                  nominate.mutate(form);
                }}
                disabled={nominate.isPending}
              >
                {nominate.isPending ? "Submitting…" : "Submit Nomination"}
              </Button>
              <Button variant="secondary" onClick={() => setCreating(false)}>Cancel</Button>
            </div>
          </div>
        </Card>
      )}

      {/* Review Form (HR only) */}
      {reviewForm && isAdmin && (
        <Card className="p-6 border-sky-200 dark:border-sky-800/40">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4">Update Promotion Decision</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
              Decision
              <select
                value={reviewForm.status}
                onChange={(e) => setReviewForm((f) => f ? { ...f, status: e.target.value as Promotion["status"] } : null)}
                className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.04] px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#C9A227]/40"
              >
                <option value="UNDER_REVIEW">Move to Under Review</option>
                <option value="APPROVED">Approve</option>
                <option value="REJECTED">Reject</option>
              </select>
            </label>
            <label className="grid gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 sm:col-span-2">
              HR Notes
              <textarea
                rows={3}
                value={reviewForm.notes}
                onChange={(e) => setReviewForm((f) => f ? { ...f, notes: e.target.value } : null)}
                placeholder="Decision rationale for the employee record…"
                className="resize-none rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.04] px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#C9A227]/40"
              />
            </label>
            <div className="flex gap-2 sm:col-span-2">
              <Button
                onClick={() => reviewPromotion.mutate({ id: reviewForm.id, body: { status: reviewForm.status, notes: reviewForm.notes } })}
                disabled={reviewPromotion.isPending}
              >
                {reviewPromotion.isPending ? "Updating…" : "Save Decision"}
              </Button>
              <Button variant="secondary" onClick={() => setReviewForm(null)}>Cancel</Button>
            </div>
          </div>
        </Card>
      )}

      {/* Promotion List */}
      {isLoading ? (
        <div className="text-sm text-slate-400 text-center p-8">Loading promotions…</div>
      ) : promotions.length === 0 ? (
        <Card className="p-12 text-center">
          <Award className="size-10 text-slate-300 mx-auto mb-3" />
          <h3 className="font-bold text-slate-800 dark:text-white">No promotion nominations</h3>
          <p className="text-xs text-slate-400 mt-1">
            {isManager ? "Nominate a high-performing employee for a promotion." : "No promotion nominations on file for you."}
          </p>
        </Card>
      ) : (
        <div className="space-y-4">
          {promotions.map((promo) => {
            const cfg = STATUS_CONFIG[promo.status];
            const isOpen = expanded === promo.id;

            return (
              <Card key={promo.id} className="overflow-hidden">
                <div
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-5 cursor-pointer"
                  onClick={() => setExpanded(isOpen ? null : promo.id)}
                >
                  <div className="flex items-center gap-4">
                    <div className="size-10 rounded-full bg-[#FAF5E6] flex items-center justify-center text-sm font-bold text-[#8B7319] shrink-0">
                      {promo.employee.name[0]}
                    </div>
                    <div>
                      <div className="text-sm font-bold text-slate-900 dark:text-white">
                        {promo.employee.name}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-1">
                        <span>{promo.fromTitle}</span>
                        <span className="text-slate-300">→</span>
                        <span className="font-semibold text-slate-700 dark:text-slate-300">{promo.toTitle}</span>
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        {promo.employee.department} · Nominated by {promo.nominator.name}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${cfg.color}`}>
                      {cfg.icon} {cfg.label}
                    </div>
                    {isAdmin && promo.status !== "APPROVED" && promo.status !== "REJECTED" && (
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); setReviewForm({ id: promo.id, status: "UNDER_REVIEW", notes: promo.notes || "" }); }}
                        className="rounded-lg px-3 py-1.5 text-xs font-semibold text-sky-600 bg-sky-50 hover:bg-sky-100 transition border border-sky-200"
                      >
                        <Eye className="size-3.5 inline mr-1" />Review
                      </button>
                    )}
                    {isOpen ? <ChevronUp className="size-4 text-slate-400" /> : <ChevronDown className="size-4 text-slate-400" />}
                  </div>
                </div>

                {isOpen && promo.notes && (
                  <div className="border-t border-slate-100 dark:border-white/[0.06] p-5">
                    <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Notes</div>
                    <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">{promo.notes}</p>
                    <div className="text-[11px] text-slate-400 mt-3">
                      Submitted {new Date(promo.createdAt).toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" })}
                      {promo.updatedAt !== promo.createdAt && ` · Updated ${new Date(promo.updatedAt).toLocaleDateString()}`}
                    </div>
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
