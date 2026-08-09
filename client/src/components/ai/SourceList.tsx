import React, { useState } from "react";
import { BookOpen, ChevronDown, ChevronUp, Database, FileText } from "lucide-react";
import type { SourceCitation } from "@/types/ai";

interface SourceListProps {
  sources: SourceCitation[];
}

export const SourceList: React.FC<SourceListProps> = ({ sources }) => {
  const [isOpen, setIsOpen] = useState(false);

  if (!sources || sources.length === 0) return null;

  return (
    <div className="mt-3 border-t border-gray-100 pt-3">
      <button
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex items-center justify-between w-full text-xs font-semibold text-gray-500 hover:text-gray-800 transition-colors"
      >
        <span className="flex items-center gap-1.5">
          <BookOpen className="w-3.5 h-3.5 text-[#C9A227]" />
          Knowledge Sources ({sources.length})
        </span>
        {isOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
      </button>

      {isOpen && (
        <div className="mt-2 space-y-2">
          {sources.map((src, index) => (
            <div
              key={index}
              className="flex items-start gap-2.5 p-2.5 rounded-xl bg-gray-50 border border-gray-100 text-xs"
            >
              {src.source_type === "database" ? (
                <Database className="w-4 h-4 text-[#C9A227] shrink-0 mt-0.5" />
              ) : (
                <FileText className="w-4 h-4 text-[#6B5B1E] shrink-0 mt-0.5" />
              )}
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-gray-800 truncate">{src.title}</p>
                <div className="flex items-center gap-2 text-[10px] text-gray-400 mt-0.5">
                  <span className="capitalize">{src.source_type}</span>
                  {src.collection && <span>• {src.collection}</span>}
                  {(src.score ?? 0) > 0 && <span>• Relevance: {Math.round((src.score ?? 0) * 100)}%</span>}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
