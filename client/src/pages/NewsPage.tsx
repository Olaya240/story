import { useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Calendar,
  Edit3,
  FolderOpen,
  TrendingUp,
  Megaphone,
  Sparkles,
  Plus,
  Trash2,
  X,
  Check,
  Search,
} from "lucide-react";
import { AIActionButton } from "@/components/ai/AIActionButton";
import { AIResultModal } from "@/components/ai/AIResultModal";
import { FloatingAiFab } from "@/components/ai/FloatingAiFab";
import { aiService } from "@/services/aiService";
import type { AgentResponse } from "@/types/ai";
import { toast } from "sonner";

/* ─── Design tokens (matches HTML Tailwind config) ────────────── */
const PRIMARY      = "#755b00";
const PRIMARY_CONT = "#c9a227";
const ON_PRIMARY   = "#ffffff";
const ON_PRIM_CONT = "#4b3a00";
const SECONDARY    = "#5d5f5f";
const ON_SURFACE   = "#191c1d";
const SURFACE      = "#f8f9fa";
const SURF_CONT    = "#edeeef";

const GLASS: React.CSSProperties = {
  background: "rgba(255,255,255,0.70)",
  backdropFilter: "blur(20px)",
  WebkitBackdropFilter: "blur(20px)",
  border: "1px solid rgba(255,255,255,0.40)",
  boxShadow: "0 8px 32px 0 rgba(0,0,0,0.04)",
};

interface Article {
  id: string;
  category: string;
  date: string;
  title: string;
  excerpt: string;
  author: string;
  image: string;
}

const INITIAL_ARTICLES: Article[] = [
  {
    id: "a1",
    category: "Culinary Arts",
    date: "October 22, 2024",
    title: "Michelin Aspirations: Our Fall Menu Evolution",
    excerpt:
      "Executive Chef Julian Marrs introduces our most ambitious seasonal menu to date, focusing on sustainable local provenance...",
    author: "Chef Julian Marrs",
    image:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuDZqGP9PH8-2JIhUqXcO5IdJeq6scpH9RmboYItlg68JA7GWoWYtDqZ-9PQprkqzJehqt4m7n5sjkhzXkeNxSYDFrEAsudEIN15UcvR0grzjEbYSa0Ww1KvsiD8lbL35Bs72o8g3tKC77wNLjD2xjXIFw8W85PkNqP1yOGmAIvOidtjXyGlxjcy85Aos4hmCF56hFRK0Dqy59KMc16ZxDNqAeJS_7nW1xAH8-990E4l4jvgb3AyGF9Vd7AAmqtE5NIDP6QKpXVEpV9k",
  },
  {
    id: "a2",
    category: "Tech Update",
    date: "October 21, 2024",
    title: "Omni-Connect 2.0 Integration Success",
    excerpt:
      "Phase one of the system overhaul is complete across EMEA. Early reports show a 15% increase in operational efficiency...",
    author: "Sara Chen, CTO Office",
    image:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuAadCS0Hv8vM36fyOLsZg3PF0rNl98MHn7aCUrB9pOvH6L8t-vxSGFZHel8jO-X2xFKfKavGJbOVVU46zPkQxJUddJtlT13Gi3ooi4jCCLg161bhojANmNq9_MeqNhoGVJal-0BGi5iRArDvC8SR3-6z3LONdjWXIprpY3HbvDWYsdZSYb5gb9FVTy5U1eCV4AbT6kpz08-86sK0t-TVBPGBbWKejP2_xfeGsddY5xlJLOq0_bnbGvRynm2Vl00uVCN3vWMdC_sCBKx",
  },
  {
    id: "a3",
    category: "Service Excellence",
    date: "October 20, 2024",
    title: "Quarterly Recognition: The Star Performers",
    excerpt:
      "Celebrating the individuals who went above and beyond to deliver exceptional guest experiences this autumn...",
    author: "Human Resources",
    image:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuAgFMZexAZd6n_Xjt28TU7OaILEo5FZUFn1xqdzaGFKKoU9Ew4U7MrskfxeZIqvW5RkdcVTMENPYQ7FzpT51OBvVb9fHPB1wPtvL5L5GNKeZxfrvvpFgOLAnPOBhsGOfjGa7x3yth3MD2PPqEbxzatCfSEO0zEIfQFpWTWxPFv0EWwcekUcOmQC-QO-iN-pihlClsupt1td2kR9m9PkQaBViYaMCiXwUR4euke8MO2aGa15YXvr1dMFAQpD7FTkSGbdjDZ6jo63n1dt",
  },
];

const TRENDING = [
  { tag: "#Sustainability", title: "Zero-Waste Initiatives in Spa",  stories: 24, reads: "1.2k" },
  { tag: "#Innovation",     title: "AI Concierge Beta Feedback",      stories: 18, reads: "940"  },
  { tag: "#Culture",        title: "Winter Gala Planning",            stories: 12, reads: "850"  },
];

const EVENTS = [
  { month: "Oct", day: "28", title: "Leadership Town Hall", sub: "Ballroom A & Streaming",  gold: true  },
  { month: "Nov", day: "05", title: "New Hires Welcome",    sub: "Staff Lounge • 10:00 AM", gold: false },
];

export default function NewsPage() {
  const [articles, setArticles] = useState<Article[]>(INITIAL_ARTICLES);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");

  // AI Modal
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [aiResult, setAiResult] = useState<AgentResponse | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  // Article CRUD Modal
  const [isArticleModalOpen, setIsArticleModalOpen] = useState(false);
  const [editingArticle, setEditingArticle] = useState<Article | null>(null);

  // Form inputs
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Service Excellence");
  const [author, setAuthor] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [image, setImage] = useState("");

  const categories = ["All", "Culinary Arts", "Tech Update", "Service Excellence", "Culture"];

  const filteredArticles = articles.filter((a) => {
    const matchesCat = selectedCategory === "All" || a.category === selectedCategory;
    const matchesSearch =
      a.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.excerpt.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.author.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const handleDraftAI = async () => {
    setAiLoading(true);
    setAiModalOpen(true);
    try {
      const resp = await aiService.chat(
        "Draft an internal announcement about Quarterly Service Excellence & Brand Expansion for a luxury hotel."
      );
      setAiResult(resp);
    } catch {
      setAiResult(null);
    } finally {
      setAiLoading(false);
    }
  };

  const openCreateModal = () => {
    setEditingArticle(null);
    setTitle("");
    setCategory("Service Excellence");
    setAuthor("Communications Team");
    setExcerpt("");
    setImage("https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=800&q=80");
    setIsArticleModalOpen(true);
  };

  const openEditModal = (art: Article) => {
    setEditingArticle(art);
    setTitle(art.title);
    setCategory(art.category);
    setAuthor(art.author);
    setExcerpt(art.excerpt);
    setImage(art.image);
    setIsArticleModalOpen(true);
  };

  const handleSaveArticle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !excerpt.trim()) {
      toast.error("Title and excerpt are required");
      return;
    }

    if (editingArticle) {
      setArticles((prev) =>
        prev.map((a) =>
          a.id === editingArticle.id ? { ...a, title, category, author, excerpt, image } : a
        )
      );
      toast.success(`Article "${title}" updated`);
    } else {
      const newArt: Article = {
        id: `a-${Date.now()}`,
        category,
        date: new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }),
        title,
        excerpt,
        author: author || "Internal Communications",
        image: image || "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=800&q=80",
      };
      setArticles((prev) => [newArt, ...prev]);
      toast.success(`Article "${title}" published`);
    }

    setIsArticleModalOpen(false);
  };

  const handleDeleteArticle = (id: string, artTitle: string) => {
    if (confirm(`Delete article "${artTitle}"?`)) {
      setArticles((prev) => prev.filter((a) => a.id !== id));
      toast.success(`Article deleted`);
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
            <Megaphone className="w-3.5 h-3.5" />
            Story Connect Press &amp; Internal News
          </div>
          <h1 className="text-3xl md:text-5xl font-extrabold text-white leading-tight">
            Connecting Our Global Hospitality Culture
          </h1>
          <p className="text-sm md:text-base text-gray-300">
            Insights, executive updates, and culinary milestones across all luxury properties.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              onClick={openCreateModal}
              className="flex items-center gap-2 px-5 py-3 rounded-xl bg-[#C9A227] hover:bg-[#B8921F] text-white font-bold text-xs shadow-md transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Publish Announcement
            </button>
            <AIActionButton
              label="AI Draft Announcement"
              feature="GENERATE_ANNOUNCEMENT"
              variant="outline"
              size="sm"
              onClick={handleDraftAI}
            />
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-gray-100 shadow-2xs">
        {/* Category Pills */}
        <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                selectedCategory === cat
                  ? "bg-gray-900 text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Search Box */}
        <div className="flex items-center gap-2 border border-gray-200 rounded-xl px-3 py-1.5 w-full md:w-72 bg-gray-50">
          <Search className="w-4 h-4 text-gray-400 shrink-0" />
          <input
            type="text"
            placeholder="Search news..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full text-xs bg-transparent outline-none text-gray-800"
          />
        </div>
      </div>

      {/* Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Main Feed */}
        <div className="lg:col-span-8 space-y-6">
          {filteredArticles.map((art) => (
            <article
              key={art.id}
              className="bg-white border border-gray-100 rounded-2xl p-6 shadow-2xs hover:shadow-md transition-all flex flex-col md:flex-row gap-6 relative group"
            >
              <img
                src={art.image}
                alt={art.title}
                className="w-full md:w-52 h-44 rounded-xl object-cover shrink-0"
              />
              <div className="flex-1 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-[#755b00] uppercase tracking-wider">
                    {art.category} • {art.date}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => openEditModal(art)}
                      className="p-1 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteArticle(art.id, art.title)}
                      className="p-1 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <h2 className="text-xl font-bold text-gray-900 group-hover:text-[#755b00] transition-colors">
                  {art.title}
                </h2>
                <p className="text-xs text-gray-600 leading-relaxed line-clamp-3">
                  {art.excerpt}
                </p>

                <div className="flex items-center justify-between pt-2 border-t border-gray-100 text-xs text-gray-400">
                  <span>By <strong className="text-gray-700">{art.author}</strong></span>
                  <span className="flex items-center gap-1 text-[#755b00] font-bold">
                    Read Story <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            </article>
          ))}
        </div>

        {/* Sidebar */}
        <aside className="lg:col-span-4 space-y-6">
          {/* Trending Topics */}
          <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-2xs space-y-4">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#C9A227]" />
              <h3 className="font-bold text-sm text-gray-900 uppercase tracking-wider">
                Trending Topics
              </h3>
            </div>
            <div className="space-y-3">
              {TRENDING.map((t) => (
                <div key={t.tag} className="border-b border-gray-100 pb-3 last:border-0">
                  <span className="text-xs font-bold text-[#755b00]">{t.tag}</span>
                  <p className="text-sm font-semibold text-gray-900 mt-0.5">{t.title}</p>
                  <span className="text-[11px] text-gray-400">{t.reads} reads</span>
                </div>
              ))}
            </div>
          </div>

          {/* Upcoming Events */}
          <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-2xs space-y-4">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#C9A227]" />
              <h3 className="font-bold text-sm text-gray-900 uppercase tracking-wider">
                Upcoming Events
              </h3>
            </div>
            <div className="space-y-3">
              {EVENTS.map((ev) => (
                <div key={ev.title} className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-amber-50 text-[#755b00] flex flex-col items-center justify-center font-bold text-xs">
                    <span>{ev.month}</span>
                    <span className="text-sm">{ev.day}</span>
                  </div>
                  <div>
                    <p className="text-xs font-bold text-gray-900">{ev.title}</p>
                    <p className="text-[11px] text-gray-400">{ev.sub}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>

      {/* Create / Edit Article Modal */}
      {isArticleModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="font-bold text-lg text-gray-900">
                {editingArticle ? "Edit Announcement" : "Publish Announcement"}
              </h3>
              <button
                onClick={() => setIsArticleModalOpen(false)}
                className="p-1 rounded-lg text-gray-400 hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveArticle} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Article Title
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Opening of New Rooftop Lounge"
                  className="w-full text-sm border border-gray-200 rounded-xl px-3 py-2 outline-none focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full text-sm border border-gray-200 rounded-xl px-3 py-2 outline-none focus:border-amber-500 bg-white"
                  >
                    {categories.filter((c) => c !== "All").map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Author / Department
                  </label>
                  <input
                    type="text"
                    value={author}
                    onChange={(e) => setAuthor(e.target.value)}
                    placeholder="e.g. Executive Office"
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
                  value={image}
                  onChange={(e) => setImage(e.target.value)}
                  placeholder="https://..."
                  className="w-full text-sm border border-gray-200 rounded-xl px-3 py-2 outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Content Excerpt / Summary
                </label>
                <textarea
                  rows={4}
                  required
                  value={excerpt}
                  onChange={(e) => setExcerpt(e.target.value)}
                  placeholder="Write the full announcement text or key summary..."
                  className="w-full text-sm border border-gray-200 rounded-xl px-3 py-2 outline-none focus:border-amber-500"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setIsArticleModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-gray-200 text-xs font-semibold text-gray-600 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gray-900 text-white text-xs font-semibold hover:bg-gray-800"
                >
                  <Check className="w-4 h-4 text-emerald-400" />
                  {editingArticle ? "Update Announcement" : "Publish Now"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <AIResultModal
        isOpen={aiModalOpen}
        onClose={() => setAiModalOpen(false)}
        title="AI Internal Announcement Draft"
        response={aiResult}
        isLoading={aiLoading}
        applyLabel="Apply to Form"
        onApply={(text) => {
          if (!title.trim()) {
            setTitle("Quarterly Service Excellence & Brand Expansion");
          }
          setExcerpt(text);
          setIsArticleModalOpen(true);
          toast.success("AI draft applied to announcement form!");
        }}
      />

      <FloatingAiFab
        label="Ask AI about News"
        prompt="Draft an internal press release or announcement about our guest satisfaction milestones."
      />
    </div>
  );
}
