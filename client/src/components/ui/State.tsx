import type { ReactNode } from "react";
import { Inbox } from "lucide-react";
import { cn } from "@/utils/cn";

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-2xl bg-slate-200/90 dark:bg-white/[0.09]", className)} />;
}

export function EmptyState({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return (
    <div className="rounded-[24px] border border-dashed border-black/[0.10] bg-[#f8fafc] p-8 text-center dark:border-white/[0.12] dark:bg-white/[0.04]">
      <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-white text-gold shadow-sm dark:bg-white/[0.08]">
        <Inbox className="size-5" />
      </div>
      <h3 className="mt-4 text-base font-semibold text-ink dark:text-white">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600 dark:text-slate-400">{description}</p>
      {action ? <div className="mt-5 flex justify-center">{action}</div> : null}
    </div>
  );
}

export function PageLoadingState() {
  return (
    <div className="mx-auto max-w-[1440px] space-y-6">
      <div className="rounded-[28px] border border-black/[0.06] bg-white p-7 shadow-[0_20px_60px_rgba(15,23,42,.07)] dark:border-white/[0.10] dark:bg-white/[0.06]">
        <Skeleton className="h-4 w-36" />
        <Skeleton className="mt-4 h-10 w-80 max-w-full" />
        <Skeleton className="mt-4 h-5 w-[34rem] max-w-full" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="h-36" />)}
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        <Skeleton className="h-80" />
        <Skeleton className="h-80" />
      </div>
    </div>
  );
}
