import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import type { Activity, Course, DashboardMetric, NewsItem, Recognition } from "@story/shared";
import {
  ArrowRight,
  Award,
  Bell,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Clock3,
  Building2,
  GraduationCap,
  Megaphone,
  Plus,
  Send,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  Users
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { DepartmentBarChart, ExperienceTrendChart } from "@/components/charts/Charts";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, SectionHeader } from "@/components/ui/Card";
import { PageShell } from "@/components/ui/PageShell";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { EmptyState, PageLoadingState } from "@/components/ui/State";
import { StatCard } from "@/components/ui/StatCard";
import { useAuth } from "@/contexts/AuthContext";
import { fetcher } from "@/services/api";

type DashboardPayload = {
  metrics: DashboardMetric[];
  news: NewsItem[];
  recognitions: Recognition[];
  courses: Course[];
  activities: Activity[];
};

type QuickAction = {
  label: string;
  description: string;
  to: string;
  icon: typeof Send;
};

const quickActions: QuickAction[] = [
  { label: "Send recognition", description: "Celebrate a service moment", to: "/app/recognition", icon: Send },
  { label: "Create news", description: "Share an announcement", to: "/app/news", icon: Megaphone },
  { label: "Assign learning", description: "Review course progress", to: "/app/training", icon: GraduationCap },
  { label: "Open survey", description: "Check employee sentiment", to: "/app/surveys", icon: BookOpen }
];

function parsePercent(value: string) {
  const parsed = Number(value.replace(/[^0-9.-]/g, ""));
  return Number.isFinite(parsed) ? parsed : 0;
}

function DashboardErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="mx-auto max-w-[1440px]">
      <Card className="p-8 text-center">
        <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-red-500/10 text-red-600">
          <ShieldAlert className="size-6" />
        </div>
        <h1 className="mt-5 text-2xl font-semibold text-ink">Dashboard could not load</h1>
        <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-muted-foreground">
          The workspace data is temporarily unavailable. Retry the request or check that the API server is running.
        </p>
        <Button className="mt-6" onClick={onRetry}>Retry dashboard</Button>
      </Card>
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data, isLoading, isError, refetch } = useQuery({ queryKey: ["dashboard"], queryFn: () => fetcher<DashboardPayload>("/dashboard") });

  const metrics = data?.metrics ?? [];
  const courses = data?.courses ?? [];
  const news = data?.news ?? [];
  const recognitions = data?.recognitions ?? [];
  const activities = data?.activities ?? [];

  const experienceScore = useMemo(() => {
    if (!metrics.length) return 0;
    const values = metrics.map((metric) => parsePercent(metric.value)).filter(Boolean);
    if (!values.length) return 0;
    return Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);
  }, [metrics]);

  const lowestCourse = useMemo(() => [...courses].sort((a, b) => a.progress - b.progress)[0], [courses]);
  const latestRecognition = recognitions[0];
  const topNews = news[0];

  if (isLoading) return <PageLoadingState />;
  if (isError) return <DashboardErrorState onRetry={() => void refetch()} />;

  return (
    <PageShell
      eyebrow="Executive command"
      title={`Welcome back, ${user?.name.split(" ")[0] ?? "leader"}`}
      description="A complete operating view for employee sentiment, learning momentum, recognition quality, communication, and social performance."
      actions={
        <>
          <Button onClick={() => navigate("/app/recognition")}>
            <Send className="size-4" />
            Send recognition
          </Button>
          <Button variant="secondary" onClick={() => navigate("/app/employees")}>
            <Users className="size-4" />
            Review employees
          </Button>
        </>
      }
    >
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.length ? metrics.map((metric) => <StatCard key={metric.label} metric={metric} />) : (
          <div className="xl:col-span-4">
            <EmptyState title="No metrics available" description="Dashboard indicators will appear here once analytics data is connected." />
          </div>
        )}
      </section>

      <section className="grid gap-5 xl:grid-cols-[1.15fr_.85fr]">
        <Card className="overflow-hidden p-0">
          <div className="border-b border-black/[0.06] p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold">Organization health</p>
                <h2 className="mt-1 text-xl font-semibold text-ink">Experience command center</h2>
              </div>
              <Badge tone={experienceScore >= 80 ? "green" : "amber"}>{experienceScore}% healthy</Badge>
            </div>
          </div>
          <div className="grid gap-5 p-5 lg:grid-cols-[.9fr_1.1fr]">
            <div className="rounded-[24px] bg-[#101b31] p-6 text-white shadow-[0_24px_70px_rgba(16,27,49,.18)]">
              <div className="flex items-center justify-between">
                <Badge tone="gold">Today</Badge>
                <Sparkles className="size-5 text-gold" />
              </div>
              <h3 className="mt-5 text-2xl font-semibold leading-tight">Service culture is trending up, with one team needing support.</h3>
              <p className="mt-3 text-sm leading-6 text-white/70">
                Recognition and pulse participation are above target. Learning completion is improving, but low-progress courses should be reviewed.
              </p>
              <div className="mt-6 space-y-4">
                {[
                  ["Engagement", experienceScore],
                  ["Learning momentum", lowestCourse ? Math.max(100 - lowestCourse.progress, 0) : 81],
                  ["Recognition health", 92]
                ].map(([label, value]) => (
                  <div key={label as string}>
                    <div className="mb-2 flex justify-between text-sm">
                      <span>{label as string}</span>
                      <span className="font-semibold text-gold">{value}%</span>
                    </div>
                    <ProgressBar value={value as number} className="bg-white/12" />
                  </div>
                ))}
              </div>
            </div>
            <div className="grid gap-3">
              {quickActions.map((action) => {
                const Icon = action.icon;
                return (
                  <button
                    key={action.label}
                    className="flex items-center justify-between rounded-[20px] border border-black/[0.06] bg-[#f8fafc] p-4 text-left transition hover:-translate-y-0.5 hover:bg-white hover:shadow-[0_18px_45px_rgba(15,23,42,.08)]"
                    onClick={() => navigate(action.to)}
                  >
                    <span className="flex items-center gap-3">
                      <span className="grid size-10 place-items-center rounded-2xl bg-white text-gold shadow-sm">
                        <Icon className="size-5" />
                      </span>
                      <span>
                        <span className="block font-semibold text-ink">{action.label}</span>
                        <span className="text-sm text-muted-foreground">{action.description}</span>
                      </span>
                    </span>
                    <ArrowRight className="size-4 text-muted-foreground" />
                  </button>
                );
              })}
            </div>
          </div>
        </Card>

        <Card>
          <SectionHeader title="Today's priorities" eyebrow="Action plan" action={<TrendingUp className="size-5 text-gold" />} />
          <div className="space-y-3">
            {lowestCourse ? (
              <button className="w-full rounded-[18px] border border-black/[0.06] bg-[#f8fafc] p-4 text-left transition hover:bg-white" onClick={() => navigate("/app/training")}>
                <div className="flex items-start gap-3">
                  <CalendarClock className="mt-1 size-5 shrink-0 text-gold" />
                  <div>
                    <p className="font-semibold text-ink">Follow up on {lowestCourse.title}</p>
                    <p className="mt-1 text-sm leading-6 text-muted-foreground">Completion is at {lowestCourse.progress}%. Review assignments and reminders.</p>
                  </div>
                </div>
              </button>
            ) : null}
            {latestRecognition ? (
              <button className="w-full rounded-[18px] border border-black/[0.06] bg-[#f8fafc] p-4 text-left transition hover:bg-white" onClick={() => navigate("/app/recognition")}>
                <div className="flex items-start gap-3">
                  <Award className="mt-1 size-5 shrink-0 text-gold" />
                  <div>
                    <p className="font-semibold text-ink">Amplify recent recognition</p>
                    <p className="mt-1 text-sm leading-6 text-muted-foreground">{latestRecognition.from} recognized {latestRecognition.to}. Keep the momentum visible.</p>
                  </div>
                </div>
              </button>
            ) : null}
            {topNews ? (
              <button className="w-full rounded-[18px] border border-black/[0.06] bg-[#f8fafc] p-4 text-left transition hover:bg-white" onClick={() => navigate("/app/news")}>
                <div className="flex items-start gap-3">
                  <Megaphone className="mt-1 size-5 shrink-0 text-gold" />
                  <div>
                    <p className="font-semibold text-ink">Monitor communication reach</p>
                    <p className="mt-1 text-sm leading-6 text-muted-foreground">{topNews.title} has {topNews.likes} likes and {topNews.comments} comments.</p>
                  </div>
                </div>
              </button>
            ) : null}
          </div>
        </Card>
      </section>

      <section className="grid gap-5 xl:grid-cols-[1.15fr_.85fr]">
        <ExperienceTrendChart />
        <DepartmentBarChart />
      </section>

      <section className="grid gap-5 xl:grid-cols-[1fr_1fr_.9fr]">
        <Card>
          <SectionHeader title="Upcoming training" eyebrow="Learning" action={<Button variant="ghost" onClick={() => navigate("/app/training")}>View all</Button>} />
          <div className="space-y-4">
            {courses.length ? courses.map((course) => (
              <button key={course.id} className="w-full rounded-[18px] border border-black/[0.06] bg-[#f8fafc] p-4 text-left transition hover:bg-white" onClick={() => navigate("/app/training")}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-ink">{course.title}</p>
                    <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <BookOpen className="size-3.5 text-gold" />
                        {course.level}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock3 className="size-3.5 text-gold" />
                        {course.duration}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <GraduationCap className="size-3.5 text-gold" />
                        {course.category}
                      </span>
                    </p>
                  </div>
                  <Badge tone={course.progress >= 80 ? "green" : course.progress >= 60 ? "gold" : "amber"}>{course.progress}%</Badge>
                </div>
                <ProgressBar value={course.progress} className="mt-4" />
              </button>
            )) : <EmptyState title="No training scheduled" description="Recommended learning paths will appear here." />}
          </div>
        </Card>

        <Card>
          <SectionHeader title="Latest news" eyebrow="Communication" action={<Button variant="ghost" onClick={() => navigate("/app/news")}>Open news</Button>} />
          <div className="space-y-4">
            {news.length ? news.map((item) => (
              <button key={item.id} className="flex w-full gap-3 rounded-[18px] p-2 text-left transition hover:bg-[#f8fafc]" onClick={() => navigate("/app/news")}>
                <img src={item.image} alt="" className="size-16 rounded-2xl object-cover" />
                <div className="min-w-0">
                  <Badge tone={item.pinned ? "gold" : "slate"}>{item.category}</Badge>
                  <p className="mt-2 font-semibold leading-snug text-ink">{item.title}</p>
                  <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <Bell className="size-3.5 text-gold" />
                      {item.likes} likes
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="size-1.5 rounded-full bg-slate-400" />
                      {item.comments} comments
                    </span>
                  </p>
                </div>
              </button>
            )) : <EmptyState title="No news yet" description="Pinned announcements and culture stories will appear here." />}
          </div>
        </Card>

        <Card>
          <SectionHeader title="Activity stream" eyebrow="Live operations" action={<Bell className="size-5 text-gold" />} />
          <div className="space-y-3">
            {activities.length ? activities.map((activity) => (
              <div key={activity.id} className="relative border-l border-border pb-4 pl-4 last:pb-0">
                <span className="absolute -left-1.5 top-1 size-3 rounded-full bg-gold ring-4 ring-gold/15" />
                <p className="text-sm text-ink"><strong>{activity.actor}</strong> {activity.action}</p>
                <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <Building2 className="size-3.5 text-gold" />
                    {activity.module}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock3 className="size-3.5 text-gold" />
                    {activity.createdAt}
                  </span>
                </p>
              </div>
            )) : <EmptyState title="No recent activity" description="Workspace events will appear here as teams use Story Connect." />}
          </div>
        </Card>
      </section>

      <section className="grid gap-5 xl:grid-cols-[.78fr_1.22fr]">
        <Card className="bg-[#101b31] text-white">
          <SectionHeader title="Readiness checklist" eyebrow="Before the day ends" action={<CheckCircle2 className="size-5 text-gold" />} />
          <div className="space-y-3">
            {[
              "Review low-progress learning paths",
              "Send one recognition from each department",
              "Check pulse survey participation",
              "Publish tomorrow morning briefing"
            ].map((item, index) => (
              <div key={item} className="flex items-center gap-3 rounded-[18px] bg-white/[0.07] p-3">
                <span className="grid size-7 place-items-center rounded-full bg-gold/15 text-xs font-semibold text-gold">{index + 1}</span>
                <span className="text-sm text-white/82">{item}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <SectionHeader title="Recognition moments" eyebrow="Culture" action={<Button variant="ghost" onClick={() => navigate("/app/recognition")}>Open feed</Button>} />
          <div className="grid gap-4 md:grid-cols-3">
            {recognitions.length ? recognitions.map((recognition) => (
              <button key={recognition.id} className="rounded-[18px] border border-black/[0.06] bg-[#f8fafc] p-4 text-left transition hover:-translate-y-0.5 hover:bg-white hover:shadow-[0_18px_45px_rgba(15,23,42,.08)]" onClick={() => navigate("/app/recognition")}>
                <Badge tone="gold">{recognition.badge}</Badge>
                <p className="mt-4 text-sm leading-6 text-ink">{recognition.message}</p>
                <p className="mt-4 text-xs font-medium text-muted-foreground">{recognition.from} to {recognition.to}</p>
              </button>
            )) : <div className="md:col-span-3"><EmptyState title="No recognition yet" description="Recognition moments will appear here as managers and employees celebrate each other." /></div>}
          </div>
        </Card>
      </section>
    </PageShell>
  );
}
