import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { Search, X, User, Newspaper, GraduationCap, ArrowRight, Sparkles, Command } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { api } from "@/services/api";

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const QUICK_SEARCH_SUGGESTIONS = [
  "Front Desk Team",
  "Leave Policy",
  "VIP Concierge Protocol",
  "Service Excellence Week",
];

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({ isOpen, onClose }) => {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<{
    employees: any[];
    news: any[];
    courses: any[];
    recognitions: any[];
    surveys: any[];
  }>({ employees: [], news: [], courses: [], recognitions: [], surveys: [] });
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!query.trim()) {
      setResults({ employees: [], news: [], courses: [], recognitions: [], surveys: [] });
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await api.get(`/search?q=${encodeURIComponent(query)}`);
        if (res.data) {
          setResults(res.data);
        }
      } catch {
        // fallback gracefully
      } finally {
        setLoading(false);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [query]);

  if (!isOpen) return null;

  const handleSelect = (path: string) => {
    navigate(path);
    onClose();
  };

  const hasResults =
    results.employees.length > 0 ||
    results.courses.length > 0 ||
    results.news.length > 0;

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-start justify-center pt-16 sm:pt-24 bg-black/45 backdrop-blur-md p-4 animate-in fade-in duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="global-search-title"
    >
      <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-stone-200/90 overflow-hidden flex flex-col max-h-[82vh] transition-all">
        {/* Top Gold Accent Bar */}
        <div className="h-1 bg-gradient-to-r from-[#C9A227] via-[#E5BE44] to-[#8B7319] shrink-0" />

        {/* Search Input Bar */}
        <div className="px-5 py-4 bg-stone-50/80 border-b border-stone-200/80 flex items-center gap-3.5 shrink-0 focus-within:bg-white focus-within:ring-2 focus-within:ring-[#C9A227]/20 transition-all">
          <div className="w-8 h-8 rounded-xl bg-[#C9A227]/15 border border-[#C9A227]/30 flex items-center justify-center shrink-0">
            <Search className="w-4 h-4 text-[#C9A227]" />
          </div>
          <input
            id="global-search-title"
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Global search employees, courses, news, surveys..."
            className="flex-1 bg-transparent text-sm sm:text-base text-stone-900 placeholder:text-stone-400 focus:outline-none font-medium leading-relaxed"
          />
          <div className="flex items-center gap-2">
            <kbd className="hidden sm:inline-flex items-center px-2 py-0.5 text-[10px] font-bold text-stone-400 bg-stone-200/60 rounded-md border border-stone-300/60 font-mono">
              ESC
            </kbd>
            <button
              onClick={onClose}
              className="p-1.5 text-stone-400 hover:text-stone-800 hover:bg-stone-200/50 rounded-xl transition-all"
              title="Close search"
              aria-label="Close search"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Results / Suggestions Container */}
        <div className="p-5 overflow-y-auto space-y-6 flex-1 text-sm bg-[#FCFCFB] scrollbar-none">
          {loading && (
            <div className="text-center py-10 space-y-2">
              <div className="w-8 h-8 rounded-xl bg-[#C9A227]/15 border border-[#C9A227]/30 flex items-center justify-center mx-auto text-[#C9A227] animate-spin">
                <Sparkles className="w-4 h-4" />
              </div>
              <p className="text-xs font-semibold text-stone-500">Searching Story Connect repository...</p>
            </div>
          )}

          {!loading && !query && (
            <div className="py-8 text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-[#FAF5E6] border border-[#E8DAB5] flex items-center justify-center mx-auto text-[#C9A227] shadow-2xs">
                <Sparkles className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-stone-900">Search Story Connect</h3>
                <p className="text-xs text-stone-500 mt-1 max-w-md mx-auto leading-relaxed">
                  Type to search across Employees, Training Courses, Internal News, Recognitions, and Surveys.
                </p>
              </div>

              {/* Quick Suggestions Chips */}
              <div className="pt-2 max-w-md mx-auto">
                <p className="text-[10px] font-bold text-stone-400 uppercase tracking-wider mb-2">
                  Popular Searches:
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {QUICK_SEARCH_SUGGESTIONS.map((s) => (
                    <button
                      key={s}
                      onClick={() => setQuery(s)}
                      className="px-3 py-1.5 rounded-xl border border-stone-200/80 bg-white hover:bg-[#FAF8F0] hover:border-[#C9A227]/60 text-xs font-medium text-stone-700 transition-all shadow-2xs"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {!loading && query && (
            <>
              {!hasResults ? (
                <div className="py-12 text-center text-stone-500 text-xs">
                  No matching items found for <span className="font-semibold text-stone-800">"{query}"</span>.
                </div>
              ) : (
                <>
                  {/* Employees Results */}
                  {results.employees.length > 0 && (
                    <div>
                      <h4 className="text-xs font-bold text-stone-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-[#C9A227]" /> Employees ({results.employees.length})
                      </h4>
                      <div className="space-y-1">
                        {results.employees.map((emp) => (
                          <div
                            key={emp.id}
                            onClick={() => handleSelect(`/app/employees/${emp.id}`)}
                            className="p-3 rounded-2xl bg-white hover:bg-[#FAF8F0] border border-stone-100 hover:border-[#C9A227]/40 cursor-pointer flex items-center justify-between transition-all group shadow-2xs"
                          >
                            <div className="flex items-center gap-3">
                              <img src={emp.avatar} alt={emp.name} className="w-9 h-9 rounded-xl object-cover border border-stone-200/80" />
                              <div>
                                <p className="font-bold text-stone-900 group-hover:text-[#8B7319] transition-colors">{emp.name}</p>
                                <p className="text-xs text-stone-500 font-medium">{emp.title} • {emp.department}</p>
                              </div>
                            </div>
                            <ArrowRight className="w-4 h-4 text-stone-400 group-hover:text-[#C9A227] group-hover:translate-x-1 transition-all" />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Courses Results */}
                  {results.courses.length > 0 && (
                    <div>
                      <h4 className="text-xs font-bold text-stone-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                        <GraduationCap className="w-3.5 h-3.5 text-[#C9A227]" /> Training Courses ({results.courses.length})
                      </h4>
                      <div className="space-y-1">
                        {results.courses.map((course) => (
                          <div
                            key={course.id}
                            onClick={() => handleSelect("/app/training")}
                            className="p-3 rounded-2xl bg-white hover:bg-[#FAF8F0] border border-stone-100 hover:border-[#C9A227]/40 cursor-pointer flex items-center justify-between transition-all group shadow-2xs"
                          >
                            <div>
                              <p className="font-bold text-stone-900 group-hover:text-[#8B7319] transition-colors">{course.title}</p>
                              <p className="text-xs text-stone-500 font-medium">{course.category} • {course.duration}</p>
                            </div>
                            <ArrowRight className="w-4 h-4 text-stone-400 group-hover:text-[#C9A227] group-hover:translate-x-1 transition-all" />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* News Results */}
                  {results.news.length > 0 && (
                    <div>
                      <h4 className="text-xs font-bold text-stone-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                        <Newspaper className="w-3.5 h-3.5 text-[#C9A227]" /> Company News ({results.news.length})
                      </h4>
                      <div className="space-y-1">
                        {results.news.map((item) => (
                          <div
                            key={item.id}
                            onClick={() => handleSelect("/app/news")}
                            className="p-3 rounded-2xl bg-white hover:bg-[#FAF8F0] border border-stone-100 hover:border-[#C9A227]/40 cursor-pointer flex items-center justify-between transition-all group shadow-2xs"
                          >
                            <div>
                              <p className="font-bold text-stone-900 group-hover:text-[#8B7319] transition-colors">{item.title}</p>
                              <p className="text-xs text-stone-500 font-medium">{item.category} • {item.excerpt?.slice(0, 60)}...</p>
                            </div>
                            <ArrowRight className="w-4 h-4 text-stone-400 group-hover:text-[#C9A227] group-hover:translate-x-1 transition-all" />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};

