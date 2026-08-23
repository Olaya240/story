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
        "inline-flex h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-medium tracking-[-0.01em] transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-amber-500/45 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer active:scale-[0.98]",
        variant === "primary" && "bg-[#c9a227] hover:bg-[#b8921f] text-[#201c10] shadow-[0_12px_28px_rgba(201,162,39,.22)] hover:-translate-y-0.5",
        variant === "secondary" && "border border-black/[0.09] dark:border-white/[0.12] bg-white/80 dark:bg-white/[0.07] text-slate-900 dark:text-white shadow-[0_8px_24px_rgba(30,26,19,.06)] hover:-translate-y-0.5 hover:bg-white dark:hover:bg-white/[0.11]",
        variant === "ghost" && "text-slate-600 dark:text-slate-300 hover:bg-black/[0.045] dark:hover:bg-white/[0.08] hover:text-slate-900 dark:hover:text-white",
        variant === "danger" && "bg-red-600 text-white shadow-[0_12px_28px_rgba(220,38,38,.18)] hover:bg-red-700",
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}
