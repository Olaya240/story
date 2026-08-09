import React, { useState, useEffect } from "react";
import { Search, X, User, Newspaper, GraduationCap, Award, ClipboardCheck, ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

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
    if (!query.trim()) {
      setResults({ employees: [], news: [], courses: [], recognitions: [], surveys: [] });
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
        if (res.ok) {
          const data = await res.json();
          setResults(data);
        }
      } catch {
        // fallback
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

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-150">
      <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[80vh]">
        {/* Search Bar */}
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center gap-3">
          <Search className="w-5 h-5 text-amber-500" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Global search employees, courses, news, surveys..."
            className="flex-1 bg-transparent text-base focus:outline-none dark:text-white"
          />
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Results List */}
        <div className="p-4 overflow-y-auto space-y-6 flex-1 text-sm">
          {loading && <div className="text-center py-6 text-slate-500 text-xs">Searching Story Connect repository...</div>}

          {!loading && !query && (
            <div className="text-center py-8 text-slate-400 text-xs">
              Type to search across Employees, Training Courses, Internal News, Recognitions, and Surveys.
            </div>
          )}

          {!loading && query && (
            <>
              {results.employees.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-amber-500" /> Employees ({results.employees.length})
                  </h4>
                  <div className="space-y-1">
                    {results.employees.map((emp) => (
                      <div
                        key={emp.id}
                        onClick={() => handleSelect(`/app/employees/${emp.id}`)}
                        className="p-2.5 rounded-xl hover:bg-amber-50 dark:hover:bg-slate-800 cursor-pointer flex items-center justify-between transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <img src={emp.avatar} alt={emp.name} className="w-8 h-8 rounded-full object-cover" />
                          <div>
                            <p className="font-semibold text-slate-900 dark:text-white">{emp.name}</p>
                            <p className="text-xs text-slate-500">{emp.title} • {emp.department}</p>
                          </div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-slate-400" />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {results.courses.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <GraduationCap className="w-3.5 h-3.5 text-amber-500" /> Training Courses ({results.courses.length})
                  </h4>
                  <div className="space-y-1">
                    {results.courses.map((course) => (
                      <div
                        key={course.id}
                        onClick={() => handleSelect("/app/training")}
                        className="p-2.5 rounded-xl hover:bg-amber-50 dark:hover:bg-slate-800 cursor-pointer flex items-center justify-between transition-colors"
                      >
                        <div>
                          <p className="font-semibold text-slate-900 dark:text-white">{course.title}</p>
                          <p className="text-xs text-slate-500">{course.category} • {course.duration}</p>
                        </div>
                        <ArrowRight className="w-4 h-4 text-slate-400" />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {results.news.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <Newspaper className="w-3.5 h-3.5 text-amber-500" /> Company News ({results.news.length})
                  </h4>
                  <div className="space-y-1">
                    {results.news.map((item) => (
                      <div
                        key={item.id}
                        onClick={() => handleSelect("/app/news")}
                        className="p-2.5 rounded-xl hover:bg-amber-50 dark:hover:bg-slate-800 cursor-pointer flex items-center justify-between transition-colors"
                      >
                        <div>
                          <p className="font-semibold text-slate-900 dark:text-white">{item.title}</p>
                          <p className="text-xs text-slate-500">{item.category} • {item.excerpt.slice(0, 50)}...</p>
                        </div>
                        <ArrowRight className="w-4 h-4 text-slate-400" />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
