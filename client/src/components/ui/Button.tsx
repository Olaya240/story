import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/utils/cn";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  children: ReactNode;
};

export function Button({ className, variant = "primary", children, ...props }: ButtonProps) {
  return (
    <button
      className={cn(
        "inline-flex h-11 items-center justify-center gap-2 rounded-2xl px-4 text-sm font-semibold transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-amber-500/45 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer active:scale-95",
        variant === "primary" && "bg-amber-400 hover:bg-amber-500 text-slate-950 font-bold shadow-[0_12px_28px_rgba(201,168,76,.28)] hover:-translate-y-0.5",
        variant === "secondary" && "border border-black/[0.08] dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm hover:-translate-y-0.5 hover:bg-slate-50 dark:hover:bg-slate-700",
        variant === "ghost" && "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white",
        variant === "danger" && "bg-red-600 text-white shadow-[0_12px_28px_rgba(220,38,38,.18)] hover:bg-red-700",
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}
