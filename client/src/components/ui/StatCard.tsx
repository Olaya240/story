import { ArrowUpRight } from "lucide-react";
import type { DashboardMetric } from "@story/shared";
import { Card } from "./Card";
import { cn } from "@/utils/cn";

const toneClass: Record<DashboardMetric["tone"], string> = {
  gold: "bg-amber-500/12 text-amber-700 dark:text-amber-400 ring-amber-500/20",
  green: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 ring-emerald-500/20",
  blue: "bg-sky-500/12 text-sky-700 dark:text-sky-400 ring-sky-500/20",
  rose: "bg-rose-500/12 text-rose-700 dark:text-rose-400 ring-rose-500/20"
};

export function StatCard({ metric }: { metric: DashboardMetric }) {
  return (
    <Card className="min-h-32 p-6 flex flex-col justify-between">
      <div className="flex items-start justify-between gap-4">
        <p className="max-w-[10rem] text-[13px] font-medium leading-5 text-slate-500 dark:text-slate-400">{metric.label}</p>
        <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ring-1", toneClass[metric.tone])}>
          {metric.delta.startsWith("from") ? null : <ArrowUpRight className="size-3" />}
          {metric.delta}
        </span>
      </div>
      <p className="mt-4 text-[32px] font-medium tracking-[-0.05em] text-slate-900 dark:text-white">{metric.value}</p>
    </Card>
  );
}
