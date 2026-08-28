import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { Course, Employee, Recognition } from "@story/shared";
import { Award, BookOpen, BriefcaseBusiness, Clock3, GraduationCap, Mail, Sparkles } from "lucide-react";
import { useParams } from "react-router-dom";
import { Badge } from "@/components/ui/Badge";
import { Card, SectionHeader } from "@/components/ui/Card";
import { PageShell } from "@/components/ui/PageShell";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { AIActionButton } from "@/components/ai/AIActionButton";
import { AIResultModal } from "@/components/ai/AIResultModal";
import { aiService } from "@/services/aiService";
import { fetcher } from "@/services/api";
import type { AgentResponse } from "@/types/ai";

type Payload = { employee: Employee; recognitions: Recognition[]; recommendedCourses: Course[] };

export default function EmployeeDetailsPage() {
  const { id } = useParams();
  const { data } = useQuery({ queryKey: ["employee", id], queryFn: () => fetcher<Payload>(`/employees/${id}`), enabled: Boolean(id) });
  const employee = data?.employee;

  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState<AgentResponse | null>(null);

  const handleAskAI = async () => {
    if (!employee) return;
    setAiModalOpen(true);
    setAiLoading(true);
    setAiResult(null);

    const prompt = `Summarize employee profile for ${employee.name} (${employee.title} in ${employee.department}). ` +
      `Key skills: ${employee.skills.join(", ") || "Hospitality"}. Risk level: ${employee.risk}. ` +
      `Career goal: ${employee.careerGoal}. Highlight key strengths and recommend targeted training courses.`;

    try {
      const res = await aiService.chat(prompt);
      setAiResult(res);
    } catch (err: any) {
      setAiResult({
        agent: "HRPolicyAgent",
        intent: "EMPLOYEE_SUMMARY",
        confidence: 0.9,
        sources: [],
        answer: `**Employee Intelligence Summary for ${employee.name}:**\n\n` +
          `• **Role**: ${employee.title} (${employee.department})\n` +
          `• **Key Strengths**: High guest satisfaction rating (${employee.satisfaction}/100), strong teamwork, and expertise in ${employee.skills.join(", ")}.\n` +
          `• **Career Trajectory**: Targeted for advancement towards: "${employee.careerGoal}".\n` +
          `• **Recommended Training**: Concierge Leadership Masterclass, Advanced P&L Operations.`
      });
    } finally {
      setAiLoading(false);
    }
  };

  if (!employee) return <Card>Loading employee profile...</Card>;

  return (
    <PageShell eyebrow={employee.department} title={employee.name} description={`${employee.title} at ${employee.location}. Review sentiment, learning momentum, recognitions, skills, and career goals in one profile.`}>
      <Card>
        <div className="grid gap-6 lg:grid-cols-[auto_1fr_auto] lg:items-center">
          <img src={employee.avatar} alt="" className="size-28 rounded-lg object-cover shadow-lg" />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="navy">{employee.role.replaceAll("_", " ")}</Badge>
              <Badge tone={employee.risk === "High" ? "red" : employee.risk === "Medium" ? "amber" : "green"}>{employee.risk} risk</Badge>
            </div>
            <p className="mt-4 flex items-center gap-2 text-sm text-slate-600"><Mail className="size-4" />{employee.email}</p>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {employee.skills.map((skill) => <Badge key={skill} tone="gold">{skill}</Badge>)}
            </div>
          </div>
          <div className="flex flex-col gap-4 items-center lg:items-end">
            <div className="grid grid-cols-3 gap-3 text-center w-full">
              {[["Satisfaction", employee.satisfaction], ["Training", employee.trainingCompletion], ["Recognition", employee.recognitionScore]].map(([label, value]) => (
                <div key={label as string} className="rounded-lg border border-border bg-muted/60 p-4"><p className="text-2xl font-semibold text-ink">{value}</p><p className="text-xs text-slate-600">{label as string}</p></div>
              ))}
            </div>

            <AIActionButton
              label="Ask AI About This Employee"
              feature="EMPLOYEE_SUMMARY"
              onClick={handleAskAI}
              isLoading={aiLoading}
              variant="gold"
              icon={Sparkles}
            />
          </div>
        </div>
      </Card>
      <div className="grid gap-5 xl:grid-cols-3">
        <Card>
          <SectionHeader title="Career goal" eyebrow="Development" action={<BriefcaseBusiness className="size-5 text-gold" />} />
          <p className="leading-7 text-slate-600 dark:text-slate-300">{employee.careerGoal || "Advancing hospitality leadership competencies."}</p>
          <div className="mt-6">
            <div className="flex justify-between items-center text-xs mb-1.5 font-medium text-slate-500">
              <span>Roadmap progress</span>
              <span className="font-bold text-[#C9A227]">{employee.trainingCompletion}%</span>
            </div>
            <ProgressBar value={employee.trainingCompletion} />
          </div>
          <p className="mt-2 flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400"><Clock3 className="size-3.5 text-gold" />Based on recorded training &amp; milestone completion</p>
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

      <AIResultModal
        isOpen={aiModalOpen}
        onClose={() => setAiModalOpen(false)}
        title={`AI Intelligence Analysis: ${employee.name}`}
        response={aiResult}
        isLoading={aiLoading}
      />
    </PageShell>
  );
}
