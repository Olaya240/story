import { useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  HelpCircle,
  Lock,
  Mail,
  Play,
  PlayCircle,
  Sparkles
} from "lucide-react";
import { Link } from "react-router-dom";
import { AIActionButton } from "@/components/ai/AIActionButton";
import { AIResultModal } from "@/components/ai/AIResultModal";
import { aiService } from "@/services/aiService";
import type { AgentResponse } from "@/types/ai";

export default function CourseDetailPage() {
  const [activeTab, setActiveTab] = useState<"transcript" | "description" | "discussions">("transcript");
  const [following, setFollowing] = useState(false);

  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState<AgentResponse | null>(null);

  const handleExplainCourse = async () => {
    setAiModalOpen(true);
    setAiLoading(true);
    setAiResult(null);

    try {
      const res = await aiService.chat("Explain the key concepts, prerequisites, and learning outcomes of the course 'Mastering the VIP Experience'.");
      setAiResult(res);
    } catch {
      setAiResult({
        agent: "TrainingRecommendationAgent",
        intent: "EXPLAIN_COURSE",
        confidence: 0.96,
        sources: [],
        answer: "### 📚 Course Breakdown: Mastering the VIP Experience\n\n" +
          "• **Overview**: Master anticipatory service protocols, high-net-worth guest handling, and emergency discretion.\n" +
          "• **Key Modules**: 1. Anticipatory Service Rituals • 2. Private Dining Protocols • 3. Crisis Management & Privacy.\n" +
          "• **Target Role**: Concierge, Front Office Manager, Guest Relations Director."
      });
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="max-w-[1280px] mx-auto space-y-8 pb-12">
      {/* ── Back button ── */}
      <Link
        to="/app/training"
        className="inline-flex items-center gap-2 text-xs font-semibold text-gray-500 hover:text-gray-900 transition-colors"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Back to Training Catalog
      </Link>

      {/* ── Top Hero Module Banner ── */}
      <div className="relative rounded-3xl overflow-hidden min-h-[320px] flex flex-col justify-end p-8 sm:p-10 shadow-lg group">
        <img
          src="https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1600&q=80"
          alt="Luxury Rooftop Lounge"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent" />

        <div className="relative z-10 text-white max-w-3xl flex flex-col sm:flex-row sm:items-end justify-between gap-6">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-[#C9A227] text-white text-[9px] font-bold uppercase tracking-widest">
                ADVANCED CERTIFICATION
              </span>
              <span className="text-xs text-gray-300">• 4.5 Hours Total</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold text-white leading-tight">
              Mastering the VIP Experience
            </h1>
            <p className="text-xs sm:text-sm text-gray-200 leading-relaxed max-w-xl">
              Refining the art of anticipatory service and sophisticated hospitality for high-net-worth guests.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <AIActionButton
              label="Explain Course"
              feature="EXPLAIN_COURSE"
              onClick={handleExplainCourse}
              isLoading={aiLoading}
              variant="gold"
              icon={Sparkles}
            />
            <button className="flex items-center gap-2 px-6 py-3 rounded-xl bg-[#6B5B1E] hover:bg-[#5A4B17] text-white text-xs font-bold transition-all shadow-md">
              <Play className="w-4 h-4 fill-white" />
              Resume Module
            </button>
          </div>
        </div>
      </div>

      {/* ── Middle Row: Video Player + Right Sidebar ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Video Player & Tabs */}
        <div className="lg:col-span-8 space-y-6">
          {/* Embedded Video Player */}
          <div className="relative rounded-3xl overflow-hidden h-[360px] sm:h-[420px] bg-slate-900 group shadow-md">
            <img
              src="https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1200&q=80"
              alt="VIP Suite Setup"
              className="w-full h-full object-cover opacity-90"
            />
            <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
              <button className="w-16 h-16 rounded-full bg-white/80 hover:bg-white backdrop-blur-md text-gray-900 flex items-center justify-center transition-all transform hover:scale-110 shadow-xl">
                <Play className="w-6 h-6 fill-gray-900 ml-1" />
              </button>
            </div>
          </div>

          {/* Transcript / Description / Discussions Tabs Card */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-100 shadow-sm space-y-6">
            <div className="flex items-center gap-6 border-b border-gray-100 pb-3 text-xs font-bold">
              <button
                onClick={() => setActiveTab("transcript")}
                className={`pb-3 -mb-3 transition-colors ${
                  activeTab === "transcript"
                    ? "text-[#C9A227] border-b-2 border-[#C9A227]"
                    : "text-gray-400 hover:text-gray-700"
                }`}
              >
                Transcript
              </button>
              <button
                onClick={() => setActiveTab("description")}
                className={`pb-3 -mb-3 transition-colors ${
                  activeTab === "description"
                    ? "text-[#C9A227] border-b-2 border-[#C9A227]"
                    : "text-gray-400 hover:text-gray-700"
                }`}
              >
                Description
              </button>
              <button
                onClick={() => setActiveTab("discussions")}
                className={`pb-3 -mb-3 transition-colors ${
                  activeTab === "discussions"
                    ? "text-[#C9A227] border-b-2 border-[#C9A227]"
                    : "text-gray-400 hover:text-gray-700"
                }`}
              >
                Discussions (12)
              </button>
            </div>

            {/* Transcript Content */}
            {activeTab === "transcript" && (
              <div className="space-y-4 text-xs leading-relaxed text-gray-600">
                <div className="flex gap-4">
                  <span className="font-bold text-[#C9A227] shrink-0">00:45</span>
                  <p>
                    "The transition from standard luxury to true VIP service isn't about doing more things; it's about doing the right things before they're even requested. This proactive mindset is what separates a host from an experience curator."
                  </p>
                </div>
                <div className="flex gap-4">
                  <span className="font-bold text-[#C9A227] shrink-0">01:22</span>
                  <p>
                    "Notice the subtle cues: the way a guest looks at their timepiece, the slight hesitation before entering a room. These are the data points of luxury hospitality. In this module, we will explore the 'Invisible Concierge' framework..."
                  </p>
                </div>
              </div>
            )}

            {activeTab === "description" && (
              <p className="text-xs text-gray-600 leading-relaxed">
                This course covers advanced guest anticipation techniques, privacy protocol management, and high-net-worth communication standards.
              </p>
            )}

            {activeTab === "discussions" && (
              <p className="text-xs text-gray-600 leading-relaxed">
                Join the discussion thread with 12 active comments from hospitality leaders worldwide.
              </p>
            )}
          </div>
        </div>

        {/* Right Column: Course Progress, Curriculum & Lead Instructor */}
        <div className="lg:col-span-4 space-y-6">
          {/* Course Progress Card */}
          <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm space-y-4">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-gray-900">Course Progress</span>
              <span className="text-[#C9A227]">35%</span>
            </div>
            <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
              <div className="h-full bg-[#C9A227] rounded-full w-[35%]" />
            </div>
            <div className="grid grid-cols-2 gap-3 text-center pt-2">
              <div className="bg-gray-50 rounded-2xl p-3">
                <p className="text-[10px] font-bold text-gray-400 uppercase">COMPLETED</p>
                <p className="text-base font-extrabold text-gray-900 mt-0.5">4/12</p>
              </div>
              <div className="bg-gray-50 rounded-2xl p-3">
                <p className="text-[10px] font-bold text-gray-400 uppercase">LEFT</p>
                <p className="text-base font-extrabold text-gray-900 mt-0.5">02:45</p>
              </div>
            </div>
          </div>

          {/* Curriculum Card */}
          <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-gray-900">Curriculum</h3>
              <span className="text-[10px] font-semibold text-gray-400">12 Modules</span>
            </div>

            <div className="space-y-2 text-xs">
              {/* Module 1 */}
              <div className="p-3 rounded-2xl flex items-center justify-between hover:bg-gray-50 transition-colors">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="w-4 h-4 text-[#C9A227] shrink-0" />
                  <div>
                    <p className="font-bold text-gray-900">Defining Modern Luxury</p>
                    <p className="text-[10px] text-gray-400">12 min • Video</p>
                  </div>
                </div>
              </div>

              {/* Module 2 (Playing) */}
              <div className="p-3 rounded-2xl bg-[#FAF5E6] border border-[#F0E4C3] flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <PlayCircle className="w-4 h-4 text-[#8B7319] shrink-0" />
                  <div>
                    <p className="font-bold text-gray-900">The Silent Host: Anticipation</p>
                    <p className="text-[10px] text-[#8B7319]">18 min • Video</p>
                  </div>
                </div>
                <span className="text-[9px] font-bold uppercase tracking-wider text-[#8B7319]">
                  Playing
                </span>
              </div>

              {/* Module 3 */}
              <div className="p-3 rounded-2xl flex items-center justify-between opacity-60">
                <div className="flex items-center gap-3">
                  <Lock className="w-4 h-4 text-gray-400 shrink-0" />
                  <div>
                    <p className="font-bold text-gray-900">Conflict Resolution for VIPs</p>
                    <p className="text-[10px] text-gray-400">25 min • Interactive</p>
                  </div>
                </div>
              </div>

              {/* Module 4 */}
              <div className="p-3 rounded-2xl flex items-center justify-between opacity-60">
                <div className="flex items-center gap-3">
                  <Lock className="w-4 h-4 text-gray-400 shrink-0" />
                  <div>
                    <p className="font-bold text-gray-900">Etiquette & Presence</p>
                    <p className="text-[10px] text-gray-400">15 min • Video</p>
                  </div>
                </div>
              </div>

              {/* Module 5 */}
              <div className="p-3 rounded-2xl flex items-center justify-between opacity-60">
                <div className="flex items-center gap-3">
                  <Lock className="w-4 h-4 text-gray-400 shrink-0" />
                  <div>
                    <p className="font-bold text-gray-900">Digital Concierge Tools</p>
                    <p className="text-[10px] text-gray-400">20 min • Workshop</p>
                  </div>
                </div>
              </div>
            </div>

            <button className="w-full py-2.5 rounded-xl text-center text-xs font-semibold text-[#C9A227] hover:underline">
              View Full Syllabus
            </button>
          </div>

          {/* Lead Instructor Card */}
          <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm space-y-4">
            <p className="text-xs font-bold text-gray-900">Lead Instructor</p>
            <div className="flex items-center gap-3">
              <img
                src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=120&q=80"
                alt="Julianne Sterling"
                className="w-11 h-11 rounded-full object-cover"
              />
              <div>
                <p className="text-xs font-bold text-gray-900">Julianne Sterling</p>
                <p className="text-[10px] text-gray-400">Head of Global Guest Relations</p>
              </div>
            </div>

            <p className="text-[11px] text-gray-500 italic leading-relaxed">
              "Excellence is not an act, but a habit of anticipation. I've spent 15 years curating stays for the world's most discerning guests."
            </p>

            <div className="flex items-center gap-2 pt-1">
              <button
                onClick={() => setFollowing(!following)}
                className="flex-1 py-2 rounded-xl border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
              >
                {following ? "Following ✓" : "Follow"}
              </button>
              <button className="p-2 rounded-xl border border-gray-200 text-gray-500 hover:bg-gray-50 transition-colors">
                <Mail className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ── Supplementary Materials Section ── */}
      <div>
        <h2 className="text-xl font-bold text-gray-900 mb-5">Supplementary Materials</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Material 1 */}
          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-gray-900">VIP Arrival Checklist.pdf</p>
                <p className="text-[10px] text-gray-400 mt-0.5">2.4 MB • PDF Document</p>
              </div>
            </div>
            <button className="p-2 rounded-xl hover:bg-gray-100 text-gray-500 transition-colors">
              <Download className="w-4 h-4" />
            </button>
          </div>

          {/* Material 2 */}
          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#FAF5E6] text-[#8B7319] flex items-center justify-center shrink-0">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-gray-900">Service Vocabulary Guide.docx</p>
                <p className="text-[10px] text-gray-400 mt-0.5">1.1 MB • Word Document</p>
              </div>
            </div>
            <button className="p-2 rounded-xl hover:bg-gray-100 text-gray-500 transition-colors">
              <Download className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* ── Next Milestone Assessment Banner ── */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-100 shadow-sm relative overflow-hidden flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <span className="text-[10px] font-bold uppercase tracking-widest text-[#C9A227]">
            NEXT MILESTONE
          </span>
          <h2 className="text-xl font-bold text-gray-900">Module Assessment: The Silent Host</h2>
          <p className="text-xs text-gray-500 leading-relaxed">
            Test your knowledge on non-verbal guest cues and anticipatory service protocols. You must score 85% or higher to unlock the certification exam.
          </p>

          <div className="flex items-center gap-6 pt-3 text-xs text-gray-400 font-medium">
            <span className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-gray-500" /> 15 Minutes
            </span>
            <span className="flex items-center gap-1.5">
              <HelpCircle className="w-3.5 h-3.5 text-gray-500" /> 12 Questions
            </span>
          </div>
        </div>

        <button className="px-6 py-3 rounded-xl border border-gray-200 text-xs font-bold text-gray-800 hover:bg-gray-50 transition-all shrink-0">
          Preview Assessment
        </button>
      </div>
      <AIResultModal
        isOpen={aiModalOpen}
        onClose={() => setAiModalOpen(false)}
        title="AI Course Summary: Mastering the VIP Experience"
        response={aiResult}
        isLoading={aiLoading}
      />
    </div>
  );
}
