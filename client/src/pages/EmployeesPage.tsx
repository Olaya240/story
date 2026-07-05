import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { Employee } from "@story/shared";
import { Filter, LayoutGrid, List, Plus, Search, SlidersHorizontal, X } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PageShell } from "@/components/ui/PageShell";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { EmptyState, Skeleton } from "@/components/ui/State";
import { fetcher } from "@/services/api";

function riskTone(risk: Employee["risk"]) {
  if (risk === "High") return "red";
  if (risk === "Medium") return "amber";
  return "green";
}

function matchesSearch(employee: Employee, search: string) {
  const query = search.trim().toLowerCase();
  if (!query) return true;
  return [employee.name, employee.title, employee.email, employee.department, employee.role, ...employee.skills]
    .join(" ")
    .toLowerCase()
    .includes(query);
}

export default function EmployeesPage() {
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get("q") ?? "");
  const [department, setDepartment] = useState("All departments");
  const [role, setRole] = useState("All roles");
  const [view, setView] = useState<"table" | "cards">("table");
  const [showAddForm, setShowAddForm] = useState(false);
  const [createdEmployees, setCreatedEmployees] = useState<Employee[]>([]);
  const [draft, setDraft] = useState({ name: "", email: "", title: "", department: "Rooms" as Employee["department"] });

  const { data, isLoading } = useQuery({ queryKey: ["employees"], queryFn: () => fetcher<{ data: Employee[] }>("/employees") });
  const employees = useMemo(() => [...createdEmployees, ...(data?.data ?? [])], [createdEmployees, data?.data]);
  const departments = useMemo(() => ["All departments", ...Array.from(new Set(employees.map((employee) => employee.department)))], [employees]);
  const roles = useMemo(() => ["All roles", ...Array.from(new Set(employees.map((employee) => employee.role)))], [employees]);

  const filteredEmployees = employees.filter((employee) => {
    const departmentMatches = department === "All departments" || employee.department === department;
    const roleMatches = role === "All roles" || employee.role === role;
    return departmentMatches && roleMatches && matchesSearch(employee, search);
  });

  const cycleDepartment = () => setDepartment((current) => departments[(departments.indexOf(current) + 1) % departments.length] ?? "All departments");
  const cycleRole = () => setRole((current) => roles[(roles.indexOf(current) + 1) % roles.length] ?? "All roles");
  const updateSearch = (value: string) => {
    setSearch(value);
    const next = new URLSearchParams(params);
    if (value.trim()) next.set("q", value.trim());
    else next.delete("q");
    setParams(next, { replace: true });
  };

  const addEmployee = () => {
    if (!draft.name.trim() || !draft.email.trim() || !draft.title.trim()) return;
    setCreatedEmployees((current) => [
      {
        id: `local-${Date.now()}`,
        name: draft.name.trim(),
        email: draft.email.trim(),
        role: "EMPLOYEE",
        department: draft.department,
        title: draft.title.trim(),
        location: "Hotel Story Le Carrousel",
        avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=256&q=80",
        satisfaction: 82,
        trainingCompletion: 0,
        recognitionScore: 0,
        skills: ["Onboarding"],
        careerGoal: "Complete onboarding path",
        startDate: new Date().toISOString().slice(0, 10),
        risk: "Low"
      },
      ...current
    ]);
    setDraft({ name: "", email: "", title: "", department: "Rooms" });
    setShowAddForm(false);
  };

  return (
    <PageShell
      eyebrow="People directory"
      title="Employees"
      description="Find employees, compare engagement signals, review career progress, and manage employee records with confidence."
      actions={<Button onClick={() => setShowAddForm((value) => !value)}><Plus className="size-4" />Add employee</Button>}
    >
      {showAddForm ? (
        <Card>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div><h2 className="text-lg font-semibold text-ink">Add employee</h2><p className="mt-1 text-sm text-muted-foreground">Creates a local preview record for this session.</p></div>
            <Button variant="ghost" onClick={() => setShowAddForm(false)}><X className="size-4" />Close</Button>
          </div>
          <div className="mt-5 grid gap-3 md:grid-cols-4">
            <input className="h-11 rounded-xl border border-border bg-muted/60 px-3 text-sm outline-none focus:ring-2 focus:ring-gold/30" placeholder="Full name" value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} />
            <input className="h-11 rounded-xl border border-border bg-muted/60 px-3 text-sm outline-none focus:ring-2 focus:ring-gold/30" placeholder="Email" value={draft.email} onChange={(event) => setDraft({ ...draft, email: event.target.value })} />
            <input className="h-11 rounded-xl border border-border bg-muted/60 px-3 text-sm outline-none focus:ring-2 focus:ring-gold/30" placeholder="Title" value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} />
            <select className="h-11 rounded-xl border border-border bg-muted/60 px-3 text-sm outline-none focus:ring-2 focus:ring-gold/30" value={draft.department} onChange={(event) => setDraft({ ...draft, department: event.target.value as Employee["department"] })}>
              {departments.filter((item) => item !== "All departments").map((item) => <option key={item}>{item}</option>)}
            </select>
          </div>
          <Button className="mt-4" onClick={addEmployee}>Create preview record</Button>
        </Card>
      ) : null}

      <Card className="p-0">
        <div className="border-b border-border p-5">
          <div className="grid gap-3 lg:grid-cols-[1fr_auto_auto_auto]">
            <label className="flex h-11 items-center gap-2 rounded-xl border border-border bg-muted/70 px-3">
              <Search className="size-4 text-muted-foreground" />
              <input className="w-full bg-transparent text-sm outline-none" placeholder="Search by name, title, email, or skill" value={search} onChange={(event) => updateSearch(event.target.value)} />
            </label>
            <Button variant="secondary" onClick={cycleDepartment}><Filter className="size-4" />{department}</Button>
            <Button variant="secondary" onClick={cycleRole}>{role === "All roles" ? "Role" : role.replace("_", " ")}</Button>
            <Button variant="secondary" onClick={() => setView((current) => current === "table" ? "cards" : "table")}><SlidersHorizontal className="size-4" />{view === "table" ? "Card view" : "Table view"}</Button>
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-3 p-5">{Array.from({ length: 6 }).map((_, index) => <Skeleton key={index} className="h-16" />)}</div>
        ) : filteredEmployees.length === 0 ? (
          <div className="p-5"><EmptyState title="No employees found" description="Try another search, department, or role filter." /></div>
        ) : view === "cards" ? (
          <div className="grid gap-4 p-5 md:grid-cols-2 xl:grid-cols-3">
            {filteredEmployees.map((employee) => (
              <Card key={employee.id} className="border border-border shadow-none">
                <div className="flex items-start gap-3">
                  <img src={employee.avatar} alt="" className="size-12 rounded-full object-cover ring-2 ring-white" />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-ink">{employee.name}</p>
                    <p className="text-xs text-muted-foreground">{employee.title}</p>
                    <div className="mt-3 flex flex-wrap gap-2"><Badge tone="navy">{employee.department}</Badge><Badge tone={riskTone(employee.risk)}>{employee.risk} risk</Badge></div>
                  </div>
                </div>
                <ProgressBar value={employee.trainingCompletion} className="mt-5" />
                <div className="mt-4 flex items-center justify-between text-sm"><span className="text-muted-foreground">Satisfaction</span><strong>{employee.satisfaction}%</strong></div>
                <Link className="mt-5 inline-flex font-semibold text-gold transition hover:text-navy" to={`/app/employees/${employee.id}`}>View profile</Link>
              </Card>
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-left text-sm">
              <thead className="sticky top-0 bg-surface text-xs uppercase tracking-wide text-muted-foreground"><tr><th className="px-5 py-4 font-semibold">Employee</th><th className="w-44 px-5 py-4 font-semibold">Department</th><th className="px-5 py-4 font-semibold">Training</th><th className="px-5 py-4 font-semibold">Satisfaction</th><th className="px-5 py-4 font-semibold">Risk</th><th className="px-5 py-4 font-semibold">Action</th></tr></thead>
              <tbody>
                {filteredEmployees.map((employee) => (
                  <tr key={employee.id} className="border-t border-border transition hover:bg-muted/55">
                    <td className="px-5 py-4"><div className="flex items-center gap-3"><img src={employee.avatar} alt="" className="size-11 rounded-full object-cover ring-2 ring-white" /><div className="min-w-0"><p className="font-semibold text-ink">{employee.name}</p><p className="text-xs text-muted-foreground">{employee.title}</p></div></div></td>
                    <td className="px-5 py-4"><Badge tone="navy" className="whitespace-nowrap">{employee.department}</Badge></td>
                    <td className="px-5 py-4"><div className="w-36"><ProgressBar value={employee.trainingCompletion} /><p className="mt-1 text-xs text-muted-foreground">{employee.trainingCompletion}% complete</p></div></td>
                    <td className="px-5 py-4 font-semibold text-ink">{employee.satisfaction}%</td>
                    <td className="px-5 py-4"><Badge tone={riskTone(employee.risk)}>{employee.risk} risk</Badge></td>
                    <td className="px-5 py-4"><Link className="font-semibold text-gold transition hover:text-navy" to={`/app/employees/${employee.id}`}>View profile</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </PageShell>
  );
}
