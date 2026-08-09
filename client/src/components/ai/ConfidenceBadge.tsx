import React from "react";
import { Sparkles, ShieldCheck } from "lucide-react";

interface ConfidenceBadgeProps {
  agent: string;
  intent: string;
  confidence: number;
}

export const ConfidenceBadge: React.FC<ConfidenceBadgeProps> = ({ agent, intent, confidence }) => {
  const percentage = Math.round(confidence * 100);

  return (
    <div className="flex flex-wrap items-center gap-2 text-xs">
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FAF5E6] text-[#8B7319] font-bold border border-[#F0E4C3]">
        <Sparkles className="w-3.5 h-3.5 text-[#C9A227]" />
        {agent}
      </span>

      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-gray-100 text-gray-700 font-mono text-[10px] font-semibold">
        {intent}
      </span>

      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-medium text-[11px]">
        <ShieldCheck className="w-3 h-3 text-emerald-600" />
        {percentage}% confidence
      </span>
    </div>
  );
};
