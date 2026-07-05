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
        "inline-flex h-10 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition duration-200 focus:outline-none focus:ring-2 focus:ring-gold/45 focus:ring-offset-2 focus:ring-offset-transparent disabled:cursor-not-allowed disabled:opacity-60",
        variant === "primary" && "bg-navy text-white shadow-[0_12px_28px_rgba(20,33,61,.18)] hover:-translate-y-0.5 hover:bg-navy/92 dark:bg-gold dark:text-navy",
        variant === "secondary" && "border border-border bg-surface text-ink shadow-[0_8px_22px_rgba(20,33,61,.06)] hover:-translate-y-0.5 hover:bg-muted",
        variant === "ghost" && "text-slate-600 hover:bg-muted hover:text-ink",
        variant === "danger" && "bg-red-600 text-white shadow-[0_12px_28px_rgba(220,38,38,.18)] hover:bg-red-700",
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}
