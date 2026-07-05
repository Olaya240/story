import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { cn } from "@/utils/cn";

type PageShellProps = {
  eyebrow: string;
  title: string;
  description: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
};

export function PageShell({ eyebrow, title, description, actions, children, className }: PageShellProps) {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.24 }} className={cn("mx-auto max-w-[1440px] space-y-6", className)}>
      <header className="relative overflow-hidden rounded-[28px] border border-black/[0.06] bg-white p-7 shadow-[0_20px_60px_rgba(15,23,42,.09)]">
        <div className="absolute right-0 top-0 h-32 w-80 bg-[radial-gradient(circle,rgba(201,168,76,.16),transparent_66%)]" />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold">{eyebrow}</p>
            <h1 className="mt-2 text-3xl font-semibold leading-tight text-ink sm:text-4xl">{title}</h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600 sm:text-base">{description}</p>
          </div>
          {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
        </div>
      </header>
      {children}
    </motion.div>
  );
}
