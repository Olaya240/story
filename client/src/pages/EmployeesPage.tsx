import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Employee } from "@story/shared";
import { MoreHorizontal, Plus, SlidersHorizontal, X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { api, fetcher } from "@/services/api";
import { useAuth } from "@/contexts/AuthContext";

/* ─── helpers ─────────────────────────────────────────────── */
function matchesSearch(emp: Employee, q: string) {
  if (!q.trim()) return true;
  return [emp.name, emp.title, emp.email, emp.department]
    .join(" ").toLowerCase().includes(q.toLowerCase());
}

const departmentColor: Record<string, string> = {
  Rooms:           "bg-blue-100 text-blue-700",
  "Front Office":  "bg-blue-100 text-blue-700",
  "F&B":           "bg-gray-100 text-gray-700",
  Finance:         "bg-purple-100 text-purple-700",
  Housekeeping:    "bg-amber-100 text-amber-700",
  Marketing:       "bg-pink-100 text-pink-700",
  "Guest Relations": "bg-teal-100 text-teal-700",
  Spa:             "bg-emerald-100 text-emerald-700",
};

function deptBadge(dept: string) {
  return departmentColor[dept] ?? "bg-gray-100 text-gray-700";
}

const statusConfig: Record<string, { label: string; dot: string; text: string }> = {
  "On Shift":     { label: "On Shift",     dot: "bg-green-500",  text: "text-green-700" },
  "Available":    { label: "Available",    dot: "bg-gray-400",   text: "text-gray-600" },
  "Out of Office":{ label: "Out of Office",dot: "bg-red-500",    text: "text-red-600" },
  "On Leave":     { label: "On Leave",     dot: "bg-orange-400", text: "text-orange-600" },
};

function statusFromEmployee(emp: Employee): string {
  if (emp.risk === "High") return "Out of Office";
  if (emp.satisfaction >= 85) return "On Shift";
  if (emp.satisfaction >= 70) return "Available";
  return "On Leave";
}

function joinedFromDate(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString("en-US", { month: "short", year: "numeric" });
}

type DirectoryEmployee = Employee & { departmentId: string };
type CreateEmployeePayload = { name: string; email: string; title: string; departmentId: string; status: "Active" | "On Leave" };
type CreateEmployeeResponse = { employee: { id: string; departmentId: string; createdAt: string; status: string } };

/* ─── Slide-out Profile Panel ────────────────────────────── */
function ProfilePanel({ employee, onClose }: { employee: Employee; onClose: () => void }) {
  const expertise = employee.skills.slice(0, 3);

  return (
    <motion.div
      key={employee.id}
      initial={{ x: 40, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: 40, opacity: 0 }}
      transition={{ type: "tween", duration: 0.2 }}
      className="flex flex-col bg-white border-l border-gray-100 w-[320px] shrink-0 overflow-y-auto"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
        <h2 className="text-sm font-semibold text-gray-900">Professional Profile</h2>
        <button
          onClick={onClose}
          className="p-1 rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Avatar */}
      <div className="flex flex-col items-center px-5 pt-6 pb-4">
        <img
          src={employee.avatar}
          alt={employee.name}
          className="w-24 h-24 rounded-2xl object-cover"
        />
        <h3 className="mt-4 text-xl font-bold text-gray-900 text-center">{employee.name}</h3>
        <p className="text-sm text-gray-500 text-center mt-0.5">{employee.title}</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 px-5 pb-4">
        <div className="rounded-xl border border-gray-100 p-3 text-center">
          <p className="text-[11px] uppercase tracking-wider text-gray-400 font-semibold">Performance</p>
          <p className="mt-1 text-lg font-bold text-gray-900">
            {(employee.satisfaction / 20).toFixed(1)}
            <span className="text-sm font-normal text-gray-400"> / 5.0</span>
          </p>
        </div>
        <div className="rounded-xl border border-gray-100 p-3 text-center">
          <p className="text-[11px] uppercase tracking-wider text-gray-400 font-semibold">Attendance</p>
          <p className="mt-1 text-lg font-bold text-gray-900">{employee.trainingCompletion}%</p>
        </div>
      </div>

      {/* Primary Expertise */}
      <div className="px-5 pb-4">
        <p className="text-[11px] uppercase tracking-wider text-gray-400 font-semibold mb-2">Primary Expertise</p>
        <div className="flex flex-wrap gap-2">
          {expertise.map((skill) => (
            <span
              key={skill}
              className="px-2.5 py-1 rounded-full border border-gray-200 text-xs text-gray-700 font-medium bg-white"
            >
              {skill}
            </span>
          ))}
        </div>
      </div>

      {/* Biography */}
      <div className="px-5 pb-4">
        <p className="text-[11px] uppercase tracking-wider text-gray-400 font-semibold mb-2">History & Biography</p>
        <p className="text-sm text-gray-600 leading-relaxed">
          {(employee as any).bio || (employee as any).biography || `${employee.name} serves as ${employee.title} in the ${employee.department} department at ${employee.location}.`}
        </p>
      </div>

      {/* Actions */}
      <div className="px-5 pt-2 pb-6 mt-auto flex items-center gap-2">
        <a
          href={`mailto:${employee.email}?subject=${encodeURIComponent("Story Connect Inquiry")}`}
          className="flex-1 py-2.5 rounded-xl bg-[#6B5B1E] hover:bg-[#5A4B17] text-white text-sm font-semibold text-center transition-colors inline-block"
        >
          Send Email
        </a>
        <a
          href={`/app/employees/${employee.id}`}
          className="px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
          title="View Full Profile"
        >
          Profile
        </a>
      </div>
    </motion.div>
  );
}

/* ─── Main Directory Page ────────────────────────────────── */
export default function EmployeesPage() {
  const [search, setSearch]         = useState("");
  const [department, setDepartment] = useState("All Departments");
  const [role, setRole]             = useState("All Roles");
  const [statusFilter, setStatusFilter] = useState<"Active" | "On Leave" | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [draft, setDraft] = useState<CreateEmployeePayload>({ name: "", email: "", title: "", departmentId: "", status: "Active" });
  const [formError, setFormError] = useState<string | null>(null);

  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { data, isLoading, isError } = useQuery<{ data: DirectoryEmployee[] }>({
    queryKey: ["employees"],
    queryFn: () => fetcher<{ data: DirectoryEmployee[] }>("/employees"),
  });
  const { data: deptData } = useQuery<{ data: { id: string; name: string }[] }>({
    queryKey: ["departments"],
    queryFn: () => fetcher<{ data: { id: string; name: string }[] }>("/departments"),
  });
  const createEmployee = useMutation({
    mutationFn: async (payload: CreateEmployeePayload) => (await api.post<CreateEmployeeResponse>("/employees", payload)).data,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["employees"] });
      setDraft({ name: "", email: "", title: "", departmentId: "", status: "Active" });
      setFormError(null);
      setShowAddForm(false);
    },
    onError: (error: unknown) => {
      const response = error as { response?: { data?: { message?: string } } };
      setFormError(response.response?.data?.message ?? "Employee could not be created. Please try again.");
    },
  });

  const rawAll = useMemo(() => data?.data ?? [], [data?.data]);
  
  // Scope by department if role is DEPARTMENT_MANAGER
  const all = useMemo(() => {
    if (user?.role === "DEPARTMENT_MANAGER") {
      return rawAll.filter((e) => e.department === (user.department ?? "Rooms"));
    }
    return rawAll;
  }, [rawAll, user?.role, user?.department]);

  const departments = useMemo(() => ["All Departments", ...Array.from(new Set((deptData?.data ?? []).map((d) => d.name).concat(all.map((e) => e.department))))], [all, deptData]);
  const departmentOptions = useMemo(() => {
    if (deptData?.data && deptData.data.length > 0) {
      return deptData.data.map((d) => ({ id: d.id, name: d.name }));
    }
    return Array.from(new Map(rawAll.map((employee) => [employee.departmentId, employee.department])).entries()).map(([id, name]) => ({ id, name }));
  }, [rawAll, deptData]);
  const roles       = useMemo(() => ["All Roles",       ...Array.from(new Set(all.map((e) => e.role)))],       [all]);

  const filtered = all.filter((emp) => {
    if (department !== "All Departments" && emp.department !== department) return false;
    if (role       !== "All Roles"       && emp.role       !== role)       return false;
    if (statusFilter) {
      const st = statusFromEmployee(emp);
      if (statusFilter === "Active"   && st === "On Leave")   return false;
      if (statusFilter === "On Leave" && st !== "On Leave")   return false;
    }
    return matchesSearch(emp, search);
  });

  const selectedEmployee = all.find((e) => e.id === selectedId) ?? null;

  const addEmployee = () => {
    setFormError(null);
    if (!draft.name.trim() || !draft.email.trim() || !draft.title.trim() || !draft.departmentId) {
      setFormError("Name, email, title, and department are required.");
      return;
    }
    createEmployee.mutate({ ...draft, name: draft.name.trim(), email: draft.email.trim(), title: draft.title.trim() });
  };

  const pageTitle = user?.role === "DEPARTMENT_MANAGER"
    ? `My Team (${user.department ?? "Rooms"} Department)`
    : user?.role === "EMPLOYEE"
    ? "Colleague Directory"
    : "Employee Directory";

  const canAddEmployee = user?.role === "ADMINISTRATOR" || user?.role === "HR_MANAGER";

  return (
    <div className="max-w-[1280px] mx-auto">
      {/* ── Page header ── */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{pageTitle}</h1>
          <p className="mt-1 text-sm text-gray-400">
            {user?.role === "DEPARTMENT_MANAGER"
              ? "Manage shift status, training progress, and performance for your direct reports."
              : "Manage your elite hospitality team across all global departments."}
          </p>
        </div>
        {canAddEmployee && (
          <button
            onClick={() => setShowAddForm((v) => !v)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#6B5B1E] hover:bg-[#5A4B17] text-white text-sm font-semibold transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Add Employee
          </button>
        )}
      </div>

      {/* ── Add form ── */}
      {showAddForm && (
        <div className="bg-white rounded-xl border border-gray-100 p-5 mb-4">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-gray-900">Add Professional</h2>
              <p className="text-xs text-gray-400 mt-0.5">Creates a persisted employee record.</p>
            </div>
            <button onClick={() => setShowAddForm(false)} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { placeholder: "Full name",  value: draft.name,  key: "name"  },
              { placeholder: "Email",      value: draft.email, key: "email" },
              { placeholder: "Title",      value: draft.title, key: "title" },
            ].map((f) => (
              <input
                key={f.key}
                placeholder={f.placeholder}
                value={f.value}
                disabled={createEmployee.isPending}
                onChange={(e) => setDraft({ ...draft, [f.key]: e.target.value })}
                className="h-10 rounded-lg border border-gray-200 px-3 text-sm outline-none focus:border-[#C9A227] focus:ring-1 focus:ring-[#C9A227]/30"
              />
            ))}
            <select
              value={draft.departmentId}
              disabled={createEmployee.isPending}
              onChange={(e) => setDraft({ ...draft, departmentId: e.target.value })}
              className="h-10 rounded-lg border border-gray-200 px-3 text-sm outline-none focus:border-[#C9A227]"
            >
              <option value="">Select department</option>
              {departmentOptions.map((option) => <option key={option.id} value={option.id}>{option.name}</option>)}
            </select>
          </div>
          {formError && <p className="mt-3 text-xs font-medium text-red-600">{formError}</p>}
          <button
            onClick={addEmployee}
            disabled={createEmployee.isPending}
            className="mt-3 px-4 py-2 rounded-lg bg-[#C9A227] hover:bg-[#B8921F] disabled:cursor-not-allowed disabled:opacity-60 text-white text-sm font-semibold transition-colors"
          >
            {createEmployee.isPending ? "Creating…" : "Create Employee"}
          </button>
        </div>
      )}

      {/* ── Main panel (table + slide-out) ── */}
      <div className="bg-white rounded-xl border border-gray-100 flex overflow-hidden" style={{ minHeight: 520 }}>
        {/* Table area */}
        <div className="flex-1 min-w-0">
          {/* Filter bar */}
          <div className="flex items-center gap-3 px-5 py-4 border-b border-gray-100 flex-wrap">
            {/* Search Input */}
            <div className="flex-1 min-w-[200px] max-w-sm">
              <input
                type="text"
                placeholder="Search staff by name, title, email..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full h-9 rounded-lg border border-gray-200 px-3 text-xs outline-none focus:border-[#C9A227] bg-white dark:bg-white/5"
              />
            </div>

            {/* Total Count */}
            <div className="mr-2 hidden sm:block">
              <span className="text-[10px] text-gray-400 uppercase tracking-wider font-semibold block">Total Staff</span>
              <span className="text-lg font-bold text-gray-900 dark:text-white">
                {isLoading ? "—" : filtered.length.toLocaleString()}
              </span>
            </div>

            <div className="h-8 w-px bg-gray-100 mx-1 hidden sm:block" />

            {/* Department */}
            <div className="flex flex-col gap-0.5">
              <span className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider">Department</span>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="h-9 rounded-lg border border-gray-200 px-2 text-xs outline-none focus:border-[#C9A227] bg-white dark:bg-white/5"
              >
                {departments.map((d) => <option key={d}>{d}</option>)}
              </select>
            </div>

            {/* Role */}
            <div className="flex flex-col gap-0.5">
              <span className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider">Role</span>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="h-9 rounded-lg border border-gray-200 px-2 text-xs outline-none focus:border-[#C9A227] bg-white dark:bg-white/5"
              >
                {roles.map((r) => <option key={r}>{r}</option>)}
              </select>
            </div>

            {/* Status toggle */}
            <div className="flex flex-col gap-0.5">
              <span className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider">Status</span>
              <div className="flex rounded-lg border border-gray-200 overflow-hidden text-xs">
                {["Active", "On Leave"].map((s) => (
                  <button
                    key={s}
                    onClick={() => setStatusFilter((v) => v === s ? null : s as "Active" | "On Leave")}
                    className={`px-2.5 py-2 font-medium transition-colors ${statusFilter === s ? "bg-gray-800 text-white" : "text-gray-500 hover:bg-gray-50"}`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Table */}
          {isError ? <div className="p-8 text-center text-sm text-red-600">Employee directory could not be loaded. Refresh the page and try again.</div> : <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100">
                  {["Professional", "Department", "Contact", "Joined", "Status", "Actions"].map((col) => (
                    <th key={col} className="px-5 py-3 text-left text-[11px] uppercase tracking-wider text-gray-400 font-semibold">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {isLoading
                  ? Array.from({ length: 5 }).map((_, i) => (
                      <tr key={i} className="border-b border-gray-50">
                        {Array.from({ length: 6 }).map((__, j) => (
                          <td key={j} className="px-5 py-4">
                            <div className="h-4 bg-gray-100 rounded animate-pulse w-24" />
                          </td>
                        ))}
                      </tr>
                    ))
                  : filtered.map((emp) => {
                      const status = statusFromEmployee(emp);
                      const sc = statusConfig[status] ?? { label: "Available", dot: "bg-gray-400", text: "text-gray-600" };
                      const isSelected = selectedId === emp.id;
                      return (
                        <tr
                          key={emp.id}
                          onClick={() => setSelectedId(isSelected ? null : emp.id)}
                          className={`border-b border-gray-50 cursor-pointer transition-colors ${isSelected ? "bg-[rgba(201,162,39,0.05)]" : "hover:bg-gray-50/70"}`}
                        >
                          {/* Professional */}
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              <img src={emp.avatar} alt={emp.name} className="w-9 h-9 rounded-full object-cover shrink-0" />
                              <div>
                                <p className="font-semibold text-gray-900 text-[13px] leading-tight">{emp.name}</p>
                                <p className="text-xs text-gray-400 leading-tight">{emp.title}</p>
                              </div>
                            </div>
                          </td>
                          {/* Department */}
                          <td className="px-5 py-4">
                            <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold uppercase tracking-wide ${deptBadge(emp.department)}`}>
                              {emp.department}
                            </span>
                          </td>
                          {/* Contact */}
                          <td className="px-5 py-4">
                            <p className="text-xs text-gray-700">{emp.email}</p>
                            <p className="text-xs text-gray-400">+1 234 567 8900</p>
                          </td>
                          {/* Joined */}
                          <td className="px-5 py-4 text-xs text-gray-700">
                            {joinedFromDate(emp.startDate)}
                          </td>
                          {/* Status */}
                          <td className="px-5 py-4">
                            <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${sc.text}`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${sc.dot}`} />
                              {sc.label}
                            </span>
                          </td>
                          {/* Actions */}
                          <td className="px-5 py-4">
                            <button
                              onClick={(e) => { e.stopPropagation(); setSelectedId(isSelected ? null : emp.id); }}
                              className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"
                            >
                              <MoreHorizontal className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
              </tbody>
            </table>
          </div>}

          {/* Pagination */}
          <div className="flex items-center justify-between px-5 py-3 border-t border-gray-100 text-xs text-gray-400">
            <span>Showing {filtered.length} of {all.length} members</span>
            <div className="flex items-center gap-1">
              <button className="w-7 h-7 flex items-center justify-center rounded-lg border border-gray-200 text-gray-400 hover:bg-gray-50">‹</button>
              <button className="w-7 h-7 flex items-center justify-center rounded-lg bg-[#C9A227] text-white font-semibold">1</button>
              <button className="w-7 h-7 flex items-center justify-center rounded-lg border border-gray-200 text-gray-400 hover:bg-gray-50">2</button>
              <button className="w-7 h-7 flex items-center justify-center rounded-lg border border-gray-200 text-gray-400 hover:bg-gray-50">›</button>
            </div>
          </div>
        </div>

        {/* Slide-out Profile Panel */}
        <AnimatePresence>
          {selectedEmployee && (
            <ProfilePanel employee={selectedEmployee} onClose={() => setSelectedId(null)} />
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
