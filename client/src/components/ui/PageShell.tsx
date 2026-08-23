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
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }} className={cn("mx-auto max-w-[1440px] space-y-6", className)}>
      <header className="relative overflow-hidden rounded-[24px] border border-black/[0.07] bg-white/85 p-7 shadow-[0_18px_55px_rgba(33,30,24,.07)] backdrop-blur-sm dark:border-white/[0.10] dark:bg-white/[0.06]">
        <div className="absolute right-0 top-0 h-32 w-80 bg-[radial-gradient(circle,rgba(201,168,76,.14),transparent_66%)]" />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-gold">{eyebrow}</p>
            <h1 className="mt-2 text-3xl font-medium tracking-[-0.045em] leading-tight text-ink sm:text-4xl">{title}</h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600 sm:text-base">{description}</p>
          </div>
          {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
        </div>
      </header>
      {children}
    </motion.div>
  );
}
