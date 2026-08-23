import type { ReactNode } from "react";
import { X } from "lucide-react";

type ModalProps = {
  title: string;
  children: ReactNode;
  onClose: () => void;
  footer?: ReactNode;
};

/** Shared accessible visual treatment for focused platform tasks. */
export function Modal({ title, children, onClose, footer }: ModalProps) {
  return (
    <div className="fixed inset-0 z-[90] grid place-items-center bg-black/45 p-4 backdrop-blur-sm" role="presentation" onMouseDown={onClose}>
      <section role="dialog" aria-modal="true" aria-label={title} onMouseDown={(event) => event.stopPropagation()} className="w-full max-w-lg overflow-hidden rounded-[24px] border border-black/[0.08] bg-white shadow-[0_28px_90px_rgba(0,0,0,.28)] dark:border-white/[0.10] dark:bg-[#24231f]">
        <header className="flex items-center justify-between border-b border-black/[0.07] px-6 py-5 dark:border-white/[0.10]">
          <h2 className="text-lg font-medium tracking-[-0.03em] text-slate-900 dark:text-white">{title}</h2>
          <button type="button" onClick={onClose} className="grid size-9 place-items-center rounded-full text-slate-500 transition-colors hover:bg-black/[0.05] hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[0.08] dark:hover:text-white" aria-label="Close dialog">
            <X className="size-4" />
          </button>
        </header>
        <div className="p-6">{children}</div>
        {footer ? <footer className="flex justify-end gap-3 border-t border-black/[0.07] px-6 py-4 dark:border-white/[0.10]">{footer}</footer> : null}
      </section>
    </div>
  );
}
