import { useState } from "react";
import { TrendingUp, Star, Plus, Trash2, X, Check } from "lucide-react";
import { AIActionButton } from "@/components/ai/AIActionButton";
import { AIResultModal } from "@/components/ai/AIResultModal";
import { FloatingAiFab } from "@/components/ai/FloatingAiFab";
import { aiService } from "@/services/aiService";
import type { AgentResponse } from "@/types/ai";
import { toast } from "sonner";

/* ─── Design tokens ─────────────────────────────────────────────── */
const T = {
  primary:    "#755b00",
  primCont:   "#c9a227",
  onPrim:     "#ffffff",
  onPrimCont: "#4b3a00",
  secondary:  "#5d5f5f",
  onSurface:  "#191c1d",
  onSurfVar:  "#4d4635",
  surfCont:   "#edeeef",
  surfContHi: "#e7e8e9",
  outlineVar: "#d1c5af",
  outline:    "#7f7663",
};

const GLASS: React.CSSProperties = {
  background: "rgba(255,255,255,0.70)",
  backdropFilter: "blur(20px)",
  WebkitBackdropFilter: "blur(20px)",
  border: "1px solid rgba(255,255,255,0.40)",
  boxShadow: "0 8px 32px 0 rgba(0,0,0,0.04)",
};

interface RoleItem {
  id: string;
  title: string;
  property: string;
  city: string;
  match: string;
  type: string;
  comp: string;
  img: string;
}

const INITIAL_ROLES: RoleItem[] = [
  {
    id: "r1",
    title: "Hotel Manager",
    property: "Le Majestic Paris",
    city: "Paris",
    match: "95% MATCH",
    type: "Permanent",
    comp: "Confidential",
    img: "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80",
  },
  {
    id: "r2",
    title: "Experience Director",
    property: "The Azure Atoll",
    city: "Dubai",
    match: "88% MATCH",
    type: "Seasonal / Perm",
    comp: "Relocation Inclusive",
    img: "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=800&q=80",
  },
  {
    id: "r3",
    title: "Strategy Associate",
    property: "Corporate HQ - London",
    city: "London",
    match: "82% MATCH",
    type: "Hybrid",
    comp: "Equity Eligible",
    img: "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=800&q=80",
  },
];

const MENTORS = [
  {
    name: "Elena Valcour",
    role: "VP, Operations Europe",
    focus: "Focus: Strategic Expansion",
    img: "https://i.pravatar.cc/120?img=47",
  },
  {
    name: "Marcus Chen",
    role: "Director, Asset Management",
    focus: "Focus: Luxury Real Estate",
    img: "https://i.pravatar.cc/120?img=12",
  },
  {
    name: "Julian Rossi",
    role: "Head of Concierge Excellence",
    focus: "Focus: Guest Psychology",
    img: "https://i.pravatar.cc/120?img=33",
  },
];

const CITIES = ["All", "London", "Paris", "Dubai"];

export default function CareerPage() {
  const [roles, setRoles] = useState<RoleItem[]>(INITIAL_ROLES);
  const [city, setCity] = useState("All");
  const [appliedIds, setAppliedIds] = useState<Record<string, boolean>>({});

  // AI Modal
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState<AgentResponse | null>(null);

  // Post Role Modal
  const [isPostModalOpen, setIsPostModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newProperty, setNewProperty] = useState("");
  const [newCity, setNewCity] = useState("London");
  const [newType, setNewType] = useState("Permanent");
  const [newComp, setNewComp] = useState("Competitive Package");
  const [newImg, setNewImg] = useState("");

  const filteredRoles = roles.filter((r) => city === "All" || r.city === city);

  const handleApply = (id: string, title: string) => {
    setAppliedIds((prev) => ({ ...prev, [id]: true }));
    toast.success(`Application submitted for ${title}! HR will reach out.`);
  };

  const handleDeleteRole = (id: string, title: string) => {
    if (confirm(`Remove position "${title}"?`)) {
      setRoles((prev) => prev.filter((r) => r.id !== id));
      toast.success("Role listing removed");
    }
  };

  const handleGenerateRoadmap = async () => {
    setAiModalOpen(true);
    setAiLoading(true);
    setAiResult(null);

    try {
      const res = await aiService.chat(
        "Generate a strategic 3-year luxury hospitality career roadmap for advancing from Senior Concierge to General Manager."
      );
      setAiResult(res);
    } catch {
      setAiResult({
        agent: "CareerStrategyAgent",
        intent: "CAREER_ROADMAP",
        confidence: 0.94,
        sources: [],
        answer:
          "### 🌟 3-Year Executive Career Roadmap\n\n" +
          "• **Year 1**: Operations & P&L Leadership — Complete Advanced Financial Masterclass.\n" +
          "• **Year 2**: Cross-Property Rotation — Transfer to Resort Asset (e.g. Dubai or Paris).\n" +
          "• **Year 3**: Assistant General Manager & Executive Committee Track.",
      });
    } finally {
      setAiLoading(false);
    }
  };

  const handlePostRole = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newProperty.trim()) {
      toast.error("Title and property location are required");
      return;
    }

    const created: RoleItem = {
      id: `r-${Date.now()}`,
      title: newTitle,
      property: newProperty,
      city: newCity,
      match: "90% MATCH",
      type: newType,
      comp: newComp,
      img:
        newImg ||
        "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80",
    };

    setRoles((prev) => [created, ...prev]);
    toast.success(`Role "${newTitle}" posted!`);
    setIsPostModalOpen(false);
    setNewTitle("");
    setNewProperty("");
  };

  return (
    <div className="max-w-[1280px] mx-auto space-y-10 pb-16">
      {/* Hero Header */}
      <div
        className="relative overflow-hidden rounded-3xl p-8 md:p-12 border shadow-lg flex flex-col md:flex-row items-center justify-between gap-6"
        style={{
          background: "linear-gradient(135deg, #1c1917 0%, #292524 50%, #44403c 100%)",
          borderColor: "rgba(201,162,39,0.3)",
        }}
      >
        <div className="relative z-10 max-w-2xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#C9A227]/20 border border-[#C9A227]/40 text-[#F59E0B] text-xs font-bold uppercase tracking-wider">
            <TrendingUp className="w-3.5 h-3.5" />
            Executive Career Pathways
          </div>
          <h1 className="text-3xl md:text-5xl font-extrabold text-white leading-tight">
            Design Your International Legacy
          </h1>
          <p className="text-sm md:text-base text-gray-300">
            Tailored internal mobility, mentorship matching, and executive succession planning across global luxury properties.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              onClick={() => setIsPostModalOpen(true)}
              className="flex items-center gap-2 px-5 py-3 rounded-xl bg-[#C9A227] hover:bg-[#B8921F] text-white font-bold text-xs shadow-md transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Post Internal Position
            </button>
            <AIActionButton
              label="Generate AI Career Roadmap"
              feature="CAREER_ROADMAP"
              variant="outline"
              size="sm"
              onClick={handleGenerateRoadmap}
            />
          </div>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
        {/* Executive Mentors */}
        <section className="md:col-span-12 space-y-6">
          <h3 className="text-2xl font-bold text-gray-900">Executive Mentors Available</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {MENTORS.map((m) => (
              <div
                key={m.name}
                className="bg-white rounded-3xl p-6 border border-gray-100 shadow-xs flex items-center gap-4 hover:shadow-md transition-shadow"
              >
                <img
                  src={m.img}
                  alt={m.name}
                  className="w-16 h-16 rounded-2xl object-cover shrink-0 border-2 border-amber-100"
                />
                <div>
                  <h4 className="font-bold text-gray-900 text-base">{m.name}</h4>
                  <p className="text-xs text-gray-500 font-medium">{m.role}</p>
                  <span className="inline-block mt-2 text-[10px] font-bold uppercase tracking-wider text-[#755b00] bg-amber-50 px-2.5 py-0.5 rounded-full">
                    {m.focus}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Growth Timeline */}
        <section className="md:col-span-12 p-8 rounded-3xl bg-white border border-gray-100 shadow-xs space-y-6">
          <h3 className="text-2xl font-bold text-gray-900">Personalized Growth Timeline</h3>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 pt-2">
            <div className="bg-amber-50/60 p-4 rounded-2xl border border-amber-100">
              <span className="text-[10px] font-bold text-gray-400 uppercase">Q1 2024</span>
              <h5 className="font-bold text-gray-900 text-sm mt-1">Luxury Ops I</h5>
              <p className="text-xs text-gray-500 mt-0.5">Certification Completed ✓</p>
            </div>
            <div className="bg-amber-50/60 p-4 rounded-2xl border border-amber-100">
              <span className="text-[10px] font-bold text-gray-400 uppercase">Q3 2024</span>
              <h5 className="font-bold text-gray-900 text-sm mt-1">Regional Transfer</h5>
              <p className="text-xs text-gray-500 mt-0.5">Geneva Properties ✓</p>
            </div>
            <div className="bg-gray-900 text-white p-4 rounded-2xl shadow-sm">
              <span className="text-[10px] font-bold text-[#C9A227] uppercase">CURRENT FOCUS</span>
              <h5 className="font-bold text-white text-sm mt-1">Advanced P&amp;L Mastery</h5>
              <p className="text-xs text-gray-300 mt-0.5">82% Progress</p>
            </div>
            <div className="bg-gray-50 p-4 rounded-2xl border border-gray-100">
              <span className="text-[10px] font-bold text-gray-400 uppercase">TARGET Q2 2025</span>
              <h5 className="font-bold text-gray-700 text-sm mt-1">General Management</h5>
              <p className="text-xs text-gray-400 mt-0.5">Pending Pre-reqs</p>
            </div>
          </div>
        </section>

        {/* Open Roles Section */}
        <section className="md:col-span-12 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-2xl font-bold text-gray-900">Open Internal Roles</h3>
              <p className="text-xs text-gray-500 mt-0.5">
                Matched to your profile within the Luxury Group.
              </p>
            </div>

            <div className="flex items-center gap-2">
              {CITIES.map((c) => (
                <button
                  key={c}
                  onClick={() => setCity(c)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                    city === c
                      ? "bg-gray-900 text-white"
                      : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {filteredRoles.map((role) => {
              const isApplied = !!appliedIds[role.id];
              return (
                <div
                  key={role.id}
                  className="bg-white rounded-3xl border border-gray-100 shadow-xs overflow-hidden flex flex-col justify-between hover:shadow-md transition-shadow relative group"
                >
                  <div>
                    <div className="h-40 relative overflow-hidden">
                      <img
                        src={role.img}
                        alt={role.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute top-3 right-3 flex items-center gap-2">
                        <span className="px-2.5 py-1 rounded-md bg-[#C9A227] text-white text-[10px] font-bold uppercase tracking-wider shadow-xs">
                          {role.match}
                        </span>
                        <button
                          onClick={() => handleDeleteRole(role.id, role.title)}
                          className="p-1.5 rounded-md bg-white/80 text-gray-600 hover:text-red-600 hover:bg-white transition-colors"
                          title="Delete Position"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="p-6 space-y-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#755b00]">
                        {role.property} • {role.city}
                      </span>
                      <h4 className="text-lg font-bold text-gray-900">{role.title}</h4>
                      <p className="text-xs text-gray-500">
                        {role.type} • {role.comp}
                      </p>
                    </div>
                  </div>

                  <div className="p-6 pt-0">
                    <button
                      onClick={() => handleApply(role.id, role.title)}
                      disabled={isApplied}
                      className={`w-full py-2.5 rounded-xl font-bold text-xs transition-all cursor-pointer flex items-center justify-center gap-2 ${
                        isApplied
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : "bg-gray-900 text-white hover:bg-gray-800"
                      }`}
                    >
                      {isApplied ? "Application Submitted ✓" : "Apply for Internal Transfer"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Post Position Modal */}
      {isPostModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="font-bold text-lg text-gray-900">Post Internal Job Opening</h3>
              <button
                onClick={() => setIsPostModalOpen(false)}
                className="p-1 rounded-lg text-gray-400 hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handlePostRole} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Job Position Title
                </label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Assistant General Manager"
                  className="w-full text-sm border border-gray-200 rounded-xl px-3 py-2 outline-none focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Property / Hotel Name
                  </label>
                  <input
                    type="text"
                    required
                    value={newProperty}
                    onChange={(e) => setNewProperty(e.target.value)}
                    placeholder="e.g. Grand Hotel Geneva"
                    className="w-full text-sm border border-gray-200 rounded-xl px-3 py-2 outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    City Location
                  </label>
                  <select
                    value={newCity}
                    onChange={(e) => setNewCity(e.target.value)}
                    className="w-full text-sm border border-gray-200 rounded-xl px-3 py-2 outline-none focus:border-amber-500 bg-white"
                  >
                    <option>London</option>
                    <option>Paris</option>
                    <option>Dubai</option>
                    <option>Geneva</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Employment Type
                  </label>
                  <select
                    value={newType}
                    onChange={(e) => setNewType(e.target.value)}
                    className="w-full text-sm border border-gray-200 rounded-xl px-3 py-2 outline-none focus:border-amber-500 bg-white"
                  >
                    <option>Permanent</option>
                    <option>Seasonal / Perm</option>
                    <option>Hybrid</option>
                    <option>Executive Placement</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Compensation Details
                  </label>
                  <input
                    type="text"
                    value={newComp}
                    onChange={(e) => setNewComp(e.target.value)}
                    placeholder="e.g. Competitive + Housing"
                    className="w-full text-sm border border-gray-200 rounded-xl px-3 py-2 outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Image URL
                </label>
                <input
                  type="url"
                  value={newImg}
                  onChange={(e) => setNewImg(e.target.value)}
                  placeholder="https://images.unsplash.com/..."
                  className="w-full text-sm border border-gray-200 rounded-xl px-3 py-2 outline-none focus:border-amber-500"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setIsPostModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-gray-200 text-xs font-semibold text-gray-600 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gray-900 text-white text-xs font-semibold hover:bg-gray-800"
                >
                  <Check className="w-4 h-4 text-emerald-400" />
                  Post Position
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <AIResultModal
        isOpen={aiModalOpen}
        onClose={() => setAiModalOpen(false)}
        title="AI Career Growth Roadmap"
        response={aiResult}
        isLoading={aiLoading}
        applyLabel="Apply to Job Posting"
        onApply={() => {
          if (!newTitle.trim()) {
            setNewTitle("Senior Guest Relations Supervisor");
          }
          setIsPostModalOpen(true);
          toast.success("AI career roadmap applied to position posting form!");
        }}
      />

      <FloatingAiFab
        label="Ask AI Career Advisor"
        prompt="Map out a career progression path from Front Desk Agent to Hotel General Manager."
      />
    </div>
  );
}
