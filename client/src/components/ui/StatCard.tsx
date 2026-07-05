import { ArrowUpRight } from "lucide-react";
import type { DashboardMetric } from "@story/shared";
import { Card } from "./Card";
import { cn } from "@/utils/cn";

const toneClass: Record<DashboardMetric["tone"], string> = {
  gold: "bg-gold/14 text-gold",
  green: "bg-emerald-500/12 text-emerald-700",
  blue: "bg-sky-500/12 text-sky-700",
  rose: "bg-rose-500/12 text-rose-700"
};

export function StatCard({ metric }: { metric: DashboardMetric }) {
  return (
    <Card className="min-h-32 p-5">
      <div className="flex items-start justify-between gap-4">
        <p className="max-w-[9rem] text-sm leading-6 text-slate-600">{metric.label}</p>
        <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold", toneClass[metric.tone])}>
          <ArrowUpRight className="size-3" />
          {metric.delta}
        </span>
      </div>
      <p className="mt-5 text-3xl font-semibold tracking-tight text-ink">{metric.value}</p>
    </Card>
  );
}
