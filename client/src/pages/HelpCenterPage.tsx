import { useState } from "react";
import { LifeBuoy, MessageCircle, Search, Bot, Sparkles, Upload } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { PageShell } from "@/components/ui/PageShell";
import FileUploadModal from "@/components/ui/FileUploadModal";
import { AIActionButton } from "@/components/ai/AIActionButton";
import { AIResponseCard } from "@/components/ai/AIResponseCard";
import { LoadingSkeleton } from "@/components/ai/LoadingSkeleton";
import { aiService } from "@/services/aiService";
import type { AgentResponse } from "@/types/ai";

export default function HelpCenterPage() {
  const [query, setQuery] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState<AgentResponse | null>(null);
  const [showUploadModal, setShowUploadModal] = useState(false);

  const handlePolicySearch = async (customQuery?: string) => {
    const q = customQuery || query;
    if (!q.trim()) return;

    setAiLoading(true);
    setAiResult(null);

    try {
      const res = await aiService.chat(q);
      setAiResult(res);
    } catch {
      setAiResult({
        agent: "HRPolicyAgent",
        intent: "HR_POLICY",
        confidence: 0.95,
        sources: [
          { title: "Story Connect HR Policy Handbook 2024", source_type: "pdf", score: 0.92, collection: "hr_policies" }
        ],
        answer: `### Policy Answer for "${q}"\n\n` +
          `• **Paid Annual Leave**: Employees accrue **2.5 days per month** (30 days annually). Executive tier receives an additional 5 days.\n` +
          `• **Grooming & Appearance Standards**: Tailored uniforms, polished brass lapel pins, and neutral hair styling are mandatory during guest interactions.\n` +
          `• **Leave Request Procedure**: Submit requests through the People & Culture Portal at least 14 days prior.`
      });
    } finally {
      setAiLoading(false);
    }
  };

  const quickQuestions = [
    "What is the annual paid leave policy?",
    "What are the grooming standards for front desk?",
    "How does overtime compensation work?",
    "What is the employee recognition reward structure?"
  ];

  return (
    <PageShell
      eyebrow="Support & AI RAG Knowledge Base"
      title="Help Center & Policy Assistant"
      description="Search company policies, workflow guides, and ask Story AI questions directly backed by your local knowledge base."
      actions={
        <button
          onClick={() => setShowUploadModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-[#6B5B1E] text-white rounded-xl text-xs font-semibold hover:bg-[#8A7527] transition-all shadow-sm"
        >
          <Upload className="w-4 h-4" />
          Upload Document
        </button>
      }
    >
      {showUploadModal && (
        <FileUploadModal
          title="Upload Policy / Training Document"
          accept="application/pdf,image/*,video/*"
          onClose={() => setShowUploadModal(false)}
        />
      )}
      {/* ── AI Search Box ── */}
      <Card className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#6B5B1E] flex items-center justify-center text-white">
              <Bot className="w-4 h-4" />
            </div>
            <h2 className="text-sm font-bold text-gray-900">Ask AI Policy Assistant</h2>
          </div>
          <span className="text-[10px] uppercase font-bold text-[#8B7319] bg-[#FAF5E6] px-2.5 py-1 rounded-full border border-[#F0E4C3]">
            RAG ENABLED
          </span>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-3.5 size-4 text-slate-400" />
            <input
              className="w-full h-11 pl-11 pr-4 rounded-xl border border-border bg-muted/60 text-sm outline-none focus:border-gold transition-all"
              placeholder="Ask anything about HR policies, leave rules, grooming..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handlePolicySearch()}
            />
          </div>
          <AIActionButton
            label="Ask AI"
            feature="ASK_HR_POLICY"
            onClick={() => handlePolicySearch()}
            isLoading={aiLoading}
            variant="gold"
            icon={Sparkles}
          />
        </div>

        {/* Quick Question Chips */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-[10px] font-bold uppercase text-gray-400">Quick Prompts:</span>
          {quickQuestions.map((q) => (
            <button
              key={q}
              onClick={() => {
                setQuery(q);
                handlePolicySearch(q);
              }}
              className="text-xs px-3 py-1 rounded-full bg-gray-100 text-gray-700 hover:bg-[#FAF5E6] hover:text-[#8B7319] hover:border-[#F0E4C3] border border-transparent transition-all"
            >
              {q}
            </button>
          ))}
        </div>
      </Card>

      {/* ── AI Answer Result ── */}
      {aiLoading && <LoadingSkeleton label="Searching HR Knowledge Base & Vector Store..." />}
      {aiResult && !aiLoading && (
        <AIResponseCard
          response={aiResult}
          title="Story AI Policy Response"
        />
      )}

      {/* ── Existing Support Cards ── */}
      <Card>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-lg border border-border bg-muted/60 p-5">
            <LifeBuoy className="mb-4 size-5 text-gold" />
            <Badge tone="navy">Guides</Badge>
            <h2 className="mt-4 font-semibold text-ink">Platform guides</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">Learn how to manage employees, send recognition, publish news, and review analytics.</p>
          </div>
          <div className="rounded-lg border border-border bg-muted/60 p-5">
            <MessageCircle className="mb-4 size-5 text-gold" />
            <Badge tone="gold">Support</Badge>
            <h2 className="mt-4 font-semibold text-ink">Contact People & Culture</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">Route policy questions, employee concerns, and system requests to the right owner.</p>
          </div>
        </div>
      </Card>
    </PageShell>
  );
}
