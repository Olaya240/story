import { useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Clock3,
  Lightbulb,
  Search,
  Star,
  Sparkles,
  BookOpen,
  Plus,
  Trash2,
  X,
  Check,
} from "lucide-react";
import { AIActionButton } from "@/components/ai/AIActionButton";
import { AIResultModal } from "@/components/ai/AIResultModal";
import { FloatingAiFab } from "@/components/ai/FloatingAiFab";
import { aiService } from "@/services/aiService";
import type { AgentResponse } from "@/types/ai";
import { toast } from "sonner";

interface Course {
  id: string;
  title: string;
  category: string;
  duration: string;
  rating: number;
  level: string;
  image: string;
  description: string;
}

const INITIAL_COURSES: Course[] = [
  {
    id: "c1",
    title: "Wine Pairing Excellence: The Rare Vintages",
    category: "Culinary & Fine Dining",
    duration: "4h 30m",
    rating: 4.9,
    level: "Masterclass",
    image: "https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?auto=format&fit=crop&w=1000&q=80",
    description: "Navigate the complexities of ultra-premium wine service for VIP guests.",
  },
  {
    id: "c2",
    title: "The Psychology of Discretion",
    category: "Guest Relations & VIP Protocol",
    duration: "2h 15m",
    rating: 4.8,
    level: "Advanced",
    image: "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=800&q=80",
    description: "Understanding the unspoken boundaries of elite guest interactions and privacy management.",
  },
  {
    id: "c3",
    title: "Art of the Concierge",
    category: "Concierge Operations",
    duration: "3h 45m",
    rating: 4.9,
    level: "Certificate",
    image: "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=800&q=80",
    description: "Historical foundations and modern applications of world-class concierge service.",
  },
  {
    id: "c4",
    title: "Luxury Hotel P&L Management",
    category: "Leadership & Strategy",
    duration: "6h 00m",
    rating: 4.7,
    level: "Executive",
    image: "https://images.unsplash.com/photo-1551836022-d5d88e9218df?auto=format&fit=crop&w=800&q=80",
    description: "Financial management principles tailored specifically to 5-star hotel properties.",
  },
];

export default function TrainingPage() {
  const [courses, setCourses] = useState<Course[]>(INITIAL_COURSES);
  const [filter, setFilter] = useState("All Subjects");
  const [enrolled, setEnrolled] = useState<Record<string, boolean>>({});
  const [searchQuery, setSearchQuery] = useState("");

  // AI Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [modalTitle, setModalTitle] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState<AgentResponse | null>(null);

  // Add Course Modal
  const [isAddCourseModalOpen, setIsAddCourseModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newCategory, setNewCategory] = useState("Guest Relations & VIP Protocol");
  const [newDuration, setNewDuration] = useState("3h 00m");
  const [newLevel, setNewLevel] = useState("Intermediate");
  const [newDescription, setNewDescription] = useState("");
  const [newImage, setNewImage] = useState("");

  const categories = [
    "All Subjects",
    "Culinary & Fine Dining",
    "Guest Relations & VIP Protocol",
    "Concierge Operations",
    "Leadership & Strategy",
  ];

  const filteredCourses = courses.filter((c) => {
    const matchesCat = filter === "All Subjects" || c.category === filter;
    const matchesSearch =
      c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const toggleEnroll = (id: string, title: string) => {
    const nextState = !enrolled[id];
    setEnrolled((prev) => ({ ...prev, [id]: nextState }));
    if (nextState) {
      toast.success(`Enrolled in "${title}"!`);
    } else {
      toast.info(`Unenrolled from "${title}".`);
    }
  };

  const handleRecommendCourse = async () => {
    setModalTitle("AI Course Recommendation");
    setModalOpen(true);
    setAiLoading(true);
    setAiResult(null);

    try {
      const res = await aiService.chat(
        "Recommend the next training courses for a Senior Concierge looking to advance to Front Desk & Operations Manager."
      );
      setAiResult(res);
    } catch {
      setAiResult({
        agent: "TrainingRecommendationAgent",
        intent: "TRAINING_RECOMMENDATION",
        confidence: 0.95,
        sources: [],
        answer:
          "Based on your progress in **Concierge Excellence**, here are your top recommended next courses:\n\n" +
          "1. **Advanced VIP Protocol & Crisis Management** (4h 30m • Masterclass)\n" +
          "2. **Luxury P&L & Hotel Operations Fundamentals** (6h 00m • Certificate)\n" +
          "3. **Cross-Departmental Guest Communication** (3h 15m • Advanced)",
      });
    } finally {
      setAiLoading(false);
    }
  };

  const handleCreateCourse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newDescription.trim()) {
      toast.error("Course title and description are required");
      return;
    }

    const created: Course = {
      id: `c-${Date.now()}`,
      title: newTitle,
      category: newCategory,
      duration: newDuration,
      rating: 5.0,
      level: newLevel,
      image:
        newImage ||
        "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=800&q=80",
      description: newDescription,
    };

    setCourses((prev) => [created, ...prev]);
    toast.success(`Course "${newTitle}" created successfully`);
    setIsAddCourseModalOpen(false);
    setNewTitle("");
    setNewDescription("");
  };

  const handleDeleteCourse = (id: string, courseTitle: string) => {
    if (confirm(`Remove course "${courseTitle}"?`)) {
      setCourses((prev) => prev.filter((c) => c.id !== id));
      toast.success("Course deleted");
    }
  };

  return (
    <div className="max-w-[1280px] mx-auto space-y-8 pb-12">
      {/* Hero Banner */}
      <div className="bg-white rounded-3xl p-8 sm:p-10 border border-gray-100 shadow-xs relative overflow-hidden">
        <div className="max-w-2xl space-y-4">
          <span className="inline-block px-3 py-1 rounded-full bg-[#FAF5E6] text-[#8B7319] text-[10px] font-bold uppercase tracking-widest border border-[#F0E4C3]">
            ACADEMY STATUS: PLATINUM
          </span>
          <h1 className="text-3xl sm:text-5xl font-bold text-gray-900 leading-tight">
            Master the Art of <br />
            <span className="text-[#C9A227] italic font-serif">Exceptional Service</span>
          </h1>
          <p className="text-sm text-gray-500 leading-relaxed pt-1">
            Elevate your hospitality career with luxury training masterclasses and certifications.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-4">
            <button
              onClick={() => setIsAddCourseModalOpen(true)}
              className="flex items-center gap-2 px-5 py-3 rounded-full bg-[#6B5B1E] hover:bg-[#5A4B17] text-white text-xs font-bold transition-all shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Create Training Course
            </button>
            <AIActionButton
              label="AI Recommend Courses"
              feature="RECOMMEND_COURSE"
              variant="outline"
              size="sm"
              onClick={handleRecommendCourse}
            />
          </div>
        </div>
      </div>

      {/* Filter and Search */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-gray-100 shadow-2xs">
        <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setFilter(cat)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                filter === cat
                  ? "bg-gray-900 text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 border border-gray-200 rounded-xl px-3 py-1.5 w-full md:w-72 bg-gray-50">
          <Search className="w-4 h-4 text-gray-400 shrink-0" />
          <input
            type="text"
            placeholder="Search courses..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full text-xs bg-transparent outline-none text-gray-800"
          />
        </div>
      </div>

      {/* Course Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredCourses.map((c) => {
          const isEnrolled = !!enrolled[c.id];
          return (
            <div
              key={c.id}
              className="bg-white rounded-3xl border border-gray-100 shadow-xs overflow-hidden flex flex-col justify-between hover:shadow-md transition-shadow relative group"
            >
              <div>
                <div className="h-48 relative overflow-hidden">
                  <img
                    src={c.image}
                    alt={c.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute top-3 right-3 flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-md bg-black/60 backdrop-blur-xs text-white text-[10px] font-bold uppercase tracking-wider">
                      {c.level}
                    </span>
                    <button
                      onClick={() => handleDeleteCourse(c.id, c.title)}
                      className="p-1.5 rounded-md bg-white/80 text-gray-600 hover:text-red-600 hover:bg-white transition-colors"
                      title="Delete Course"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="p-6 space-y-3">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#755b00]">
                    {c.category}
                  </span>
                  <h3 className="text-lg font-bold text-gray-900 leading-snug">{c.title}</h3>
                  <p className="text-xs text-gray-500 leading-relaxed line-clamp-3">
                    {c.description}
                  </p>
                </div>
              </div>

              <div className="p-6 pt-0 space-y-4">
                <div className="flex items-center justify-between text-xs text-gray-400 border-t border-gray-100 pt-4">
                  <span className="flex items-center gap-1">
                    <Clock3 className="w-3.5 h-3.5 text-[#C9A227]" /> {c.duration}
                  </span>
                  <span className="flex items-center gap-1">
                    <Star className="w-3.5 h-3.5 text-[#C9A227] fill-[#C9A227]" /> {c.rating}
                  </span>
                </div>

                <button
                  onClick={() => toggleEnroll(c.id, c.title)}
                  className={`w-full py-2.5 rounded-xl font-bold text-xs transition-all cursor-pointer flex items-center justify-center gap-2 ${
                    isEnrolled
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      : "bg-gray-900 text-white hover:bg-gray-800"
                  }`}
                >
                  {isEnrolled ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      Enrolled &amp; In Progress
                    </>
                  ) : (
                    "Enroll in Course"
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Course Modal */}
      {isAddCourseModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="font-bold text-lg text-gray-900">Create Training Course</h3>
              <button
                onClick={() => setIsAddCourseModalOpen(false)}
                className="p-1 rounded-lg text-gray-400 hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateCourse} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Course Title
                </label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Fine Dining & Champagne Etiquette"
                  className="w-full text-sm border border-gray-200 rounded-xl px-3 py-2 outline-none focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Category
                  </label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="w-full text-sm border border-gray-200 rounded-xl px-3 py-2 outline-none focus:border-amber-500 bg-white"
                  >
                    {categories.filter((cat) => cat !== "All Subjects").map((cat) => (
                      <option key={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Duration &amp; Level
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newDuration}
                      onChange={(e) => setNewDuration(e.target.value)}
                      placeholder="3h 00m"
                      className="w-1/2 text-sm border border-gray-200 rounded-xl px-3 py-2 outline-none focus:border-amber-500"
                    />
                    <select
                      value={newLevel}
                      onChange={(e) => setNewLevel(e.target.value)}
                      className="w-1/2 text-sm border border-gray-200 rounded-xl px-3 py-2 outline-none focus:border-amber-500 bg-white"
                    >
                      <option>Beginner</option>
                      <option>Intermediate</option>
                      <option>Advanced</option>
                      <option>Masterclass</option>
                      <option>Executive</option>
                    </select>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Image URL
                </label>
                <input
                  type="url"
                  value={newImage}
                  onChange={(e) => setNewImage(e.target.value)}
                  placeholder="https://images.unsplash.com/..."
                  className="w-full text-sm border border-gray-200 rounded-xl px-3 py-2 outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Course Description
                </label>
                <textarea
                  rows={3}
                  required
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="Describe learning objectives and key takeaways..."
                  className="w-full text-sm border border-gray-200 rounded-xl px-3 py-2 outline-none focus:border-amber-500"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setIsAddCourseModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-gray-200 text-xs font-semibold text-gray-600 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gray-900 text-white text-xs font-semibold hover:bg-gray-800"
                >
                  <Check className="w-4 h-4 text-emerald-400" />
                  Save &amp; Publish Course
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <AIResultModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={modalTitle}
        response={aiResult}
        isLoading={aiLoading}
        applyLabel="Use as Course Draft"
        onApply={(text) => {
          if (!newTitle.trim()) {
            setNewTitle("AI Recommended Mastery Course");
          }
          setNewDescription(text);
          setIsAddCourseModalOpen(true);
          toast.success("AI course recommendation applied to course creation form!");
        }}
      />

      <FloatingAiFab
        label="Ask AI Training Concierge"
        prompt="Suggest high-impact training courses for Front Desk & Guest Relations team members."
      />
    </div>
  );
}
