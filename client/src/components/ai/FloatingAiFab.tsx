import React from "react";
import { Sparkles } from "lucide-react";
import { useAiModal } from "@/contexts/AiModalContext";

interface FloatingAiFabProps {
  prompt?: string;
  label?: string;
}

export const FloatingAiFab: React.FC<FloatingAiFabProps> = ({
  prompt = "How can Story AI assist me on this page?",
  label = "Ask AI Assistant",
}) => {
  const { openAi } = useAiModal();

  return (
    <button
      onClick={() => openAi(prompt)}
      className="fixed bottom-6 right-6 z-40 flex items-center gap-2.5 px-4 py-3 rounded-full bg-[#1A1D20] hover:bg-[#2A2E33] text-[#C9A227] border border-[#C9A227]/40 shadow-xl transition-all hover:scale-105 group cursor-pointer"
      title={label}
    >
      <div className="w-6 h-6 rounded-full bg-[#C9A227]/20 flex items-center justify-center text-[#C9A227]">
        <Sparkles className="w-3.5 h-3.5 fill-current" />
      </div>
      <span className="text-xs font-bold text-white group-hover:text-[#F3EFE4] transition-colors pr-1">
        {label}
      </span>
    </button>
  );
};
