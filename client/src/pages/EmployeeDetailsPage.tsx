import { useQuery } from "@tanstack/react-query";
import type { Course, Employee, Recognition } from "@story/shared";
import { Award, BookOpen, BriefcaseBusiness, Clock3, GraduationCap, Mail } from "lucide-react";
import { useParams } from "react-router-dom";
import { Badge } from "@/components/ui/Badge";
import { Card, SectionHeader } from "@/components/ui/Card";
import { PageShell } from "@/components/ui/PageShell";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { fetcher } from "@/services/api";

type Payload = { employee: Employee; recognitions: Recognition[]; recommendedCourses: Course[] };

export default function EmployeeDetailsPage() {
  const { id } = useParams();
  const { data } = useQuery({ queryKey: ["employee", id], queryFn: () => fetcher<Payload>(`/employees/${id}`), enabled: Boolean(id) });
  const employee = data?.employee;

  if (!employee) return <Card>Loading employee profile...</Card>;

  return (
    <PageShell eyebrow={employee.department} title={employee.name} description={`${employee.title} at ${employee.location}. Review sentiment, learning momentum, recognitions, skills, and career goals in one profile.`}>
      <Card>
        <div className="grid gap-6 lg:grid-cols-[auto_1fr_auto] lg:items-center">
          <img src={employee.avatar} alt="" className="size-28 rounded-lg object-cover shadow-lg" />
          <div>
            <div className="flex flex-wrap gap-2"><Badge tone="navy">{employee.role.replaceAll("_", " ")}</Badge><Badge tone={employee.risk === "High" ? "red" : employee.risk === "Medium" ? "amber" : "green"}>{employee.risk} risk</Badge></div>
            <p className="mt-4 flex items-center gap-2 text-sm text-slate-600"><Mail className="size-4" />{employee.email}</p>
            <div className="mt-4 flex flex-wrap gap-2">{employee.skills.map((skill) => <Badge key={skill} tone="gold">{skill}</Badge>)}</div>
          </div>
          <div className="grid grid-cols-3 gap-3 text-center">
            {[["Satisfaction", employee.satisfaction], ["Training", employee.trainingCompletion], ["Recognition", employee.recognitionScore]].map(([label, value]) => (
              <div key={label as string} className="rounded-lg border border-border bg-muted/60 p-4"><p className="text-2xl font-semibold text-ink">{value}</p><p className="text-xs text-slate-600">{label as string}</p></div>
            ))}
          </div>
        </div>
      </Card>
      <div className="grid gap-5 xl:grid-cols-3">
        <Card>
          <SectionHeader title="Career goal" eyebrow="Development" action={<BriefcaseBusiness className="size-5 text-gold" />} />
          <p className="leading-7 text-slate-600">{employee.careerGoal}</p>
          <ProgressBar value={76} className="mt-6" />
          <p className="mt-2 flex items-center gap-1 text-xs text-slate-600"><Clock3 className="size-3.5 text-gold" />Roadmap progress</p>
        </Card>
        <Card>
          <SectionHeader title="Recognitions" eyebrow="Performance" action={<Award className="size-5 text-gold" />} />
          {(data?.recognitions.length ? data.recognitions : [{ id: "empty", message: "No recognitions yet." }]).map((recognition) => <p key={recognition.id} className="mb-3 rounded-lg border border-border bg-muted/60 p-3 text-sm text-ink">{recognition.message}</p>)}
        </Card>
        <Card>
          <SectionHeader title="Recommended learning" eyebrow="Certificates" action={<GraduationCap className="size-5 text-gold" />} />
          {(data?.recommendedCourses ?? []).map((course) => <div key={course.id} className="mb-3 rounded-lg border border-border bg-muted/60 p-3"><p className="font-semibold text-ink">{course.title}</p><p className="mt-1 flex items-center gap-2 text-sm text-slate-600"><span className="inline-flex items-center gap-1"><BookOpen className="size-3.5 text-gold" />{course.level}</span><span className="inline-flex items-center gap-1"><Clock3 className="size-3.5 text-gold" />{course.duration}</span></p></div>)}
        </Card>
      </div>
    </PageShell>
  );
}
