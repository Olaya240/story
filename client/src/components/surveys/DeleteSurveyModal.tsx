import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/services/api";
import { Button } from "@/components/ui/Button";

interface Props {
  survey: { id: string; title: string };
  onClose: () => void;
  onSuccess?: () => void;
}

export function DeleteSurveyModal({ survey, onClose, onSuccess }: Props) {
  const qc = useQueryClient();
  const [confirmText, setConfirmText] = useState("");

  const remove = useMutation({
    mutationFn: () => api.delete(`/surveys/${survey.id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["surveys"] });
      toast.success("Survey deleted successfully");
      onClose();
      if (onSuccess) onSuccess();
    },
    onError: () => {
      toast.error("Could not delete survey");
    },
  });

  const isConfirmed = confirmText.trim().toLowerCase() === survey.title.trim().toLowerCase();

  return (
    <div
      className="fixed inset-0 z-[95] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
      role="presentation"
      onMouseDown={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Delete Survey"
        onMouseDown={(e) => e.stopPropagation()}
        className="relative w-full max-w-md rounded-[24px] border border-black/[0.08] dark:border-white/[0.10] bg-white dark:bg-[#1e1d1a] shadow-[0_32px_96px_rgba(0,0,0,.28)] overflow-hidden"
      >
        <div className="p-6">
          <div className="flex items-center gap-3 text-rose-600 mb-3">
            <div className="flex size-10 items-center justify-center rounded-full bg-rose-50 dark:bg-rose-950/40">
              <AlertTriangle className="size-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Delete Survey
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                This action is permanent and cannot be undone.
              </p>
            </div>
          </div>

          <p className="mt-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            All submitted employee responses, analytics records, and audit history associated with{" "}
            <strong className="text-slate-900 dark:text-white">"{survey.title}"</strong> will be permanently removed.
          </p>

          <div className="mt-4 space-y-1.5">
            <label className="block text-xs font-medium text-slate-500 dark:text-slate-400">
              Please type <span className="font-semibold text-slate-800 dark:text-white">"{survey.title}"</span> to confirm:
            </label>
            <input
              type="text"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder="Type survey name to confirm"
              className="w-full rounded-xl border border-black/[0.08] dark:border-white/[0.10] bg-white dark:bg-white/[0.05] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-rose-500/40 focus:border-rose-500/60 transition"
              autoFocus
            />
          </div>
        </div>

        <footer className="flex items-center justify-end gap-2 border-t border-black/[0.07] dark:border-white/[0.10] bg-slate-50/50 dark:bg-white/[0.02] px-6 py-4">
          <Button variant="secondary" onClick={onClose} disabled={remove.isPending}>
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={() => remove.mutate()}
            disabled={!isConfirmed || remove.isPending}
          >
            {remove.isPending ? "Deleting…" : "Delete Survey"}
          </Button>
        </footer>
      </section>
    </div>
  );
}
