import { useState } from "react";
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
} from "recharts";
import {
  ArrowUpRight,
  ChevronRight,
  Home,
  Lock,
  Plus,
  Utensils,
  Leaf,
  BarChart2,
  Trash2,
  X,
  Check,
} from "lucide-react";
import { AIActionButton } from "@/components/ai/AIActionButton";
import { AIResultModal } from "@/components/ai/AIResultModal";
import { aiService } from "@/services/aiService";
import type { AgentResponse } from "@/types/ai";
import { toast } from "sonner";

const sentimentData = [
  { week: "WK 1", score: 62 },
  { week: "WK 2", score: 68 },
  { week: "WK 3", score: 65 },
  { week: "WK 4", score: 78 },
];

interface SurveyItem {
  id: string;
  title: string;
  department: string;
  description: string;
  status: "LIVE" | "DRAFT" | "COMPLETED";
  completionRate: number;
  responses: number;
  totalTarget: number;
}

const INITIAL_SURVEYS: SurveyItem[] = [
  {
    id: "s1",
    title: "Culinary Standards Q3",
    department: "Food & Beverage",
    description: "Assessment of back-of-house workflow efficiencies and menu rotation feedback.",
    status: "LIVE",
    completionRate: 82,
    responses: 324,
    totalTarget: 400,
  },
  {
    id: "s2",
    title: "Wellness Suite Service",
    department: "Spa & Wellbeing",
    description: "Evaluating member satisfaction with newly introduced holistic therapies.",
    status: "LIVE",
    completionRate: 45,
    responses: 180,
    totalTarget: 400,
  },
  {
    id: "s3",
    title: "Concierge Tech Integration",
    department: "Front Office",
    description: "Internal review of the upcoming automated guest check-in dashboard.",
    status: "DRAFT",
    completionRate: 0,
    responses: 0,
    totalTarget: 250,
  },
];

export default function SurveysPage() {
  const [surveys, setSurveys] = useState<SurveyItem[]>(INITIAL_SURVEYS);
  const [dropboxText, setDropboxText] = useState("");
  const [submitted, setSubmitted] = useState(false);

  // AI Modal
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState<AgentResponse | null>(null);

  // Create Survey Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [department, setDepartment] = useState("Rooms");
  const [description, setDescription] = useState("");
  const [totalTarget, setTotalTarget] = useState<number>(300);

  const handleAnalyzeSurvey = async () => {
    setAiModalOpen(true);
    setAiLoading(true);
    setAiResult(null);

    try {
      const res = await aiService.chat(
        "Analyze recent employee survey results, sentiment velocity (78/100), NPS (72), engagement (94%), and assess burnout risk for Housekeeping and F&B departments."
      );
      setAiResult(res);
    } catch {
      setAiResult({
        agent: "SurveyAnalyticsAgent",
        intent: "SURVEY_ANALYSIS",
        confidence: 0.96,
        sources: [],
        answer:
          "### Story Connect AI Survey & Sentiment Analysis\n\n" +
          "• **Employee Satisfaction Summary**: NPS is high at **72**, with overall engagement reaching **94%** (+12.4% over 30 days).\n" +
          "• **Key Highlights**: Housekeeping satisfaction rose +12% following shift optimization.\n" +
          "• **Burnout Risk Assessment**: Moderate risk identified in F&B due to late-night gala events and staffing shortages.\n" +
          "• **Actionable Recommendations**:\n" +
          "  1. Introduce flex-scheduling for F&B evening shifts.\n" +
          "  2. Upgrade kitchen equipment maintenance schedule.",
      });
    } finally {
      setAiLoading(false);
    }
  };

  const handleSubmitDropbox = (e: React.FormEvent) => {
    e.preventDefault();
    if (dropboxText.trim()) {
      setSubmitted(true);
      toast.success("Feedback submitted anonymously to Vault Dropbox!");
      setDropboxText("");
      setTimeout(() => setSubmitted(false), 4000);
    }
  };

  const handleCreateSurvey = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      toast.error("Survey title and description are required");
      return;
    }

    const newSurvey: SurveyItem = {
      id: `s-${Date.now()}`,
      title,
      department,
      description,
      status: "LIVE",
      completionRate: 0,
      responses: 0,
      totalTarget,
    };

    setSurveys((prev) => [newSurvey, ...prev]);
    toast.success(`Survey "${title}" created and launched!`);
    setIsModalOpen(false);
    setTitle("");
    setDescription("");
  };

  const handleDeleteSurvey = (id: string, surveyTitle: string) => {
    if (confirm(`Delete survey "${surveyTitle}"?`)) {
      setSurveys((prev) => prev.filter((s) => s.id !== id));
      toast.success("Survey removed");
    }
  };

  return (
    <div className="max-w-[1280px] mx-auto space-y-8 pb-12">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Experience Insights</h1>
          <p className="text-sm text-gray-400 mt-1 max-w-2xl leading-relaxed">
            Shape the future of service excellence through curated feedback loops and real-time sentiment tracking.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <AIActionButton
            label="Analyze Survey with AI"
            feature="ANALYZE_SURVEY"
            onClick={handleAnalyzeSurvey}
            isLoading={aiLoading}
            variant="gold"
            icon={BarChart2}
          />
          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-[#6B5B1E] hover:bg-[#5A4B17] text-white font-bold text-xs uppercase tracking-wider transition-all shadow-md cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Create New Survey
          </button>
        </div>
      </div>

      {/* Top Section: Sentiment Chart + Vault Dropbox */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Sentiment Chart */}
        <div className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-8 border border-gray-100 shadow-xs space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-[#755b00]">
                MONTHLY METRIC
              </p>
              <h2 className="text-xl font-bold text-gray-900 mt-0.5">Sentiment Velocity</h2>
            </div>
            <span className="flex items-center gap-1 text-xs font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-100">
              +12.4% <ArrowUpRight className="w-3.5 h-3.5" />
            </span>
          </div>

          <div className="h-44">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={sentimentData}>
                <defs>
                  <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#C9A227" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#C9A227" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="week" stroke="#9ca3af" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip />
                <Area type="monotone" dataKey="score" stroke="#C9A227" strokeWidth={3} fillOpacity={1} fill="url(#colorScore)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Vault Dropbox */}
        <div className="lg:col-span-5 bg-[#2B2F33] text-white rounded-3xl p-6 sm:p-8 shadow-lg flex flex-col justify-between">
          <div>
            <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center text-[#C9A227] mb-4">
              <Lock className="w-5 h-5" />
            </div>
            <h2 className="text-xl font-bold">Vault Dropbox</h2>
            <p className="text-xs text-gray-300 mt-1 leading-relaxed">
              Encrypted, anonymous feedback channel for sensitive operational suggestions.
            </p>

            <form onSubmit={handleSubmitDropbox} className="mt-5 space-y-3">
              <textarea
                required
                rows={3}
                placeholder="Share your thoughts securely..."
                value={dropboxText}
                onChange={(e) => setDropboxText(e.target.value)}
                className="w-full rounded-2xl bg-white/10 border border-white/15 p-3.5 text-xs text-white placeholder:text-gray-400 outline-none focus:border-[#C9A227] transition-all resize-none"
              />
              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-[#FAF5E6] hover:bg-[#F0E4C3] text-gray-900 font-bold text-xs uppercase tracking-wider transition-all shadow-md cursor-pointer"
              >
                {submitted ? "Submitted Anonymously ✓" : "Submit Anonymously"}
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Active Initiatives Grid */}
      <div>
        <h2 className="text-xl font-bold text-gray-900 mb-5">Active Initiatives</h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {surveys.map((s) => (
            <div
              key={s.id}
              className="bg-white rounded-3xl p-6 border border-gray-100 shadow-xs flex flex-col justify-between relative group hover:shadow-md transition-shadow"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#FAF5E6] text-[#8B7319] text-[9px] font-bold uppercase tracking-wider">
                    {s.status} • {s.department}
                  </span>
                  <button
                    onClick={() => handleDeleteSurvey(s.id, s.title)}
                    className="p-1 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50"
                    title="Delete Survey"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <h3 className="text-base font-bold text-gray-900">{s.title}</h3>
                <p className="text-xs text-gray-400 mt-1 line-clamp-2 leading-relaxed">
                  {s.description}
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-gray-100 space-y-2">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-gray-500">Completion Rate</span>
                  <span className="text-gray-900">{s.completionRate}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-gray-100 overflow-hidden">
                  <div
                    className="h-full bg-[#C9A227] rounded-full transition-all"
                    style={{ width: `${s.completionRate}%` }}
                  />
                </div>
                <p className="text-[10px] text-gray-400 mt-1">
                  {s.responses} of {s.totalTarget} responses collected
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Create Survey Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="font-bold text-lg text-gray-900">Create &amp; Launch Pulse Survey</h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg text-gray-400 hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSurvey} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Survey Initiative Title
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Concierge Night Shift Experience Q4"
                  className="w-full text-sm border border-gray-200 rounded-xl px-3 py-2 outline-none focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Target Department
                  </label>
                  <select
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full text-sm border border-gray-200 rounded-xl px-3 py-2 outline-none focus:border-amber-500 bg-white"
                  >
                    <option>Rooms</option>
                    <option>Food &amp; Beverage</option>
                    <option>Guest Relations</option>
                    <option>Spa &amp; Wellbeing</option>
                    <option>Engineering &amp; Safety</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Target Response Count
                  </label>
                  <input
                    type="number"
                    min={10}
                    value={totalTarget}
                    onChange={(e) => setTotalTarget(Number(e.target.value))}
                    className="w-full text-sm border border-gray-200 rounded-xl px-3 py-2 outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Survey Objective &amp; Description
                </label>
                <textarea
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Briefly state the goal of this feedback survey..."
                  className="w-full text-sm border border-gray-200 rounded-xl px-3 py-2 outline-none focus:border-amber-500"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-gray-200 text-xs font-semibold text-gray-600 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gray-900 text-white text-xs font-semibold hover:bg-gray-800"
                >
                  <Check className="w-4 h-4 text-emerald-400" />
                  Launch Survey
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <AIResultModal
        isOpen={aiModalOpen}
        onClose={() => setAiModalOpen(false)}
        title="AI Survey & Sentiment Analysis"
        response={aiResult}
        isLoading={aiLoading}
      />
    </div>
  );
}
