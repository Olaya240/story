import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { Course } from "@story/shared";
import { Clock3, FileText, PlayCircle, Plus, Send, X } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PageShell } from "@/components/ui/PageShell";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { fetcher } from "@/services/api";

export default function TrainingPage() {
  const { data } = useQuery({ queryKey: ["courses"], queryFn: () => fetcher<{ data: Course[] }>("/courses") });
  const [createdCourses, setCreatedCourses] = useState<Course[]>([]);
  const [activeCourse, setActiveCourse] = useState<Course | null>(null);
  const [showComposer, setShowComposer] = useState(false);
  const [draft, setDraft] = useState({ title: "", duration: "1h 00m" });
  const courses = useMemo(() => [...createdCourses, ...(data?.data ?? [])], [createdCourses, data?.data]);

  const createCourse = () => {
    if (!draft.title.trim()) return;
    setCreatedCourses((current) => [{
      id: `local-course-${Date.now()}`,
      title: draft.title.trim(),
      category: "Service Excellence",
      duration: draft.duration,
      level: "Foundation",
      progress: 0,
      image: "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1000&q=80",
      resources: 1,
      quizQuestions: 5,
      recommendedFor: ["Rooms", "Guest Relations"]
    }, ...current]);
    setDraft({ title: "", duration: "1h 00m" });
    setShowComposer(false);
  };

  return (
    <PageShell eyebrow="Learning operations" title="Training catalog" description="Give employees a clear path from recommended learning to completion, resources, quizzes, and certificates." actions={<Button onClick={() => setShowComposer((value) => !value)}><Plus className="size-4" />New course</Button>}>
      {showComposer ? <Card><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-lg font-semibold text-ink">New course</h2><p className="mt-1 text-sm text-muted-foreground">Creates a local draft course.</p></div><Button variant="ghost" onClick={() => setShowComposer(false)}><X className="size-4" />Close</Button></div><div className="mt-5 grid gap-3 md:grid-cols-[1fr_auto_auto]"><input className="h-11 rounded-xl border border-border bg-muted/60 px-3 text-sm outline-none focus:ring-2 focus:ring-gold/30" placeholder="Course title" value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} /><input className="h-11 rounded-xl border border-border bg-muted/60 px-3 text-sm outline-none focus:ring-2 focus:ring-gold/30" value={draft.duration} onChange={(event) => setDraft({ ...draft, duration: event.target.value })} /><Button onClick={createCourse}><Send className="size-4" />Create</Button></div></Card> : null}
      {activeCourse ? <Card><div className="flex flex-wrap items-start justify-between gap-3"><div><Badge tone="gold">Course opened</Badge><h2 className="mt-3 text-xl font-semibold text-ink">{activeCourse.title}</h2><p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-600"><span className="inline-flex items-center gap-1"><FileText className="size-3.5 text-gold" />{activeCourse.resources} resources</span><span className="inline-flex items-center gap-1"><span className="size-1.5 rounded-full bg-slate-400" />{activeCourse.quizQuestions} quiz questions</span><span className="inline-flex items-center gap-1"><Clock3 className="size-3.5 text-gold" />{activeCourse.duration}</span></p></div><Button variant="ghost" onClick={() => setActiveCourse(null)}><X className="size-4" />Close</Button></div></Card> : null}
      <div className="grid gap-5 lg:grid-cols-3">
        {courses.map((course) => (
          <Card key={course.id} className="overflow-hidden p-0">
            <img src={course.image} alt="" className="h-44 w-full object-cover" />
            <div className="p-5"><div className="flex items-center justify-between gap-3"><Badge tone="navy">{course.category}</Badge><Badge tone="gold">{course.level}</Badge></div><h2 className="mt-4 text-xl font-semibold leading-snug text-ink">{course.title}</h2><p className="mt-1 text-sm text-muted-foreground">{course.duration}</p><ProgressBar value={course.progress} className="mt-5" /><p className="mt-2 text-xs font-medium text-muted-foreground">{course.progress}% complete</p><div className="mt-5 flex items-center gap-4 text-sm text-muted-foreground"><span className="inline-flex items-center gap-1"><FileText className="size-4" />{course.resources} resources</span><span className="inline-flex items-center gap-1"><PlayCircle className="size-4" />{course.quizQuestions} quiz</span></div><Button className="mt-5 w-full" variant="secondary" onClick={() => setActiveCourse(course)}><PlayCircle className="size-4" />Open course</Button></div>
          </Card>
        ))}
      </div>
    </PageShell>
  );
}
