import { useState } from "react";
import {
  Award,
  Heart,
  ShieldCheck,
  Star,
  Utensils,
  Lightbulb,
  Trophy,
  Sparkles,
  Plus,
  Trash2,
  Edit3,
} from "lucide-react";
import { aiService } from "@/services/aiService";
import { AIActionButton } from "@/components/ai/AIActionButton";
import { FloatingAiFab } from "@/components/ai/FloatingAiFab";
import { toast } from "sonner";

/* ─── Data ─────────────────────────────────────────────────────── */
const CATEGORIES = ["All Awards", "Excellence", "Integrity", "Hospitality", "Innovation"];

interface RecognitionItem {
  id: string;
  name: string;
  title: string;
  avatar: string;
  category: string;
  categoryIcon: React.ElementType;
  badge: string;
  badgeColor: string;
  message: string;
  recognizedBy: string;
  likes: number;
}

const INITIAL_RECOGNITIONS: RecognitionItem[] = [
  {
    id: "r1",
    name: "Elena Rossi",
    title: "FRONT OFFICE MANAGER",
    avatar: "https://i.pravatar.cc/80?img=47",
    category: "Excellence",
    categoryIcon: Star,
    badge: "EXCELLENCE",
    badgeColor: "text-[#C9A227] bg-[#FAF5E6] border-[#F0E4C3]",
    message:
      '"Elena went above and beyond to curate a personalized itinerary for our VIP guests, ensuring every touchpoint exceeded their expectations."',
    recognizedBy: "Marcus V.",
    likes: 24,
  },
  {
    id: "r2",
    name: "Chef Julian",
    title: "EXECUTIVE SOUS CHEF",
    avatar: "https://i.pravatar.cc/80?img=12",
    category: "Hospitality",
    categoryIcon: Utensils,
    badge: "HOSPITALITY",
    badgeColor: "text-[#2D7A4E] bg-[#EDF7F1] border-[#C5E8D4]",
    message:
      '"His leadership during the gala dinner was flawless. Julian maintained total composure and delivered perfection."',
    recognizedBy: "Sarah L.",
    likes: 8,
  },
  {
    id: "r3",
    name: "Sofia Chen",
    title: "DIRECTOR OF GUEST EXPERIENCE",
    avatar: "https://i.pravatar.cc/80?img=5",
    category: "Integrity",
    categoryIcon: ShieldCheck,
    badge: "INTEGRITY",
    badgeColor: "text-[#1A56A4] bg-[#EBF3FB] border-[#BDD8F4]",
    message:
      '"Sofia handled a difficult guest situation with absolute grace and honesty, upholding our core values perfectly."',
    recognizedBy: "James T.",
    likes: 42,
  },
  {
    id: "r4",
    name: "Lucas Meyer",
    title: "FACILITY OPERATIONS",
    avatar: "https://i.pravatar.cc/80?img=33",
    category: "Innovation",
    categoryIcon: Lightbulb,
    badge: "INNOVATION",
    badgeColor: "text-[#7B3FBE] bg-[#F5EDFC] border-[#D9C0F5]",
    message:
      '"Implemented a new smart lighting system that reduced energy costs by 15% without compromising ambiance."',
    recognizedBy: "David R.",
    likes: 31,
  },
];

const LEADERBOARD = [
  { name: "Sofia Chen", dept: "Guest Experience", points: 2450, avatar: "https://i.pravatar.cc/60?img=5", rank: 1 },
  { name: "Lucas Meyer", dept: "Operations", points: 1820, avatar: "https://i.pravatar.cc/60?img=33", rank: 2 },
  { name: "Elena Rossi", dept: "Front Office", points: 1640, avatar: "https://i.pravatar.cc/60?img=47", rank: 3 },
];

function getBadgeConfig(cat: string) {
  switch (cat) {
    case "Excellence":
      return { Icon: Star, badge: "EXCELLENCE", badgeColor: "text-[#C9A227] bg-[#FAF5E6] border-[#F0E4C3]" };
    case "Hospitality":
      return { Icon: Utensils, badge: "HOSPITALITY", badgeColor: "text-[#2D7A4E] bg-[#EDF7F1] border-[#C5E8D4]" };
    case "Integrity":
      return { Icon: ShieldCheck, badge: "INTEGRITY", badgeColor: "text-[#1A56A4] bg-[#EBF3FB] border-[#BDD8F4]" };
    case "Innovation":
    default:
      return { Icon: Lightbulb, badge: "INNOVATION", badgeColor: "text-[#7B3FBE] bg-[#F5EDFC] border-[#D9C0F5]" };
  }
}

export default function RecognitionPage() {
  const [recognitions, setRecognitions] = useState<RecognitionItem[]>(INITIAL_RECOGNITIONS);
  const [selectedCategory, setSelectedCategory] = useState("All Awards");
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Modal fields
  const [toName, setToName] = useState("");
  const [category, setCategory] = useState("Excellence");
  const [message, setMessage] = useState("");
  const [aiLoading, setAiLoading] = useState(false);

  const filteredRecognitions = recognitions.filter(
    (r) => selectedCategory === "All Awards" || r.category === selectedCategory
  );

  const handleGenerateAI = async () => {
    setAiLoading(true);
    const recipientName = toName.trim() || "Colleague";
    const prompt = `Generate a short 2-sentence luxury hotel appreciation message for ${recipientName} recognizing their outstanding ${category}.`;

    try {
      const res = await aiService.chat(prompt);
      setMessage(res.answer.replace(/"/g, ""));
    } catch {
      setMessage(
        `"${recipientName} demonstrated extraordinary ${category.toLowerCase()} and dedication during our peak operations, setting a benchmark for service excellence."`
      );
    } finally {
      setAiLoading(false);
    }
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!toName.trim() || !message.trim()) {
      toast.error("Recipient name and message are required");
      return;
    }

    const badgeInfo = getBadgeConfig(category);
    const newRec: RecognitionItem = {
      id: `r-${Date.now()}`,
      name: toName,
      title: "TEAM MEMBER",
      avatar: `https://i.pravatar.cc/80?img=${Math.floor(Math.random() * 50) + 1}`,
      category,
      categoryIcon: badgeInfo.Icon,
      badge: badgeInfo.badge,
      badgeColor: badgeInfo.badgeColor,
      message: message.startsWith('"') ? message : `"${message}"`,
      recognizedBy: "You (Executive)",
      likes: 1,
    };

    setRecognitions((prev) => [newRec, ...prev]);
    toast.success(`Recognition submitted for ${toName}!`);
    setIsModalOpen(false);
    setToName("");
    setMessage("");
  };

  const handleDelete = (id: string, name: string) => {
    if (confirm(`Remove recognition for ${name}?`)) {
      setRecognitions((prev) => prev.filter((r) => r.id !== id));
      toast.success("Recognition deleted");
    }
  };

  return (
    <div className="max-w-[1280px] mx-auto space-y-10 pb-16">
      {/* Hero Header */}
      <div
        className="relative overflow-hidden rounded-3xl p-8 md:p-12 border shadow-lg"
        style={{
          background: "linear-gradient(135deg, #1c1917 0%, #292524 50%, #44403c 100%)",
          borderColor: "rgba(201,162,39,0.3)",
        }}
      >
        <div className="relative z-10 max-w-2xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#C9A227]/20 border border-[#C9A227]/40 text-[#F59E0B] text-xs font-bold uppercase tracking-wider">
            <Award className="w-3.5 h-3.5" />
            Culture &amp; Peer Recognitions
          </div>
          <h1 className="text-3xl md:text-5xl font-extrabold text-white leading-tight">
            Celebrating Excellence Every Day
          </h1>
          <p className="text-sm md:text-base text-gray-300">
            Acknowledge team members who embody five-star hospitality standards and core values.
          </p>

          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-2 px-5 py-3 rounded-xl bg-[#C9A227] hover:bg-[#B8921F] text-white font-bold text-xs shadow-md transition-all cursor-pointer mt-2"
          >
            <Plus className="w-4 h-4" />
            Give Recognition
          </button>
        </div>
      </div>

      {/* Category Pills Filter */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 border-b border-gray-100">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
              selectedCategory === cat
                ? "bg-gray-900 text-white shadow-xs"
                : "bg-white text-gray-600 hover:bg-gray-100 border border-gray-200"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Recognitions feed */}
        <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredRecognitions.map((rec) => {
            const Icon = rec.categoryIcon;
            return (
              <div
                key={rec.id}
                className="bg-white rounded-3xl border border-gray-100 shadow-xs p-6 space-y-4 hover:shadow-md transition-shadow relative group"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <img
                      src={rec.avatar}
                      alt={rec.name}
                      className="w-12 h-12 rounded-full object-cover border-2 border-gray-100"
                    />
                    <div>
                      <p className="text-sm font-bold text-gray-900">{rec.name}</p>
                      <p className="text-[10px] font-semibold text-gray-400 tracking-widest uppercase">
                        {rec.title}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleDelete(rec.id, rec.name)}
                      className="p-1 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                      title="Delete recognition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest border ${rec.badgeColor}`}
                >
                  <Icon className="w-3 h-3" />
                  {rec.badge}
                </span>

                <p className="text-xs text-gray-600 leading-relaxed italic">{rec.message}</p>

                <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                  <p className="text-xs text-gray-400">By {rec.recognizedBy}</p>
                  <span className="flex items-center gap-1 text-xs font-semibold text-rose-500">
                    <Heart className="w-4 h-4 fill-rose-500" />
                    {rec.likes}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Sidebar Leaderboard */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="bg-white rounded-3xl border border-gray-100 p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div className="flex items-center gap-2">
                <Trophy className="w-4 h-4 text-[#C9A227]" />
                <h3 className="font-bold text-sm text-gray-900 uppercase tracking-wider">
                  Top Recognized Leaders
                </h3>
              </div>
            </div>

            <div className="space-y-4">
              {LEADERBOARD.map((lb) => (
                <div key={lb.name} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-bold text-gray-400 w-4">#{lb.rank}</span>
                    <img
                      src={lb.avatar}
                      alt={lb.name}
                      className="w-10 h-10 rounded-full object-cover border border-gray-100"
                    />
                    <div>
                      <p className="text-xs font-bold text-gray-900">{lb.name}</p>
                      <p className="text-[10px] text-gray-400">{lb.dept}</p>
                    </div>
                  </div>
                  <span className="text-xs font-extrabold text-[#755b00] bg-amber-50 px-2.5 py-1 rounded-full">
                    {lb.points} pts
                  </span>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>

      {/* Give Recognition Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-8 space-y-5 animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#FAF5E6] flex items-center justify-center">
                  <Award className="w-5 h-5 text-[#C9A227]" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-gray-900">Give Recognition</h2>
                  <p className="text-xs text-gray-400">Celebrate a colleague's excellence</p>
                </div>
              </div>
              <AIActionButton
                label="AI Draft"
                feature="GENERATE_RECOGNITION"
                onClick={handleGenerateAI}
                isLoading={aiLoading}
                variant="secondary"
                size="sm"
                icon={Sparkles}
              />
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Recipient Name
                </label>
                <input
                  type="text"
                  required
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#C9A227]/30"
                  placeholder="e.g. Marc Dubois"
                  value={toName}
                  onChange={(e) => setToName(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Award Category
                </label>
                <select
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#C9A227]/30 bg-white"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  {["Excellence", "Integrity", "Hospitality", "Innovation"].map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Appreciation Message
                </label>
                <textarea
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#C9A227]/30 resize-none"
                  rows={4}
                  required
                  placeholder="Write message or click 'AI Draft'..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 py-2.5 rounded-xl border border-gray-200 text-xs font-semibold text-gray-600 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-gray-900 text-white text-xs font-bold hover:bg-gray-800"
                >
                  Submit Award
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <FloatingAiFab
        label="Ask AI Culture Assistant"
        prompt="Suggest creative ways to recognize hotel team members for outstanding service recovery."
      />
    </div>
  );
}
