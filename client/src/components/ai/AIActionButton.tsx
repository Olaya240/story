import React from "react";
import { Sparkles, Loader2 } from "lucide-react";
import { useAIPermissions } from "@/hooks/useAIPermissions";
import type { AIFeatureKey } from "@/types/ai";

interface AIActionButtonProps {
  label: string;
  feature: AIFeatureKey;
  onClick: () => void;
  isLoading?: boolean;
  variant?: "primary" | "secondary" | "outline" | "ghost" | "gold";
  size?: "sm" | "md" | "lg";
  className?: string;
  icon?: React.ElementType;
}

export const AIActionButton: React.FC<AIActionButtonProps> = ({
  label,
  feature,
  onClick,
  isLoading = false,
  variant = "gold",
  size = "md",
  className = "",
  icon: Icon = Sparkles,
}) => {
  const { canAccess } = useAIPermissions();

  if (!canAccess(feature)) {
    return null; // Hide action if role doesn't have permission
  }

  const baseStyles = "inline-flex items-center justify-center gap-2 rounded-full font-bold transition-all shadow-xs shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed";

  const sizeStyles = {
    sm: "px-3.5 py-1.5 text-xs",
    md: "px-5 py-2.5 text-xs",
    lg: "px-6 py-3 text-sm",
  };

  const variantStyles = {
    gold: "bg-[#C9A227] hover:bg-[#B8921F] text-white shadow-md",
    primary: "bg-[#6B5B1E] hover:bg-[#5A4B17] text-white",
    secondary: "bg-[#FAF5E6] text-[#8B7319] border border-[#F0E4C3] hover:bg-[#F5ECCF]",
    outline: "border border-[#C9A227] text-[#C9A227] hover:bg-[#FAF5E6]",
    ghost: "text-[#8B7319] hover:bg-[#FAF5E6]",
  };

  return (
    <button
      onClick={onClick}
      disabled={isLoading}
      className={`${baseStyles} ${sizeStyles[size]} ${variantStyles[variant]} ${className}`}
    >
      {isLoading ? (
        <Loader2 className="w-4 h-4 animate-spin" />
      ) : (
        <Icon className="w-4 h-4" />
      )}
      <span>{label}</span>
    </button>
  );
};
