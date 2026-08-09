import React from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Bot, Copy, Check } from "lucide-react";
import { ConfidenceBadge } from "./ConfidenceBadge";
import { SourceList } from "./SourceList";
import type { AgentResponse } from "@/types/ai";

interface AIResponseCardProps {
  response: AgentResponse;
  title?: string;
  onApply?: () => void;
  applyLabel?: string;
}

export const AIResponseCard: React.FC<AIResponseCardProps> = ({
  response,
  title = "Story AI Insight",
  onApply,
  applyLabel = "Apply Result",
}) => {
  const [copied, setCopied] = React.useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(response.answer);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-white rounded-3xl border border-gray-100 shadow-md p-6 space-y-4 relative overflow-hidden">
      {/* Top accent bar */}
      <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#C9A227] via-[#E5BE44] to-[#6B5B1E]" />

      {/* Header */}
      <div className="flex items-center justify-between gap-4 pt-1">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#6B5B1E] flex items-center justify-center text-white shrink-0 shadow-sm">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-gray-900">{title}</h3>
            <ConfidenceBadge
              agent={response.agent}
              intent={response.intent}
              confidence={response.confidence}
            />
          </div>
        </div>

        <button
          onClick={handleCopy}
          className="p-2 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 hover:text-gray-900 transition-colors text-xs font-semibold flex items-center gap-1.5"
          title="Copy response"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-600" />
              <span className="text-emerald-600">Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>

      {/* Markdown Content */}
      <div className="text-xs sm:text-sm text-gray-700 leading-relaxed prose prose-sm max-w-none prose-p:my-2 prose-ul:my-2 prose-li:my-0.5 prose-strong:text-gray-900">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{response.answer}</ReactMarkdown>
      </div>

      {/* Citations & Sources */}
      <SourceList sources={response.sources} />

      {/* Action Footer */}
      {onApply && (
        <div className="pt-2 flex justify-end border-t border-gray-100">
          <button
            onClick={onApply}
            className="px-5 py-2.5 rounded-full bg-[#6B5B1E] hover:bg-[#5A4B17] text-white text-xs font-bold transition-all shadow-sm"
          >
            {applyLabel}
          </button>
        </div>
      )}
    </div>
  );
};
