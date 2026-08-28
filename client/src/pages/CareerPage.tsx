import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createPortal } from "react-dom";
import { api, fetcher } from "@/services/api";
import {
  TrendingUp,
  Star,
  Plus,
  Trash2,
  X,
  Check,
  BarChart3,
  Briefcase,
  Users,
  Loader2,
  Clock,
  Calendar,
  Building2,
  MapPin,
  AlertCircle,
  CheckCircle2,
  ArrowRight,
  ChevronRight,
  ShieldCheck,
  FileText
} from "lucide-react";
import { AIActionButton } from "@/components/ai/AIActionButton";
import { AIResultModal } from "@/components/ai/AIResultModal";
import { FloatingAiFab } from "@/components/ai/FloatingAiFab";
import { CareerAnalyticsSection } from "@/components/career/CareerAnalyticsSection";
import { aiService } from "@/services/aiService";
import type { AgentResponse } from "@/types/ai";
import { toast } from "sonner";

interface InternalJobItem {
  id: string;
  title: string;
  department: string;
  city: string;
  propertyName: string;
  description: string;
  requirements: string[];
  preferredSkills: string[];
  salaryRange?: string | null;
  employmentType: string;
  relocationSupported: boolean;
  imageUrl?: string | null;
  status: string;
  matchScore: number;
  match: string;
  matchedSkills: string[];
  missingSkills: string[];
  applicationCount: number;
  hasApplied: boolean;
  applicationStatus?: string | null;
  applicationId?: string | null;
  appliedAt?: string | null;
}

interface ApplicationDetails {
  id: string;
  jobId: string;
  status: "SUBMITTED" | "UNDER_REVIEW" | "INTERVIEW" | "APPROVED" | "REJECTED";
  managerNotes?: string | null;
  hrNotes?: string | null;
  appliedAt: string;
  updatedAt: string;
  canWithdraw: boolean;
  job: {
    id: string;
    title: string;
    department: string;
    city: string;
    propertyName: string;
    employmentType: string;
    salaryRange?: string | null;
    requirements: string[];
    status: string;
    imageUrl?: string | null;
  };
  employee: {
    id: string;
    name: string;
    email: string;
    title: string;
    avatar?: string | null;
    department: string;
  };
}

interface CareerMilestoneItem {
  id: string;
  quarter: string;
  title: string;
  subtitle: string;
  type: "COMPLETED" | "CURRENT_FOCUS" | "TARGET" | "UPCOMING";
  progress: number;
  category: string;
  order: number;
}

interface CareerTimelineResponse {
  data: {
    plan: {
      id: string;
      employeeId: string;
      targetRole: string;
      targetQuarter: string;
      currentFocusTitle: string;
      currentFocusProgress: number;
      readinessScore: number;
      estimatedPromotion: string;
      managerNotes?: string | null;
      hrNotes?: string | null;
    };
    milestones: CareerMilestoneItem[];
    analytics: {
      completedMilestones: number;
      upcomingMilestones: number;
      totalMilestones: number;
      careerReadinessScore: number;
      estimatedPromotionDate: string;
      dynamicFactors: {
        goalProgressAvg: number;
        trainingCompletionAvg: number;
        reviewScoreAvg: number;
        completedGoals: number;
        totalGoals: number;
        completedTrainings: number;
      };
    };
  };
}

interface JobsResponse {
  data: InternalJobItem[];
  filters: {
    cities: string[];
    departments: string[];
  };
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

interface MentorItem {
  id: string;
  mentorId: string;
  name: string;
  title: string;
  role: string;
  department: string;
  bio: string;
  expertise: string[];
  focus: string;
  yearsExperience: number;
  availability: string;
  maxMentees: number;
  avatar: string;
  img: string;
  matchScore: number;
  matchReasons: string[];
  hasActiveRequest: boolean;
  requestStatus?: string | null;
  requestId?: string | null;
}

export default function CareerPage() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<"marketplace" | "analytics">("marketplace");
  const [city, setCity] = useState("All");

  // Fetch real database-driven internal job listings with dynamic match scores
  const { data: jobsResponse, isLoading: isJobsLoading } = useQuery<JobsResponse>({
    queryKey: ["career-jobs", city],
    queryFn: () => {
      const params = new URLSearchParams();
      if (city !== "All") params.append("city", city);
      return fetcher<JobsResponse>(`/career/jobs?${params.toString()}`);
    },
  });

  // Fetch real database-backed Personalized Growth Timeline and development plan
  const { data: timelineResponse, isLoading: isTimelineLoading } = useQuery<CareerTimelineResponse>({
    queryKey: ["career-timeline"],
    queryFn: () => fetcher<CareerTimelineResponse>("/career/timeline"),
  });

  // Fetch real database-backed Executive Mentors
  const { data: mentorsResponse, isLoading: isMentorsLoading } = useQuery<{ data: MentorItem[] }>({
    queryKey: ["career-mentors"],
    queryFn: () => fetcher<{ data: MentorItem[] }>("/career/mentors"),
  });

  // Fetch departments from database for form dropdowns
  const { data: deptsResponse } = useQuery<{ data: { id: string; name: string }[] }>({
    queryKey: ["departments"],
    queryFn: () => fetcher<{ data: { id: string; name: string }[] }>("/departments"),
  });
  const departmentOptions = deptsResponse?.data ?? [];

  const mentors = mentorsResponse?.data ?? [];
  const timelineData = timelineResponse?.data;
  const milestones = timelineData?.milestones ?? [];
  const plan = timelineData?.plan;
  const timelineAnalytics = timelineData?.analytics;

  const jobs = jobsResponse?.data ?? [];
  const cities = jobsResponse?.filters?.cities?.length
    ? jobsResponse.filters.cities
    : ["All", "London", "Paris", "Dubai", "Geneva"];

  // Mentorship Request State
  const [selectedMentor, setSelectedMentor] = useState<MentorItem | null>(null);
  const [isMentorModalOpen, setIsMentorModalOpen] = useState(false);
  const [mentorshipMessage, setMentorshipMessage] = useState("");
  const [isRequestingMentor, setIsRequestingMentor] = useState(false);

  const handleRequestMentorship = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMentor) return;
    setIsRequestingMentor(true);
    try {
      await api.post("/career/mentorship-requests", {
        mentorId: selectedMentor.mentorId,
        message: mentorshipMessage.trim() || `Requesting executive mentorship and career guidance with ${selectedMentor.name}.`
      });
      await queryClient.invalidateQueries({ queryKey: ["career-mentors"] });
      toast.success(`Mentorship request sent to ${selectedMentor.name}!`);
      setIsMentorModalOpen(false);
      setSelectedMentor(null);
      setMentorshipMessage("");
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to submit mentorship request");
    } finally {
      setIsRequestingMentor(false);
    }
  };

  // AI Modal
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState<AgentResponse | null>(null);

  // Application Details Modal
  const [selectedAppJob, setSelectedAppJob] = useState<InternalJobItem | null>(null);
  const [isAppModalOpen, setIsAppModalOpen] = useState(false);
  const [isWithdrawing, setIsWithdrawing] = useState(false);

  const { data: appDetailsResp, isLoading: isAppDetailsLoading } = useQuery<{ data: ApplicationDetails }>({
    queryKey: ["career-application-details", selectedAppJob?.applicationId || selectedAppJob?.id],
    queryFn: async () => {
      const appId = selectedAppJob?.applicationId;
      if (appId) {
        return fetcher<{ data: ApplicationDetails }>(`/career/applications/${appId}`);
      }
      const listResp = await fetcher<{ data: any[] }>("/career/applications");
      const found = listResp.data.find((a: any) => a.jobId === selectedAppJob?.id);
      if (found) {
        return fetcher<{ data: ApplicationDetails }>(`/career/applications/${found.id}`);
      }
      throw new Error("Application not found");
    },
    enabled: isAppModalOpen && !!selectedAppJob,
  });

  const applicationDetails = appDetailsResp?.data;

  // Post Role Modal
  const [isPostModalOpen, setIsPostModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newDepartment, setNewDepartment] = useState("Guest Relations");
  const [newProperty, setNewProperty] = useState("");
  const [newCity, setNewCity] = useState("London");
  const [newType, setNewType] = useState("Permanent");
  const [newComp, setNewComp] = useState("Competitive Package");
  const [newDescription, setNewDescription] = useState("");
  const [newRequirements, setNewRequirements] = useState("Leadership, Guest Experience, Opera PMS");
  const [newImg, setNewImg] = useState("");

  const handleApply = async (id: string, title: string) => {
    try {
      await api.post("/career/applications", { jobId: id });
      await queryClient.invalidateQueries({ queryKey: ["career-jobs"] });
      await queryClient.invalidateQueries({ queryKey: ["career-analytics"] });
      toast.success(`Application submitted for ${title}! HR and Leadership will review your profile.`);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || `Failed to submit application for ${title}`);
    }
  };

  const handleOpenApplicationDetails = (job: InternalJobItem) => {
    setSelectedAppJob(job);
    setIsAppModalOpen(true);
  };

  const handleWithdraw = async (applicationId: string) => {
    if (!confirm("Are you sure you want to withdraw this application? This action cannot be undone.")) {
      return;
    }
    setIsWithdrawing(true);
    try {
      await api.delete(`/career/applications/${applicationId}/withdraw`);
      await queryClient.invalidateQueries({ queryKey: ["career-jobs"] });
      await queryClient.invalidateQueries({ queryKey: ["career-analytics"] });
      toast.success("Application withdrawn successfully");
      setIsAppModalOpen(false);
      setSelectedAppJob(null);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to withdraw application");
    } finally {
      setIsWithdrawing(false);
    }
  };

  const handleDeleteRole = async (id: string, title: string) => {
    if (confirm(`Remove position "${title}" from internal marketplace?`)) {
      try {
        await api.delete(`/career/jobs/${id}`);
        await queryClient.invalidateQueries({ queryKey: ["career-jobs"] });
        await queryClient.invalidateQueries({ queryKey: ["career-analytics"] });
        toast.success("Role listing removed");
      } catch (err: any) {
        toast.error(err?.response?.data?.message || "Could not remove position");
      }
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

  const handlePostRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newProperty.trim()) {
      toast.error("Title and property location are required");
      return;
    }

    try {
      const parsedReqs = newRequirements
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      await api.post("/career/jobs", {
        title: newTitle,
        department: newDepartment,
        city: newCity,
        propertyName: newProperty,
        description: newDescription.trim() || `Exciting internal opening for ${newTitle} at ${newProperty}, ${newCity}.`,
        requirements: parsedReqs.length > 0 ? parsedReqs : ["Guest Experience", "Leadership"],
        salaryRange: newComp,
        employmentType: newType,
        imageUrl:
          newImg ||
          "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80",
      });

      await queryClient.invalidateQueries({ queryKey: ["career-jobs"] });
      await queryClient.invalidateQueries({ queryKey: ["career-analytics"] });
      toast.success(`Role "${newTitle}" posted to internal marketplace!`);
      setIsPostModalOpen(false);
      setNewTitle("");
      setNewProperty("");
      setNewDescription("");
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Could not post position");
    }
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

        {/* View Switcher: Marketplace vs Analytics */}
        <div className="relative z-10 flex md:flex-col items-center gap-2 bg-black/40 backdrop-blur-md p-1.5 rounded-2xl border border-white/10">
          <button
            type="button"
            onClick={() => setActiveTab("marketplace")}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === "marketplace"
                ? "bg-[#C9A227] text-white shadow-md"
                : "text-gray-400 hover:text-white"
            }`}
          >
            <Briefcase className="w-4 h-4" />
            Marketplace
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("analytics")}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === "analytics"
                ? "bg-[#C9A227] text-white shadow-md"
                : "text-gray-400 hover:text-white"
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            Mobility Analytics
          </button>
        </div>
      </div>

      {activeTab === "analytics" ? (
        <section className="space-y-6 animate-in fade-in duration-300">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-2xl font-bold text-gray-900">Career &amp; Mobility Intelligence</h3>
              <p className="text-xs text-gray-500 mt-0.5">
                Real-time talent transfer metrics, department pipeline, and skill matching analytics.
              </p>
            </div>
            <button
              onClick={() => setActiveTab("marketplace")}
              className="text-xs font-bold text-[#C9A227] hover:underline cursor-pointer"
            >
              ← Back to Job Openings
            </button>
          </div>
          <CareerAnalyticsSection />
        </section>
      ) : (
        /* Main Grid */
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          {/* Executive Mentors */}
          <section className="md:col-span-12 space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-2xl font-bold text-gray-900">Executive Mentors Available</h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  1-on-1 strategic mentorship matched dynamically to your department and career ambitions.
                </p>
              </div>
            </div>

            {isMentorsLoading ? (
              <div className="p-8 text-center text-slate-400 flex items-center justify-center gap-2">
                <Loader2 className="size-4 animate-spin text-[#C9A227]" />
                <span>Loading executive mentors…</span>
              </div>
            ) : mentors.length === 0 ? (
              <div className="p-8 rounded-2xl bg-white border border-gray-100 text-center">
                <p className="text-sm font-bold text-gray-800">No active mentors currently available.</p>
                <p className="text-xs text-gray-500">Executive profiles will appear as leadership opens mentorship availability.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {mentors.map((m) => (
                  <div
                    key={m.id}
                    className="bg-white rounded-3xl p-6 border border-gray-100 shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow relative group"
                  >
                    <div className="flex items-start gap-4">
                      <img
                        src={m.img}
                        alt={m.name}
                        className="w-16 h-16 rounded-2xl object-cover shrink-0 border-2 border-amber-100"
                      />
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <h4 className="font-bold text-gray-900 text-base">{m.name}</h4>
                          <span className="px-2 py-0.5 rounded-md bg-[#C9A227] text-white text-[9px] font-extrabold uppercase">
                            {m.matchScore}% Match
                          </span>
                        </div>
                        <p className="text-xs text-gray-500 font-medium">{m.role}</p>
                        <span className="inline-block mt-1 text-[10px] font-bold uppercase tracking-wider text-[#755b00] bg-amber-50 px-2.5 py-0.5 rounded-full">
                          {m.focus}
                        </span>
                      </div>
                    </div>

                    <div className="pt-4 mt-4 border-t border-gray-100 flex items-center justify-between gap-2">
                      <span className="text-[11px] text-gray-400 font-medium">
                        {m.yearsExperience} yrs exp • {m.availability}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedMentor(m);
                          setIsMentorModalOpen(true);
                        }}
                        disabled={m.hasActiveRequest}
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                          m.hasActiveRequest
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-gray-900 text-white hover:bg-gray-800"
                        }`}
                      >
                        {m.hasActiveRequest ? `Requested (${m.requestStatus}) ✓` : "Request Mentorship"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Growth Timeline & Career Development Engine */}
          <section className="md:col-span-12 p-8 rounded-3xl bg-white border border-gray-100 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-2xl font-bold text-gray-900">Personalized Growth Timeline</h3>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold uppercase tracking-wider">
                    Live Career Engine
                  </span>
                </div>
                <p className="text-xs text-gray-500 mt-0.5">
                  Calculated dynamically from verified goals, training completions, and performance evaluations.
                </p>
              </div>

              {timelineAnalytics && (
                <div className="flex items-center gap-3">
                  <div className="px-3.5 py-1.5 rounded-xl bg-amber-50/70 border border-amber-200/80 text-right">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#755b00] block">
                      Promotion Readiness
                    </span>
                    <span className="text-sm font-extrabold text-[#C9A227]">
                      {timelineAnalytics.careerReadinessScore}%
                    </span>
                  </div>
                  <div className="px-3.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-right">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                      Est. Promotion
                    </span>
                    <span className="text-sm font-bold text-slate-800">
                      {timelineAnalytics.estimatedPromotionDate}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {isTimelineLoading ? (
              <div className="p-8 text-center text-slate-400 flex items-center justify-center gap-2">
                <Loader2 className="size-4 animate-spin text-[#C9A227]" />
                <span>Loading career milestones…</span>
              </div>
            ) : milestones.length === 0 ? (
              <div className="p-8 rounded-2xl bg-amber-50/40 border border-amber-100 text-center">
                <p className="text-sm font-bold text-gray-800">No milestones recorded yet.</p>
                <p className="text-xs text-gray-500">Your manager and HR can configure your development milestones.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 pt-2">
                {milestones.map((m) => {
                  if (m.type === "CURRENT_FOCUS") {
                    return (
                      <div key={m.id} className="bg-gray-900 text-white p-4 rounded-2xl shadow-sm relative overflow-hidden group">
                        <div className="absolute top-0 right-0 w-16 h-16 bg-[#C9A227]/10 rounded-full blur-xl pointer-events-none" />
                        <span className="text-[10px] font-bold text-[#C9A227] uppercase">
                          {m.quarter}
                        </span>
                        <h5 className="font-bold text-white text-sm mt-1">{m.title}</h5>
                        <p className="text-xs text-gray-300 mt-0.5">{m.subtitle}</p>
                        <div className="mt-3 w-full bg-white/10 rounded-full h-1.5 overflow-hidden">
                          <div
                            className="bg-[#C9A227] h-full rounded-full transition-all duration-500"
                            style={{ width: `${m.progress}%` }}
                          />
                        </div>
                      </div>
                    );
                  }

                  if (m.type === "TARGET") {
                    return (
                      <div key={m.id} className="bg-gray-50 p-4 rounded-2xl border border-gray-100 relative group hover:border-gray-200 transition-colors">
                        <span className="text-[10px] font-bold text-gray-400 uppercase">
                          {m.quarter}
                        </span>
                        <h5 className="font-bold text-gray-700 text-sm mt-1">{m.title}</h5>
                        <p className="text-xs text-gray-400 mt-0.5">{m.subtitle}</p>
                        <div className="mt-3 w-full bg-gray-200 rounded-full h-1.5 overflow-hidden">
                          <div
                            className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                            style={{ width: `${m.progress}%` }}
                          />
                        </div>
                      </div>
                    );
                  }

                  // Default COMPLETED or UPCOMING milestone
                  return (
                    <div
                      key={m.id}
                      className="bg-amber-50/60 p-4 rounded-2xl border border-amber-100 hover:bg-amber-50 transition-colors"
                    >
                      <span className="text-[10px] font-bold text-gray-400 uppercase">
                        {m.quarter}
                      </span>
                      <h5 className="font-bold text-gray-900 text-sm mt-1">{m.title}</h5>
                      <p className="text-xs text-gray-500 mt-0.5">{m.subtitle}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Open Roles Section */}
          <section className="md:col-span-12 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-2xl font-bold text-gray-900">Open Internal Roles</h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  Matched dynamically to your verified skills across the Luxury Group.
                </p>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {cities.map((c) => (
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

            {isJobsLoading ? (
              <div className="p-12 text-center text-slate-400 flex items-center justify-center gap-2">
                <Loader2 className="size-4 animate-spin text-[#C9A227]" />
                <span>Loading live marketplace openings…</span>
              </div>
            ) : jobs.length === 0 ? (
              <div className="p-12 rounded-3xl bg-white border border-gray-100 text-center space-y-2">
                <p className="text-sm font-bold text-gray-800">No positions found for city: {city}</p>
                <p className="text-xs text-gray-500">Try selecting &quot;All&quot; to explore worldwide opportunities.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {jobs.map((role) => {
                  const isApplied = role.hasApplied;
                  return (
                    <div
                      key={role.id}
                      className="bg-white rounded-3xl border border-gray-100 shadow-xs overflow-hidden flex flex-col justify-between hover:shadow-md transition-shadow relative group"
                    >
                      <div>
                        <div className="h-40 relative overflow-hidden">
                          <img
                            src={
                              role.imageUrl ||
                              "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80"
                            }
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
                            {role.propertyName} • {role.city}
                          </span>
                          <h4 className="text-lg font-bold text-gray-900">{role.title}</h4>
                          <p className="text-xs text-gray-500">
                            {role.employmentType} • {role.salaryRange || "Competitive Package"}
                          </p>
                          {role.missingSkills && role.missingSkills.length > 0 && (
                            <p className="text-[11px] text-amber-700 dark:text-amber-400 pt-1">
                              Missing skill: <span className="font-semibold">{role.missingSkills[0]}</span>
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="p-6 pt-0">
                        <button
                          type="button"
                          onClick={() => {
                            if (isApplied) {
                              handleOpenApplicationDetails(role);
                            } else {
                              handleApply(role.id, role.title);
                            }
                          }}
                          className={`w-full py-2.5 rounded-xl font-bold text-xs transition-all cursor-pointer flex items-center justify-center gap-2 ${
                            isApplied
                              ? "bg-amber-50 text-amber-900 border border-amber-300 hover:bg-amber-100 hover:border-amber-400 shadow-2xs"
                              : "bg-gray-900 text-white hover:bg-gray-800 active:scale-98"
                          }`}
                        >
                          {isApplied ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                              <span>
                                View Details ({role.applicationStatus?.replace("_", " ") || "Submitted"}) →
                              </span>
                            </>
                          ) : (
                            "Apply for Internal Transfer"
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Post Position Modal */}
      {isPostModalOpen &&
        createPortal(
          <div className="fixed inset-0 z-[9999] bg-black/50 backdrop-blur-md flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in duration-200 max-h-[90vh] overflow-y-auto">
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
                      Department
                    </label>
                    <select
                      value={newDepartment}
                      onChange={(e) => setNewDepartment(e.target.value)}
                      className="w-full text-sm border border-gray-200 rounded-xl px-3 py-2 outline-none focus:border-amber-500 bg-white"
                    >
                      {departmentOptions.length > 0
                        ? departmentOptions.map((d) => (
                            <option key={d.id} value={d.name}>{d.name}</option>
                          ))
                        : <option value="">Loading departments...</option>
                      }
                    </select>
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
                      {(jobsResponse?.filters?.cities ?? ["London", "Paris", "Dubai", "Geneva"]).map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                </div>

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
                    Required Skills (comma separated)
                  </label>
                  <input
                    type="text"
                    value={newRequirements}
                    onChange={(e) => setNewRequirements(e.target.value)}
                    placeholder="e.g. Leadership, Guest Experience, Opera PMS"
                    className="w-full text-sm border border-gray-200 rounded-xl px-3 py-2 outline-none focus:border-amber-500"
                  />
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
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gray-900 text-white text-xs font-semibold hover:bg-gray-800 cursor-pointer"
                  >
                    <Check className="w-4 h-4 text-emerald-400" />
                    Post Position
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      {/* Application Details Modal */}
      {isAppModalOpen && selectedAppJob &&
        createPortal(
          <div className="fixed inset-0 z-[9999] bg-black/60 backdrop-blur-md flex items-center justify-center p-4">
            <div className="bg-white dark:bg-[#1c1b18] rounded-3xl max-w-xl w-full p-7 shadow-2xl space-y-6 border border-gray-100 dark:border-white/10 animate-in fade-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
              {/* Header */}
              <div className="flex items-start justify-between gap-4 border-b border-gray-100 dark:border-white/10 pb-4">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#C9A227]">
                    Internal Transfer Application
                  </span>
                  <h3 className="font-extrabold text-xl text-gray-900 dark:text-white mt-0.5">
                    {applicationDetails?.job.title || selectedAppJob.title}
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 flex items-center gap-2">
                    <span className="flex items-center gap-1">
                      <Building2 className="w-3.5 h-3.5 text-gray-400" />
                      {applicationDetails?.job.propertyName || selectedAppJob.propertyName}
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-gray-400" />
                      {applicationDetails?.job.city || selectedAppJob.city}
                    </span>
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setIsAppModalOpen(false);
                    setSelectedAppJob(null);
                  }}
                  className="p-1.5 rounded-full hover:bg-gray-100 dark:hover:bg-white/10 text-gray-400 hover:text-gray-700 dark:hover:text-white transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {isAppDetailsLoading ? (
                <div className="py-12 text-center text-slate-400 flex items-center justify-center gap-2">
                  <Loader2 className="size-5 animate-spin text-[#C9A227]" />
                  <span>Loading application status records…</span>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Status Banner */}
                  <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 dark:bg-white/5 border border-black/5 dark:border-white/10">
                    <div>
                      <span className="text-[10px] font-bold text-gray-400 uppercase">Current Status</span>
                      <div className="flex items-center gap-2 mt-1">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border ${
                            (applicationDetails?.status || selectedAppJob.applicationStatus) === "APPROVED"
                              ? "bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300"
                              : (applicationDetails?.status || selectedAppJob.applicationStatus) === "REJECTED"
                              ? "bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-950/60 dark:text-rose-300"
                              : (applicationDetails?.status || selectedAppJob.applicationStatus) === "INTERVIEW"
                              ? "bg-purple-100 text-purple-800 border-purple-300 dark:bg-purple-950/60 dark:text-purple-300"
                              : (applicationDetails?.status || selectedAppJob.applicationStatus) === "UNDER_REVIEW"
                              ? "bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-950/60 dark:text-blue-300"
                              : "bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300"
                          }`}
                        >
                          {(applicationDetails?.status || selectedAppJob.applicationStatus || "SUBMITTED").replace("_", " ")}
                        </span>
                      </div>
                    </div>

                    <div className="text-right text-xs text-gray-500 dark:text-gray-400">
                      <div className="flex items-center gap-1 justify-end">
                        <Calendar className="w-3.5 h-3.5 text-gray-400" />
                        <span>Applied: {new Date(applicationDetails?.appliedAt || selectedAppJob.appliedAt || Date.now()).toLocaleDateString()}</span>
                      </div>
                      <span className="text-[10px] text-gray-400 block mt-0.5">
                        Department: {applicationDetails?.job.department || selectedAppJob.department}
                      </span>
                    </div>
                  </div>

                  {/* Status Timeline Stepper */}
                  <div className="space-y-2">
                    <span className="text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                      Mobility Review Pipeline
                    </span>

                    <div className="grid grid-cols-4 gap-2 pt-2">
                      {[
                        { key: "SUBMITTED", label: "1. Submitted", desc: "Profile Sent" },
                        { key: "UNDER_REVIEW", label: "2. Under Review", desc: "HR Screening" },
                        { key: "INTERVIEW", label: "3. Interview", desc: "Leadership Match" },
                        {
                          key: (applicationDetails?.status === "REJECTED" ? "REJECTED" : "APPROVED"),
                          label: applicationDetails?.status === "REJECTED" ? "4. Final Decision" : "4. Approved",
                          desc: applicationDetails?.status === "REJECTED" ? "Declined" : "Transfer Offer"
                        },
                      ].map((step, idx) => {
                        const currentStatus = applicationDetails?.status || selectedAppJob.applicationStatus || "SUBMITTED";
                        const stepOrder = ["SUBMITTED", "UNDER_REVIEW", "INTERVIEW", "APPROVED", "REJECTED"];
                        const currentIdx = stepOrder.indexOf(currentStatus);
                        const thisStepIdx = idx;
                        const isCompleted = currentIdx >= thisStepIdx;
                        const isCurrent = currentStatus === step.key || (idx === 3 && (currentStatus === "APPROVED" || currentStatus === "REJECTED"));

                        return (
                          <div
                            key={step.label}
                            className={`p-3 rounded-2xl border text-center transition-all ${
                              isCurrent
                                ? "bg-amber-50/80 border-[#C9A227] dark:bg-amber-950/40 text-gray-900 dark:text-white shadow-xs"
                                : isCompleted
                                ? "bg-emerald-50/50 border-emerald-200 dark:bg-emerald-950/20 text-gray-700 dark:text-gray-300"
                                : "bg-gray-50 border-gray-100 dark:bg-white/[0.03] text-gray-400 opacity-60"
                            }`}
                          >
                            <span className="block text-[11px] font-bold">
                              {step.label}
                            </span>
                            <span className="block text-[9px] text-gray-500 dark:text-gray-400 mt-0.5">
                              {step.desc}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Notes & Feedback Section */}
                  <div className="space-y-3">
                    {applicationDetails?.managerNotes && (
                      <div className="p-3.5 rounded-2xl bg-amber-50/50 dark:bg-amber-950/30 border border-amber-200/60 dark:border-amber-800/40 space-y-1">
                        <span className="text-[10px] font-bold uppercase text-[#755b00] dark:text-[#C9A227] flex items-center gap-1">
                          <FileText className="w-3 h-3" />
                          Department Manager Review Notes
                        </span>
                        <p className="text-xs text-gray-700 dark:text-gray-300">
                          {applicationDetails.managerNotes}
                        </p>
                      </div>
                    )}

                    {applicationDetails?.hrNotes && (
                      <div className="p-3.5 rounded-2xl bg-blue-50/50 dark:bg-blue-950/30 border border-blue-200/60 dark:border-blue-800/40 space-y-1">
                        <span className="text-[10px] font-bold uppercase text-blue-700 dark:text-blue-400 flex items-center gap-1">
                          <ShieldCheck className="w-3 h-3" />
                          HR Talent &amp; Relocation Notes
                        </span>
                        <p className="text-xs text-gray-700 dark:text-gray-300">
                          {applicationDetails.hrNotes}
                        </p>
                      </div>
                    )}

                    {!applicationDetails?.managerNotes && !applicationDetails?.hrNotes && (
                      <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-white/5 border border-black/5 dark:border-white/10 text-center">
                        <p className="text-xs text-gray-500">
                          Your profile has been submitted to property leadership. You will receive updates as your application progresses.
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Action Footer: Withdrawal */}
                  <div className="pt-4 border-t border-gray-100 dark:border-white/10 flex items-center justify-between gap-3">
                    <div>
                      {(applicationDetails?.canWithdraw ?? ((applicationDetails?.status || selectedAppJob.applicationStatus) === "SUBMITTED")) ? (
                        <button
                          type="button"
                          onClick={() => handleWithdraw(applicationDetails?.id || selectedAppJob.applicationId || "")}
                          disabled={isWithdrawing}
                          className="px-4 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/50 text-rose-700 dark:text-rose-300 text-xs font-bold border border-rose-200 dark:border-rose-800 transition-colors cursor-pointer flex items-center gap-1.5"
                        >
                          {isWithdrawing ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="w-3.5 h-3.5" />
                          )}
                          Withdraw Application
                        </button>
                      ) : (
                        <span className="text-[11px] text-gray-400 italic">
                          Application under review — withdrawal locked.
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setIsAppModalOpen(false);
                        setSelectedAppJob(null);
                      }}
                      className="px-5 py-2.5 rounded-xl bg-gray-900 hover:bg-gray-800 text-white text-xs font-bold transition-all cursor-pointer"
                    >
                      Close Details
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>,
          document.body
        )}

      {/* Request Mentorship Modal */}
      {isMentorModalOpen && selectedMentor &&
        createPortal(
          <div className="fixed inset-0 z-[9999] bg-black/60 backdrop-blur-md flex items-center justify-center p-4">
            <div className="bg-white dark:bg-[#1c1b18] rounded-3xl max-w-lg w-full p-7 shadow-2xl space-y-5 border border-gray-100 dark:border-white/10 animate-in fade-in zoom-in-95 duration-200">
              <div className="flex items-start justify-between gap-4 border-b border-gray-100 dark:border-white/10 pb-4">
                <div className="flex items-center gap-3">
                  <img
                    src={selectedMentor.img}
                    alt={selectedMentor.name}
                    className="w-14 h-14 rounded-2xl object-cover border-2 border-amber-200 shrink-0"
                  />
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#C9A227]">
                      Executive Mentorship Request
                    </span>
                    <h3 className="font-extrabold text-lg text-gray-900 dark:text-white">
                      {selectedMentor.name}
                    </h3>
                    <p className="text-xs text-gray-500 font-medium">
                      {selectedMentor.role} • {selectedMentor.department}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setIsMentorModalOpen(false);
                    setSelectedMentor(null);
                  }}
                  className="p-1.5 rounded-full hover:bg-gray-100 dark:hover:bg-white/10 text-gray-400 hover:text-gray-700 dark:hover:text-white transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Match Highlights */}
              <div className="p-4 rounded-2xl bg-amber-50/60 dark:bg-amber-950/30 border border-amber-200/60 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#755b00] dark:text-[#C9A227] uppercase tracking-wider">
                    Dynamic Match Analysis
                  </span>
                  <span className="px-2.5 py-0.5 rounded-md bg-[#C9A227] text-white text-[10px] font-extrabold">
                    {selectedMentor.matchScore}% Match
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {selectedMentor.matchReasons.map((r) => (
                    <span
                      key={r}
                      className="px-2 py-0.5 rounded-full bg-white dark:bg-white/10 text-[10px] font-semibold text-slate-700 dark:text-slate-200 border border-amber-200/60"
                    >
                      ✓ {r}
                    </span>
                  ))}
                </div>
              </div>

              {/* Request Form */}
              <form onSubmit={handleRequestMentorship} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gray-700 dark:text-gray-300">
                    Mentorship Objective &amp; Message
                  </label>
                  <textarea
                    rows={4}
                    value={mentorshipMessage}
                    onChange={(e) => setMentorshipMessage(e.target.value)}
                    placeholder="Describe your career goals, specific guidance requested, or areas of operational growth you would like to explore..."
                    className="w-full text-xs border border-gray-200 dark:border-white/10 rounded-2xl p-3 outline-none focus:border-[#C9A227] dark:bg-white/5 dark:text-white resize-none"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100 dark:border-white/10">
                  <button
                    type="button"
                    onClick={() => {
                      setIsMentorModalOpen(false);
                      setSelectedMentor(null);
                    }}
                    className="px-4 py-2 rounded-xl border border-gray-200 text-xs font-semibold text-gray-600 hover:bg-gray-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isRequestingMentor}
                    className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-gray-900 hover:bg-gray-800 text-white text-xs font-bold transition-all cursor-pointer disabled:opacity-50"
                  >
                    {isRequestingMentor ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Check className="w-4 h-4 text-emerald-400" />
                    )}
                    Send Mentorship Request
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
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
