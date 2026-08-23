import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/utils/cn";

export function Card({ className, children, ...props }: HTMLAttributes<HTMLDivElement> & { children: ReactNode }) {
  return (
    <div
      className={cn(
        "rounded-[20px] border border-black/[0.07] bg-white/88 p-5 shadow-[0_18px_45px_rgba(33,30,24,.06)] backdrop-blur-sm transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_24px_65px_rgba(33,30,24,.10)] dark:border-white/[0.10] dark:bg-white/[0.06]",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function SectionHeader({ title, eyebrow, action }: { title: string; eyebrow?: string; action?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        {eyebrow ? <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-gold">{eyebrow}</p> : null}
        <h2 className="text-xl font-medium tracking-[-0.03em] leading-tight text-ink">{title}</h2>
      </div>
      {action}
    </div>
  );
}
