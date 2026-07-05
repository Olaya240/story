import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/utils/cn";

export function Card({ className, children, ...props }: HTMLAttributes<HTMLDivElement> & { children: ReactNode }) {
  return (
    <div
      className={cn(
        "rounded-[22px] border border-black/[0.06] bg-white p-5 shadow-[0_18px_45px_rgba(15,23,42,.06)] transition duration-300 hover:shadow-[0_22px_65px_rgba(15,23,42,.09)]",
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
        {eyebrow ? <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold">{eyebrow}</p> : null}
        <h2 className="text-xl font-semibold leading-tight text-ink">{title}</h2>
      </div>
      {action}
    </div>
  );
}
