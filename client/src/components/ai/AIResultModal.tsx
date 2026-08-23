import React from "react";
import { createPortal } from "react-dom";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Bot, X, Copy, Check, Sparkles } from "lucide-react";
import { ConfidenceBadge } from "./ConfidenceBadge";
import { SourceList } from "./SourceList";
import type { AgentResponse } from "@/types/ai";

interface AIResultModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  response: AgentResponse | null;
  isLoading?: boolean;
  onApply?: (resultText: string) => void;
  applyLabel?: string;
}

export const AIResultModal: React.FC<AIResultModalProps> = ({
  isOpen,
  onClose,
  title,
  response,
  isLoading = false,
  onApply,
  applyLabel = "Apply to Form",
}) => {
  const [copied, setCopied] = React.useState(false);

  if (!isOpen) return null;

  const handleCopy = () => {
    if (response?.answer) {
      navigator.clipboard.writeText(response.answer);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-gray-100 overflow-hidden flex flex-col max-h-[85vh]">
        {/* Top Gold Accent Bar */}
        <div className="h-1.5 bg-gradient-to-r from-[#C9A227] via-[#E5BE44] to-[#6B5B1E]" />

        {/* Header */}
        <div className="p-6 bg-[#FAF9F5] border-b border-gray-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#6B5B1E] text-white flex items-center justify-center shadow-sm shrink-0">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-gray-900 leading-tight">{title}</h3>
              {response && (
                <div className="mt-1">
                  <ConfidenceBadge
                    agent={response.agent}
                    intent={response.intent}
                    confidence={response.confidence}
                  />
                </div>
              )}
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-700 rounded-lg hover:bg-gray-200/50 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 p-6 overflow-y-auto space-y-4">
          {isLoading ? (
            <div className="py-12 flex flex-col items-center justify-center space-y-4 text-center">
              <div className="w-12 h-12 rounded-full bg-[#FAF5E6] flex items-center justify-center text-[#C9A227] animate-bounce">
                <Sparkles className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm font-bold text-gray-900">Story AI is generating insights...</p>
                <p className="text-xs text-gray-400 mt-1">Consulting knowledge base & AI agents</p>
              </div>
            </div>
          ) : response ? (
            <>
              <div className="text-sm text-gray-800 leading-relaxed prose prose-sm max-w-none prose-p:my-2 prose-ul:my-2 prose-li:my-0.5 prose-strong:text-gray-900">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{response.answer}</ReactMarkdown>
              </div>
              <SourceList sources={response.sources} />
            </>
          ) : (
            <p className="text-sm text-gray-500 text-center py-6">No data returned.</p>
          )}
        </div>

        {/* Footer */}
        {response && !isLoading && (
          <div className="p-4 bg-gray-50 border-t border-gray-100 flex items-center justify-between gap-3">
            <button
              onClick={handleCopy}
              className="px-4 py-2 rounded-xl border border-gray-200 text-gray-700 hover:bg-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? "Copied" : "Copy to Clipboard"}</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-100 text-xs font-semibold transition-colors"
              >
                Close
              </button>
              {onApply && (
                <button
                  onClick={() => {
                    onApply(response.answer);
                    onClose();
                  }}
                  className="px-5 py-2 rounded-xl bg-[#6B5B1E] hover:bg-[#5A4B17] text-white text-xs font-bold transition-all shadow-sm"
                >
                  {applyLabel}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
};
