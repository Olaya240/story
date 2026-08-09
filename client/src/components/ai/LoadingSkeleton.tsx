import React from "react";
import { Sparkles } from "lucide-react";

interface LoadingSkeletonProps {
  label?: string;
}

export const LoadingSkeleton: React.FC<LoadingSkeletonProps> = ({
  label = "Story AI is thinking...",
}) => {
  return (
    <div className="p-6 bg-white rounded-2xl border border-gray-100 shadow-sm space-y-4 animate-pulse">
      <div className="flex items-center gap-2 text-xs font-bold text-[#8B7319]">
        <Sparkles className="w-4 h-4 text-[#C9A227] animate-spin" />
        <span>{label}</span>
      </div>

      <div className="space-y-2">
        <div className="h-4 bg-[#FAF5E6] rounded-md w-3/4" />
        <div className="h-4 bg-gray-100 rounded-md w-full" />
        <div className="h-4 bg-gray-100 rounded-md w-5/6" />
        <div className="h-4 bg-gray-100 rounded-md w-2/3" />
      </div>

      <div className="pt-2 flex items-center gap-2">
        <div className="h-6 w-20 bg-[#FAF5E6] rounded-full" />
        <div className="h-6 w-28 bg-gray-100 rounded-full" />
      </div>
    </div>
  );
};
