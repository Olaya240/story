import type { ReactNode } from "react";
import { cn } from "@/utils/cn";

const tones = {
  gold: "bg-gold/14 text-gold ring-gold/20",
  navy: "bg-[#eef2f7] text-slate-700 ring-[#d8dee8]",
  green: "bg-emerald-500/12 text-emerald-700 ring-emerald-500/20",
  amber: "bg-amber-500/12 text-amber-700 ring-amber-500/20",
  red: "bg-red-500/12 text-red-700 ring-red-500/20",
  slate: "bg-slate-500/10 text-slate-600 ring-slate-500/15"
};

export function Badge({ children, tone = "slate", className }: { children: ReactNode; tone?: keyof typeof tones; className?: string }) {
  return <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ring-1", tones[tone], className)}>{children}</span>;
}

