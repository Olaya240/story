import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  BookOpen,
  Search,
  Plus,
  Trash2,
  FileText,
  Tag,
  Eye,
  Shield,
  Filter,
  ExternalLink,
  Sparkles,
  CheckCircle2,
  Lock,
} from "lucide-react";
import { fetcher, api } from "@/services/api";
import { aiService } from "@/services/aiService";
import { useAuth } from "@/contexts/AuthContext";
import { PageShell } from "@/components/ui/PageShell";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { toast } from "sonner";

type KnowledgeDoc = {
  id: string;
  title: string;
  category: "HR_POLICY" | "BENEFITS" | "TRAINING_GUIDE" | "CAREER_STANDARD" | "OPERATIONAL_SOP" | "GENERAL";
  summary: string;
  content: string;
  tags: string[];
  viewsCount: number;
  author: string;
  createdAt: string;
  updatedAt: string;
};

const CATEGORIES: { id: string; label: string; color: string }[] = [
  { id: "ALL", label: "All Documents", color: "bg-slate-100 text-slate-700" },
  { id: "HR_POLICY", label: "HR Policies", color: "bg-amber-50 text-amber-800 border border-amber-200" },
  { id: "BENEFITS", label: "Benefits & Perks", color: "bg-emerald-50 text-emerald-800 border border-emerald-200" },
  { id: "TRAINING_GUIDE", label: "Training SOPs", color: "bg-sky-50 text-sky-800 border border-sky-200" },
  { id: "CAREER_STANDARD", label: "Career Standards", color: "bg-violet-50 text-violet-800 border border-violet-200" },
  { id: "OPERATIONAL_SOP", label: "Hotel SOPs", color: "bg-rose-50 text-rose-800 border border-rose-200" },
];

export default function KnowledgeBasePage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const isAdmin = ["ADMINISTRATOR", "HR_MANAGER"].includes(user?.role ?? "");

  const [category, setCategory] = useState("ALL");
  const [search, setSearch] = useState("");
  const [selectedDoc, setSelectedDoc] = useState<KnowledgeDoc | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    title: "",
    category: "HR_POLICY" as KnowledgeDoc["category"],
    audience: "ALL" as "ALL" | "HR_ADMIN",
    content: "",
    summary: "",
    tags: "",
  });

  const { data, isLoading } = useQuery({
    queryKey: ["knowledge-docs", category, search],
    queryFn: () => {
      const p = new URLSearchParams();
      if (category !== "ALL") p.append("category", category);
      if (search.trim()) p.append("search", search.trim());
      return fetcher<{ data: KnowledgeDoc[] }>(`/knowledge?${p.toString()}`);
    },
  });

  const docs = data?.data ?? [];
  const refresh = () => qc.invalidateQueries({ queryKey: ["knowledge-docs"] });

  const SOURCE_TYPE_MAP: Record<KnowledgeDoc["category"], string> = {
    HR_POLICY: "hr_policy",
    BENEFITS: "hr_policy",
    TRAINING_GUIDE: "training",
    CAREER_STANDARD: "career_path",
    OPERATIONAL_SOP: "company_rules",
    GENERAL: "general",
  };

  const createDoc = useMutation({
    mutationFn: async (body: typeof form) => {
      const isPublished = body.audience === "ALL";
      const targetTenantId = body.audience === "HR_ADMIN" ? "restricted:hr_admin" : "default";
      const pgRes = await api.post("/knowledge", {
        title: body.title,
        category: body.category,
        content: body.content,
        summary: body.summary,
        isPublished,
        tags: body.tags.split(",").map((t) => t.trim()).filter(Boolean),
      });
      let indexed: { chunks_indexed: number; collection: string } | null = null;
      let indexError: string | null = null;
      try {
        indexed = await aiService.indexKnowledgeDocument({
          title: body.title.trim(),
          content: body.content,
          source_type: SOURCE_TYPE_MAP[body.category] ?? "general",
          tenant_id: targetTenantId,
          metadata: {
            category: body.category,
            audience: body.audience,
            is_published: isPublished,
            ...(pgRes.data?.data?.id ? { pg_doc_id: pgRes.data.data.id } : {}),
          },
        });
      } catch (err: any) {
        indexError = err?.response?.data?.detail || err?.message || "AI vector indexing failed";
      }
      return { indexed, indexError };
    },
    onSuccess: ({ indexed, indexError }) => {
      refresh();
      setCreating(false);
      setForm({ title: "", category: "HR_POLICY", audience: "ALL", content: "", summary: "", tags: "" });
      if (indexError) {
        toast.error(`Saved to Knowledge Base, but AI indexing failed: ${indexError}`);
      } else {
        toast.success(
          indexed
            ? `Document published & indexed (${indexed.chunks_indexed} chunk(s) in ${indexed.collection})`
            : "Document published to Knowledge Base"
        );
      }
    },
    onError: () => toast.error("Could not publish document"),
  });

  const removeDoc = useMutation({
    mutationFn: async (doc: KnowledgeDoc) => {
      await api.delete(`/knowledge/${doc.id}`);
      let vectorError: string | null = null;
      try {
        await aiService.deleteKnowledgeDocument(doc.id, {
          title: doc.title,
          source_type: SOURCE_TYPE_MAP[doc.category] ?? "general",
        });
      } catch (err: any) {
        vectorError = err?.response?.data?.detail || err?.message || "AI vector cleanup failed";
      }
      return { vectorError };
    },
    onSuccess: ({ vectorError }) => {
      refresh();
      if (selectedDoc) setSelectedDoc(null);
      if (vectorError) {
        toast.error(`Removed from Knowledge Base, but vector cleanup failed: ${vectorError}`);
      } else {
        toast.success("Document removed from Knowledge Base and AI index");
      }
    },
    onError: () => toast.error("Could not delete document"),
  });

  return (
    <PageShell
      eyebrow="Story Knowledge Base"
      title="Hotel Policies & Operating Standards"
      description="The definitive source of truth for 5-star hotel operating procedures, benefits, and governance documents."
      actions={
        isAdmin ? (
          <Button onClick={() => setCreating(!creating)}>
            <Plus className="size-4" /> Add Document
          </Button>
        ) : undefined
      }
    >
      {/* Search & Category Pills */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search policies, SOPs, tags…"
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.04] pl-10 pr-4 py-2 text-sm outline-none focus:ring-2 focus:ring-[#C9A227]/40"
            />
          </div>

          <div className="flex items-center gap-1.5 flex-wrap w-full sm:w-auto">
            {CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategory(c.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                  category === c.id
                    ? "bg-[#201c10] text-white shadow-xs"
                    : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 dark:bg-white/[0.06] dark:border-transparent dark:text-slate-300"
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        {/* Create Document Modal / Card */}
        {creating && isAdmin && (
          <Card className="p-6">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4">Add Knowledge Base Document</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="grid gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 sm:col-span-2">
                Document Title *
                <input
                  autoFocus
                  placeholder="e.g., Executive Lounge VIP Butler Service Standards"
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.04] px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#C9A227]/40"
                />
              </label>

              <label className="grid gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                Category
                <select
                  value={form.category}
                  onChange={(e) => setForm((f) => ({ ...f, category: e.target.value as KnowledgeDoc["category"] }))}
                  className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.04] px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#C9A227]/40"
                >
                  <option value="HR_POLICY">HR Policies</option>
                  <option value="BENEFITS">Benefits & Perks</option>
                  <option value="TRAINING_GUIDE">Training SOPs</option>
                  <option value="CAREER_STANDARD">Career Standards</option>
                  <option value="OPERATIONAL_SOP">Hotel SOPs</option>
                  <option value="GENERAL">General</option>
                </select>
              </label>

              <label className="grid gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                Audience
                <select
                  value={form.audience}
                  onChange={(e) => setForm((f) => ({ ...f, audience: e.target.value as "ALL" | "HR_ADMIN" }))}
                  className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.04] px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#C9A227]/40"
                >
                  <option value="ALL">All Employees (Company-Wide)</option>
                  <option value="HR_ADMIN">HR &amp; Administrators Only</option>
                </select>
              </label>

              <label className="grid gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 sm:col-span-2">
                Tags (comma separated)
                <input
                  placeholder="e.g., VIP, Concierge, Etiquette"
                  value={form.tags}
                  onChange={(e) => setForm((f) => ({ ...f, tags: e.target.value }))}
                  className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.04] px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#C9A227]/40"
                />
              </label>

              <label className="grid gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 sm:col-span-2">
                Executive Summary
                <input
                  placeholder="Brief 1-2 sentence overview of this standard…"
                  value={form.summary}
                  onChange={(e) => setForm((f) => ({ ...f, summary: e.target.value }))}
                  className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.04] px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#C9A227]/40"
                />
              </label>

              <label className="grid gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 sm:col-span-2">
                Full Document Content (Markdown supported) *
                <textarea
                  rows={8}
                  placeholder="Draft the detailed policy, step-by-step procedures, and expectations…"
                  value={form.content}
                  onChange={(e) => setForm((f) => ({ ...f, content: e.target.value }))}
                  className="resize-none rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.04] px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#C9A227]/40 font-mono text-xs"
                />
              </label>

              <div className="flex gap-2 sm:col-span-2">
                <Button
                  onClick={() => {
                    if (!form.title.trim() || form.content.trim().length < 10)
                      return toast.error("Title and content (min 10 chars) are required.");
                    createDoc.mutate(form);
                  }}
                  disabled={createDoc.isPending}
                >
                  {createDoc.isPending ? "Publishing…" : "Publish Document"}
                </Button>
                <Button variant="secondary" onClick={() => setCreating(false)}>
                  Cancel
                </Button>
              </div>
            </div>
          </Card>
        )}

        {/* Document Grid */}
        {isLoading ? (
          <div className="p-12 text-center text-sm text-slate-400">Loading documents…</div>
        ) : docs.length === 0 ? (
          <Card className="p-12 text-center">
            <BookOpen className="size-10 text-slate-300 mx-auto mb-3" />
            <h3 className="font-bold text-slate-800 dark:text-white">No documents found</h3>
            <p className="text-xs text-slate-400 mt-1">
              {isAdmin ? "Add your first policy or SOP document." : "Try adjusting your search filters."}
            </p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {docs.map((doc) => (
              <Card
                key={doc.id}
                className="p-5 flex flex-col justify-between hover:shadow-md transition cursor-pointer"
                onClick={() => setSelectedDoc(doc)}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="rounded-full bg-[#FAF5E6] px-2.5 py-0.5 text-[10px] font-bold text-[#8B7319]">
                      {doc.category.replace("_", " ")}
                    </span>
                    <div className="flex items-center gap-1 text-[11px] text-slate-400">
                      <Eye className="size-3" /> {doc.viewsCount}
                    </div>
                  </div>

                  <h3 className="font-bold text-sm text-slate-900 dark:text-white line-clamp-2 leading-snug">
                    {doc.title}
                  </h3>

                  <p className="text-xs text-slate-500 mt-2 line-clamp-3 leading-relaxed">
                    {doc.summary || doc.content.slice(0, 120)}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-between text-[11px] text-slate-400">
                  <span>{doc.author}</span>
                  <div className="flex items-center gap-1">
                    {doc.tags.slice(0, 2).map((t) => (
                      <span key={t} className="rounded-md bg-slate-100 dark:bg-white/[0.05] px-1.5 py-0.5 text-[10px]">
                        #{t}
                      </span>
                    ))}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Reader Modal */}
      {selectedDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white dark:bg-[#1f1d18] w-full max-w-3xl rounded-2xl shadow-xl overflow-hidden max-h-[85vh] flex flex-col border border-stone-200">
            {/* Modal Header */}
            <div className="p-6 border-b border-slate-100 dark:border-white/[0.08] flex items-start justify-between gap-4">
              <div>
                <span className="rounded-full bg-[#FAF5E6] px-2.5 py-0.5 text-[10px] font-bold text-[#8B7319] uppercase">
                  {selectedDoc.category.replace("_", " ")}
                </span>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white mt-1.5">{selectedDoc.title}</h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Published by {selectedDoc.author} · {new Date(selectedDoc.createdAt).toLocaleDateString()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDoc(null)}
                className="text-slate-400 hover:text-slate-600 text-lg font-bold p-1"
              >
                ✕
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 overflow-y-auto space-y-4 text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap font-sans">
              {selectedDoc.content}
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-100 dark:border-white/[0.08] bg-slate-50 dark:bg-white/[0.02] flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                {selectedDoc.tags.map((t) => (
                  <span key={t} className="rounded-md bg-white border border-slate-200 px-2 py-0.5 text-[11px] text-slate-600 font-medium">
                    #{t}
                  </span>
                ))}
              </div>
              <div className="flex items-center gap-2">
                {isAdmin && (
                  <Button
                    variant="secondary"
                    onClick={() => {
                      if (window.confirm(`Delete document "${selectedDoc.title}"?`)) removeDoc.mutate(selectedDoc);
                    }}
                  >
                    <Trash2 className="size-3.5 text-rose-500" /> Delete
                  </Button>
                )}
                <Button onClick={() => setSelectedDoc(null)}>Close</Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </PageShell>
  );
}
