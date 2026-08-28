import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { GripVertical, Plus, Star, Trash2, Type, ToggleLeft, ListChecks } from "lucide-react";
import { toast } from "sonner";
import { api, fetcher } from "@/services/api";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";

/* ─── Types ──────────────────────────────────────────────────── */
type QuestionType = "RATING_5" | "RATING_10" | "TEXT" | "YES_NO" | "MULTIPLE_CHOICE";

interface Question {
  id?: string;   // existing questions have an id; new ones don't
  _key: string;  // local-only stable key for React
  prompt: string;
  type: QuestionType;
  options: string[];
}

interface Survey {
  id: string;
  title: string;
  description?: string;
  closesAt: string;
  anonymous: boolean;
  targetDepartment?: string | null;
  questions: { id: string; prompt: string; type: string; options: string[] }[];
}

interface Props {
  survey: Survey;
  onClose: () => void;
}

/* ─── Helpers ────────────────────────────────────────────────── */

const TYPE_META: Record<QuestionType, { label: string; color: string }> = {
  RATING_5:        { label: "Rating 1–5",  color: "bg-amber-50 text-amber-700 ring-amber-200" },
  RATING_10:       { label: "Rating 1–10", color: "bg-amber-50 text-amber-700 ring-amber-200" },
  TEXT:            { label: "Text",         color: "bg-sky-50 text-sky-700 ring-sky-200" },
  YES_NO:          { label: "Yes / No",     color: "bg-emerald-50 text-emerald-700 ring-emerald-200" },
  MULTIPLE_CHOICE: { label: "Multi-choice", color: "bg-violet-50 text-violet-700 ring-violet-200" },
};

function makeKey() {
  return Math.random().toString(36).slice(2);
}

function toLocalQuestion(q: { id?: string; prompt: string; type: string; options: string[] }): Question {
  return {
    id: q.id,
    _key: makeKey(),
    prompt: q.prompt,
    type: q.type as QuestionType,
    options: q.options ?? [],
  };
}

/* ─── Question Builder Item ──────────────────────────────────── */
function QuestionItem({
  q,
  index,
  total,
  onChange,
  onDelete,
}: {
  q: Question;
  index: number;
  total: number;
  onChange: (updated: Question) => void;
  onDelete: () => void;
}) {
  const meta = TYPE_META[q.type];

  const handleOptionChange = (i: number, val: string) => {
    const opts = [...q.options];
    opts[i] = val;
    onChange({ ...q, options: opts });
  };

  const addOption = () => onChange({ ...q, options: [...q.options, ""] });
  const removeOption = (i: number) => {
    onChange({ ...q, options: q.options.filter((_, idx) => idx !== i) });
  };

  return (
    <div className="rounded-2xl border border-black/[0.07] bg-white dark:border-white/[0.09] dark:bg-white/[0.04] overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-3 bg-[#F8F8F6] dark:bg-white/[0.04] border-b border-black/[0.06] dark:border-white/[0.07] px-4 py-3">
        <GripVertical className="size-4 text-slate-300 dark:text-white/20 cursor-grab flex-shrink-0" />
        <span className="text-[11px] font-bold text-slate-400 dark:text-white/40 min-w-[28px]">
          Q{index + 1}
        </span>
        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ring-1 ${meta.color}`}>
          {meta.label}
        </span>
        <div className="ml-auto flex gap-1">
          <button
            type="button"
            onClick={onDelete}
            disabled={total <= 1}
            className="grid size-7 place-items-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-500 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            aria-label="Delete question"
          >
            <Trash2 className="size-3.5" />
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="p-4 space-y-3">
        {/* Prompt */}
        <input
          type="text"
          value={q.prompt}
          onChange={(e) => onChange({ ...q, prompt: e.target.value })}
          placeholder="Enter your question…"
          className="w-full rounded-xl border border-black/[0.08] dark:border-white/[0.10] bg-white dark:bg-white/[0.05] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#C9A227]/40 focus:border-[#C9A227]/60 transition"
        />

        {/* Type picker */}
        <div className="flex flex-wrap gap-2">
          {(Object.keys(TYPE_META) as QuestionType[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => onChange({ ...q, type: t, options: t === "MULTIPLE_CHOICE" ? ["", ""] : [] })}
              className={`rounded-full px-3 py-1 text-xs font-semibold ring-1 transition-all ${
                q.type === t
                  ? TYPE_META[t].color
                  : "bg-white dark:bg-white/[0.05] text-slate-500 ring-black/[0.08] dark:ring-white/[0.10] hover:ring-[#C9A227]/40"
              }`}
            >
              {TYPE_META[t].label}
            </button>
          ))}
        </div>

        {/* Rating preview */}
        {(q.type === "RATING_5" || q.type === "RATING_10") && (
          <div className="flex gap-1.5 pt-1">
            {Array.from({ length: q.type === "RATING_5" ? 5 : 10 }, (_, i) => (
              <Star
                key={i}
                className={`size-5 ${i < 4 ? "fill-[#C9A227] text-[#C9A227]" : "text-slate-200 dark:text-white/20"}`}
              />
            ))}
          </div>
        )}

        {/* Yes/No preview */}
        {q.type === "YES_NO" && (
          <div className="flex gap-2 pt-1">
            <span className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-1.5 text-sm font-semibold text-emerald-700">✓ Yes</span>
            <span className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-1.5 text-sm font-semibold text-rose-600">✗ No</span>
          </div>
        )}

        {/* Text preview */}
        {q.type === "TEXT" && (
          <div className="rounded-xl border border-black/[0.07] dark:border-white/[0.08] bg-[#F8F8F6] dark:bg-white/[0.03] px-3.5 py-2.5 text-sm text-slate-400 cursor-not-allowed">
            Respondent's open answer…
          </div>
        )}

        {/* MCQ options */}
        {q.type === "MULTIPLE_CHOICE" && (
          <div className="space-y-2 pt-1">
            {q.options.map((opt, i) => (
              <div key={i} className="flex items-center gap-2">
                <div className="size-4 rounded-full border-2 border-slate-300 dark:border-white/20 flex-shrink-0" />
                <input
                  type="text"
                  value={opt}
                  onChange={(e) => handleOptionChange(i, e.target.value)}
                  placeholder={`Option ${i + 1}`}
                  className="flex-1 rounded-xl border border-black/[0.08] dark:border-white/[0.10] bg-white dark:bg-white/[0.05] px-3 py-2 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#C9A227]/40 focus:border-[#C9A227]/60 transition"
                />
                {q.options.length > 2 && (
                  <button
                    type="button"
                    onClick={() => removeOption(i)}
                    className="grid size-7 place-items-center rounded-lg text-slate-300 hover:text-rose-500 transition-colors"
                  >
                    <Trash2 className="size-3" />
                  </button>
                )}
              </div>
            ))}
            <button
              type="button"
              onClick={addOption}
              className="flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-[#C9A227] transition-colors py-1"
            >
              <Plus className="size-3" /> Add option
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/* ─── Toggle Switch ──────────────────────────────────────────── */
function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-[#C9A227]/50 ${
        checked ? "bg-[#C9A227]" : "bg-slate-200 dark:bg-white/20"
      }`}
    >
      <span
        className={`pointer-events-none inline-block size-5 transform rounded-full bg-white shadow-lg transition duration-200 ${
          checked ? "translate-x-5" : "translate-x-0"
        }`}
      />
    </button>
  );
}

/* ─── Add Question Bar ───────────────────────────────────────── */
function AddQuestionBar({ onAdd }: { onAdd: (type: QuestionType) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-2 pt-1">
      <span className="text-xs font-medium text-slate-400 dark:text-white/40">Add:</span>
      {[
        { type: "RATING_5" as const,        icon: Star,        label: "Rating" },
        { type: "TEXT" as const,            icon: Type,        label: "Text" },
        { type: "YES_NO" as const,          icon: ToggleLeft,  label: "Yes / No" },
        { type: "MULTIPLE_CHOICE" as const, icon: ListChecks,  label: "MCQ" },
      ].map(({ type, icon: Icon, label }) => (
        <button
          key={type}
          type="button"
          onClick={() => onAdd(type)}
          className="inline-flex items-center gap-1.5 rounded-full border border-black/[0.08] dark:border-white/[0.10] bg-white dark:bg-white/[0.05] px-3 py-1.5 text-xs font-semibold text-slate-600 dark:text-white/70 hover:border-[#C9A227]/50 hover:text-[#C9A227] transition-all"
        >
          <Icon className="size-3" />
          {label}
        </button>
      ))}
    </div>
  );
}

export function EditSurveyModal({ survey, onClose }: Props) {
  const qc = useQueryClient();

  const { data: deptData } = useQuery<{ data: { id: string; name: string }[] }>({
    queryKey: ["departments"],
    queryFn: () => fetcher<{ data: { id: string; name: string }[] }>("/departments"),
  });
  const departments = deptData?.data ?? [];

  const [title, setTitle]             = useState(survey.title);
  const [description, setDescription] = useState(survey.description ?? "");
  const [closesAt, setClosesAt]       = useState(survey.closesAt.slice(0, 10));
  const [anonymous, setAnonymous]     = useState(survey.anonymous);
  const [dept, setDept]               = useState(survey.targetDepartment ?? "");
  const [questions, setQuestions]     = useState<Question[]>(
    survey.questions.map(toLocalQuestion)
  );

  // Keep questions in sync if survey prop changes (e.g. refetch)
  useEffect(() => {
    setQuestions(survey.questions.map(toLocalQuestion));
  }, [survey.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const update = useMutation({
    mutationFn: () =>
      api.patch(`/surveys/${survey.id}`, {
        title: title.trim(),
        description: description.trim() || undefined,
        closesAt,
        anonymous,
        targetDepartment: dept || null,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["survey", survey.id] });
      qc.invalidateQueries({ queryKey: ["surveys"] });
      toast.success("Survey updated");
      onClose();
    },
    onError: () => toast.error("Could not update survey"),
  });

  const setQuestion = (key: string, updated: Question) =>
    setQuestions((qs) => qs.map((q) => (q._key === key ? updated : q)));

  const deleteQuestion = (key: string) =>
    setQuestions((qs) => qs.filter((q) => q._key !== key));

  const addQuestion = (type: QuestionType) =>
    setQuestions((qs) => [
      ...qs,
      {
        _key: makeKey(),
        prompt: "",
        type,
        options: type === "MULTIPLE_CHOICE" ? ["", ""] : [],
      },
    ]);

  const isValid = title.trim().length >= 2 && closesAt;

  return (
    <div
      className="fixed inset-0 z-[90] flex items-start justify-center bg-black/50 backdrop-blur-sm p-4 overflow-y-auto"
      role="presentation"
      onMouseDown={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Edit Survey"
        onMouseDown={(e) => e.stopPropagation()}
        className="relative mt-8 mb-8 w-full max-w-2xl rounded-[24px] border border-black/[0.08] dark:border-white/[0.10] bg-white dark:bg-[#1e1d1a] shadow-[0_32px_96px_rgba(0,0,0,.28)]"
      >
        {/* Gold gradient accent */}
        <div className="absolute right-0 top-0 h-28 w-64 rounded-tr-[24px] bg-[radial-gradient(circle,rgba(201,168,76,.15),transparent_70%)] pointer-events-none" />

        {/* Header */}
        <header className="flex items-center justify-between border-b border-black/[0.07] dark:border-white/[0.10] px-7 py-5">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#C9A227]">
              Survey Management
            </p>
            <h2 className="mt-0.5 text-lg font-semibold tracking-[-0.03em] text-slate-900 dark:text-white">
              Edit Survey
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid size-9 place-items-center rounded-full text-slate-400 hover:bg-black/[0.05] dark:hover:bg-white/[0.08] hover:text-slate-900 dark:hover:text-white transition-colors"
            aria-label="Close"
          >
            <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </header>

        {/* Body */}
        <div className="relative px-7 py-6 space-y-6">

          {/* ── Survey Information ── */}
          <section>
            <h3 className="mb-4 text-[13px] font-semibold text-slate-400 dark:text-white/40 uppercase tracking-[0.08em]">
              Survey Information
            </h3>
            <div className="grid grid-cols-2 gap-4">
              {/* Title */}
              <div className="col-span-2 space-y-1.5">
                <label className="block text-xs font-semibold text-slate-600 dark:text-white/60">
                  Title <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Survey title…"
                  className="w-full rounded-xl border border-black/[0.08] dark:border-white/[0.10] bg-white dark:bg-white/[0.05] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#C9A227]/40 focus:border-[#C9A227]/60 transition"
                />
              </div>

              {/* Description */}
              <div className="col-span-2 space-y-1.5">
                <label className="block text-xs font-semibold text-slate-600 dark:text-white/60">Description</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  placeholder="Provide context for participants…"
                  className="w-full resize-none rounded-xl border border-black/[0.08] dark:border-white/[0.10] bg-white dark:bg-white/[0.05] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#C9A227]/40 focus:border-[#C9A227]/60 transition"
                />
              </div>

              {/* Close Date */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-600 dark:text-white/60">
                  Close Date <span className="text-rose-500">*</span>
                </label>
                <input
                  type="date"
                  value={closesAt}
                  onChange={(e) => setClosesAt(e.target.value)}
                  className="w-full rounded-xl border border-black/[0.08] dark:border-white/[0.10] bg-white dark:bg-white/[0.05] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#C9A227]/40 focus:border-[#C9A227]/60 transition"
                />
              </div>

              {/* Department */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-600 dark:text-white/60">Target Department</label>
                <select
                  value={dept}
                  onChange={(e) => setDept(e.target.value)}
                  className="w-full rounded-xl border border-black/[0.08] dark:border-white/[0.10] bg-white dark:bg-white/[0.05] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#C9A227]/40 focus:border-[#C9A227]/60 transition"
                >
                  <option value="">All Staff</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.name}>{d.name}</option>
                  ))}
                </select>
              </div>

              {/* Anonymous toggle */}
              <div className="col-span-2 flex items-center justify-between rounded-2xl border border-black/[0.07] dark:border-white/[0.09] bg-[#F8F8F6] dark:bg-white/[0.03] px-4 py-3.5">
                <div>
                  <p className="text-sm font-semibold text-slate-800 dark:text-white">Anonymous Mode</p>
                  <p className="text-xs text-slate-500 dark:text-white/40 mt-0.5">
                    Responses will be anonymised — individual identities cannot be traced.
                  </p>
                </div>
                <Toggle checked={anonymous} onChange={setAnonymous} />
              </div>
            </div>
          </section>

          {/* ── Questions ── */}
          <section>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-[13px] font-semibold text-slate-400 dark:text-white/40 uppercase tracking-[0.08em]">
                Questions
                <span className="ml-2 inline-flex items-center justify-center min-w-[20px] h-5 rounded-full bg-[#C9A227]/15 px-1.5 text-[11px] font-bold text-[#C9A227]">
                  {questions.length}
                </span>
              </h3>
            </div>

            <div className="space-y-3">
              {questions.map((q, i) => (
                <QuestionItem
                  key={q._key}
                  q={q}
                  index={i}
                  total={questions.length}
                  onChange={(updated) => setQuestion(q._key, updated)}
                  onDelete={() => deleteQuestion(q._key)}
                />
              ))}
            </div>

            <div className="mt-4">
              <AddQuestionBar onAdd={addQuestion} />
            </div>
          </section>
        </div>

        {/* Footer */}
        <footer className="flex items-center justify-end gap-3 border-t border-black/[0.07] dark:border-white/[0.10] px-7 py-4">
          <Button variant="secondary" onClick={onClose} disabled={update.isPending}>
            Cancel
          </Button>
          <Button
            onClick={() => update.mutate()}
            disabled={!isValid || update.isPending}
          >
            {update.isPending ? "Saving…" : "Save Changes"}
          </Button>
        </footer>
      </section>
    </div>
  );
}
