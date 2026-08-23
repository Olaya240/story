import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Download,
  Edit3,
  Filter,
  Lock,
  Search,
  Star,
  Trash2,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { api, fetcher } from "@/services/api";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState, PageLoadingState } from "@/components/ui/State";
import { PageShell } from "@/components/ui/PageShell";
import { EditSurveyModal } from "@/components/surveys/EditSurveyModal";
import { DeleteSurveyModal } from "@/components/surveys/DeleteSurveyModal";
import { SurveyAnalyticsCharts, type SurveyAnalyticsData } from "@/components/surveys/SurveyAnalyticsCharts";

type Question = {
  id: string;
  prompt: string;
  type: string;
  options: string[];
};

type Survey = {
  id: string;
  title: string;
  description?: string;
  status: string;
  anonymous: boolean;
  targetDepartment?: string | null;
  closesAt: string;
  createdAt: string;
  creator?: string | null;
  questions: Question[];
  responseCount: number;
};

type ResponseItem = {
  id: string;
  status: string;
  rating: number | null;
  answers: Record<string, unknown>;
  createdAt: string;
};

type SurveyDetailResponse = {
  survey: Survey;
  responses: ResponseItem[];
};

export default function SurveyDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [activeTab, setActiveTab] = useState<"Overview" | "Questions" | "Responses" | "Analytics">("Overview");
  const [isEditing, setIsEditing] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Response Filtering & Pagination State
  const [responseSearch, setResponseSearch] = useState("");
  const [ratingFilter, setRatingFilter] = useState<string>("ALL");
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 8;

  const detail = useQuery({
    queryKey: ["survey", id],
    queryFn: () => fetcher<SurveyDetailResponse>(`/surveys/${id}`),
  });

  const analytics = useQuery({
    queryKey: ["survey-analytics", id],
    queryFn: () => fetcher<SurveyAnalyticsData>(`/surveys/${id}/analytics`),
    enabled: activeTab === "Analytics" || activeTab === "Overview",
  });

  if (detail.isLoading) return <PageLoadingState />;
  if (!detail.data) return <EmptyState title="Survey unavailable" description="You may not have access to this survey." />;

  const survey = detail.data.survey;
  const rawResponses = detail.data.responses || [];
  const manage = ["ADMINISTRATOR", "HR_MANAGER", "DEPARTMENT_MANAGER"].includes(user?.role ?? "");

  const handleStatusChange = async (newStatus: string) => {
    try {
      await api.patch(`/surveys/${survey.id}`, { status: newStatus });
      toast.success(`Survey status changed to ${newStatus}`);
      detail.refetch();
    } catch {
      toast.error("Failed to update survey status");
    }
  };

  // Filtered responses logic
  const filteredResponses = rawResponses.filter((resp) => {
    // Rating filter
    if (ratingFilter !== "ALL") {
      const targetRating = Number(ratingFilter);
      if (resp.rating !== targetRating) return false;
    }
    // Text search in answers
    if (responseSearch.trim()) {
      const searchLower = responseSearch.toLowerCase();
      const stringifiedAnswers = JSON.stringify(resp.answers).toLowerCase();
      if (!stringifiedAnswers.includes(searchLower)) return false;
    }
    return true;
  });

  const totalPages = Math.ceil(filteredResponses.length / pageSize) || 1;
  const paginatedResponses = filteredResponses.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const handleExport = async (fmt: "csv" | "xlsx" | "pdf") => {
    try {
      toast.info(`Preparing ${fmt.toUpperCase()} export…`);
      const res = await api.get(`/surveys/${survey.id}/export/${fmt}`, {
        responseType: "blob",
      });
      const blob = new Blob([res.data]);
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = `survey-${survey.id}.${fmt}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(downloadUrl);
      toast.success(`${fmt.toUpperCase()} downloaded successfully`);
    } catch {
      toast.error(`Failed to export survey as ${fmt.toUpperCase()}`);
    }
  };

  return (
    <PageShell
      eyebrow="Survey Details"
      title={survey.title}
      description={survey.description ?? "Employee feedback program"}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Link to="/app/surveys">
            <Button variant="secondary">
              <ArrowLeft className="size-4" />
              Back
            </Button>
          </Link>

          {manage && (
            <>
              {/* Export Actions */}
              <div className="flex items-center gap-1 rounded-full border border-black/[0.08] dark:border-white/[0.12] bg-white/80 dark:bg-white/[0.07] p-1 shadow-sm">
                {(["csv", "xlsx", "pdf"] as const).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => handleExport(fmt)}
                    className="inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-slate-700 hover:bg-black/[0.04] dark:text-white dark:hover:bg-white/[0.08] transition cursor-pointer"
                  >
                    <Download className="size-3 text-[#C9A227]" />
                    {fmt.toUpperCase()}
                  </button>
                ))}
              </div>

              {/* Edit Modal Trigger */}
              <Button variant="secondary" onClick={() => setIsEditing(true)}>
                <Edit3 className="size-4" />
                Edit
              </Button>

              {/* Status toggles */}
              <Button
                variant="secondary"
                onClick={() =>
                  handleStatusChange(survey.status === "ACTIVE" ? "CLOSED" : "ACTIVE")
                }
              >
                {survey.status === "ACTIVE" ? "Close Survey" : "Activate"}
              </Button>

              {/* Delete Modal Trigger */}
              <Button
                variant="danger"
                onClick={() => setIsDeleting(true)}
              >
                <Trash2 className="size-4" />
                Delete
              </Button>
            </>
          )}
        </div>
      }
    >
      {/* ── Survey Overview Metadata Bar ── */}
      <Card className="p-6">
        <div className="grid gap-6 sm:grid-cols-2 md:grid-cols-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Status</p>
            <div className="mt-1 flex items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  survey.status === "ACTIVE"
                    ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300"
                    : survey.status === "DRAFT"
                    ? "bg-slate-100 text-slate-700 ring-1 ring-slate-200 dark:bg-white/10 dark:text-slate-300"
                    : "bg-rose-50 text-rose-700 ring-1 ring-rose-200 dark:bg-rose-950/40 dark:text-rose-300"
                }`}
              >
                <span className="size-1.5 rounded-full bg-current" />
                {survey.status}
              </span>
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Department</p>
            <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
              {survey.targetDepartment ?? "All Properties / Staff"}
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Responses</p>
            <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
              {survey.responseCount.toLocaleString()} completed
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Privacy Mode</p>
            <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-white">
              {survey.anonymous ? (
                <>
                  <Lock className="size-3.5 text-[#C9A227]" /> Anonymous
                </>
              ) : (
                <>
                  <Users className="size-3.5 text-sky-600" /> Named
                </>
              )}
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Close Date</p>
            <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
              {new Date(survey.closesAt).toLocaleDateString("en-GB", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })}
            </p>
          </div>
        </div>
      </Card>

      {/* ── Navigation Tabs ── */}
      <div className="flex flex-wrap items-center gap-2 border-b border-black/[0.07] dark:border-white/[0.10] pb-3">
        {(["Overview", "Questions", "Responses", "Analytics"] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`rounded-full px-5 py-2 text-sm font-medium transition cursor-pointer ${
              activeTab === tab
                ? "bg-[#201c10] text-white shadow-md dark:bg-white dark:text-slate-950"
                : "bg-white/80 text-slate-600 hover:bg-white hover:text-slate-900 dark:bg-white/[0.05] dark:text-slate-400 dark:hover:text-white"
            }`}
          >
            {tab}
            {tab === "Questions" && (
              <span className="ml-2 rounded-full bg-slate-200/60 dark:bg-white/20 px-2 py-0.5 text-xs font-bold">
                {survey.questions.length}
              </span>
            )}
            {tab === "Responses" && (
              <span className="ml-2 rounded-full bg-slate-200/60 dark:bg-white/20 px-2 py-0.5 text-xs font-bold">
                {rawResponses.length}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* ── Tab: Overview & Analytics ── */}
      {(activeTab === "Overview" || activeTab === "Analytics") && (
        <div className="space-y-6">
          {analytics.isLoading ? (
            <Card className="p-8 text-center text-sm text-slate-500">Loading live analytics…</Card>
          ) : analytics.data ? (
            <SurveyAnalyticsCharts data={analytics.data} />
          ) : (
            <EmptyState
              title="Analytics Restricted"
              description="Manager permissions required to view aggregate insights."
            />
          )}
        </div>
      )}

      {/* ── Tab: Questions ── */}
      {activeTab === "Questions" && (
        <div className="space-y-4">
          {survey.questions.map((q, idx) => (
            <Card key={q.id || idx} className="p-5 flex items-start gap-4">
              <div className="flex size-8 items-center justify-center rounded-full bg-[#C9A227]/10 text-xs font-bold text-[#C9A227] flex-shrink-0">
                {idx + 1}
              </div>
              <div className="flex-1">
                <p className="font-semibold text-slate-900 dark:text-white">{q.prompt}</p>
                <div className="mt-2 flex items-center gap-2">
                  <span className="rounded-md bg-slate-100 dark:bg-white/10 px-2 py-0.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                    {q.type}
                  </span>
                  {q.type.startsWith("RATING") && (
                    <div className="flex gap-1 text-[#C9A227]">
                      {Array.from({ length: q.type === "RATING_10" ? 10 : 5 }, (_, i) => (
                        <Star key={i} className="size-3.5 fill-current" />
                      ))}
                    </div>
                  )}
                  {q.type === "MULTIPLE_CHOICE" && q.options && q.options.length > 0 && (
                    <span className="text-xs text-slate-400">
                      Options: {q.options.join(", ")}
                    </span>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* ── Tab: Responses (Search, Filter, Pagination) ── */}
      {activeTab === "Responses" && (
        <div className="space-y-4">
          {/* Controls Bar */}
          <Card className="p-4">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
              {/* Search */}
              <div className="relative w-full sm:w-80">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search response answers…"
                  value={responseSearch}
                  onChange={(e) => {
                    setResponseSearch(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full rounded-xl border border-black/[0.08] dark:border-white/[0.10] bg-white dark:bg-white/[0.05] pl-10 pr-4 py-2 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#C9A227]/40 transition"
                />
              </div>

              {/* Rating Filter Dropdown */}
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <Filter className="size-4 text-slate-400" />
                <select
                  value={ratingFilter}
                  onChange={(e) => {
                    setRatingFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="rounded-xl border border-black/[0.08] dark:border-white/[0.10] bg-white dark:bg-white/[0.05] px-3.5 py-2 text-sm text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#C9A227]/40"
                >
                  <option value="ALL">All Ratings</option>
                  <option value="5">5 Stars only</option>
                  <option value="4">4 Stars only</option>
                  <option value="3">3 Stars only</option>
                  <option value="2">2 Stars only</option>
                  <option value="1">1 Star only</option>
                </select>

                {(responseSearch || ratingFilter !== "ALL") && (
                  <button
                    type="button"
                    onClick={() => {
                      setResponseSearch("");
                      setRatingFilter("ALL");
                      setCurrentPage(1);
                    }}
                    className="text-xs font-semibold text-[#C9A227] hover:underline px-2"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>
          </Card>

          {/* Responses List */}
          {paginatedResponses.length === 0 ? (
            <EmptyState
              title="No responses match"
              description="Try adjusting your search query or rating filter."
            />
          ) : (
            <div className="space-y-3">
              {paginatedResponses.map((r, idx) => (
                <Card key={r.id || idx} className="p-5">
                  <div className="flex items-start justify-between gap-4 border-b border-black/[0.06] dark:border-white/[0.08] pb-3 mb-3">
                    <div className="flex items-center gap-3">
                      <div className="flex size-9 items-center justify-center rounded-full bg-slate-100 dark:bg-white/10 text-xs font-bold text-slate-600 dark:text-slate-300">
                        {survey.anonymous ? "?" : `R#${(currentPage - 1) * pageSize + idx + 1}`}
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-slate-900 dark:text-white">
                          {survey.anonymous ? "Anonymous Employee" : `Participant ID: ${r.id.slice(0, 8)}`}
                        </p>
                        <p className="text-xs text-slate-400">
                          Submitted on{" "}
                          {new Date(r.createdAt).toLocaleString("en-GB", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </p>
                      </div>
                    </div>

                    {r.rating !== null && (
                      <div className="flex items-center gap-1 rounded-full bg-amber-500/10 px-3 py-1 text-xs font-bold text-[#C9A227]">
                        <Star className="size-3.5 fill-current" />
                        {r.rating} / 5
                      </div>
                    )}
                  </div>

                  {/* Answers breakdown */}
                  <div className="space-y-2.5">
                    {Object.entries(r.answers).map(([key, val]) => {
                      const matchedQuestion = survey.questions.find((q) => q.id === key);
                      const prompt = matchedQuestion ? matchedQuestion.prompt : `Question (${key})`;
                      return (
                        <div key={key} className="text-xs">
                          <span className="font-semibold text-slate-500 dark:text-slate-400 block mb-0.5">
                            {prompt}:
                          </span>
                          <span className="text-slate-800 dark:text-slate-200 bg-slate-50 dark:bg-white/[0.04] p-2 rounded-lg block font-medium">
                            {typeof val === "boolean" ? (val ? "Yes" : "No") : String(val)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </Card>
              ))}
            </div>
          )}

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-2">
              <span className="text-xs text-slate-400">
                Showing {(currentPage - 1) * pageSize + 1}–
                {Math.min(currentPage * pageSize, filteredResponses.length)} of {filteredResponses.length} responses
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="h-9 px-3 text-xs"
                >
                  <ChevronLeft className="size-4 mr-1" /> Prev
                </Button>
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {currentPage} of {totalPages}
                </span>
                <Button
                  variant="secondary"
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  className="h-9 px-3 text-xs"
                >
                  Next <ChevronRight className="size-4 ml-1" />
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── Edit Survey Modal ── */}
      {isEditing && (
        <EditSurveyModal
          survey={survey}
          onClose={() => setIsEditing(false)}
        />
      )}

      {/* ── Delete Survey Modal ── */}
      {isDeleting && (
        <DeleteSurveyModal
          survey={survey}
          onClose={() => setIsDeleting(false)}
          onSuccess={() => navigate("/app/surveys")}
        />
      )}
    </PageShell>
  );
}
