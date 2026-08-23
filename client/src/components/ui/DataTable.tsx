import type { ReactNode } from "react";
import { cn } from "@/utils/cn";

type DataTableProps = {
  columns: ReactNode[];
  children: ReactNode;
  className?: string;
  caption?: string;
};

/** A consistent, responsive shell for operational tables across Story Connect. */
export function DataTable({ columns, children, className, caption }: DataTableProps) {
  return (
    <div className={cn("overflow-hidden rounded-[20px] border border-black/[0.07] bg-white/88 shadow-[0_18px_45px_rgba(33,30,24,.06)] dark:border-white/[0.10] dark:bg-white/[0.06]", className)}>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-left">
          {caption ? <caption className="sr-only">{caption}</caption> : null}
          <thead className="bg-black/[0.025] text-[11px] font-semibold uppercase tracking-[0.13em] text-slate-500 dark:bg-white/[0.05] dark:text-slate-400">
            <tr>{columns.map((column, index) => <th key={index} className="px-5 py-3.5 font-semibold">{column}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-black/[0.055] text-sm text-slate-700 dark:divide-white/[0.08] dark:text-slate-200">{children}</tbody>
        </table>
      </div>
    </div>
  );
}
