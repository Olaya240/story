import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import {
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Filter,
  Key,
  Layers,
  Lock,
  Plus,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  SlidersHorizontal,
  Upload,
  UserCheck,
  Bot,
  Loader2,
  AlertCircle,
  ExternalLink,
} from "lucide-react";
import { fetcher } from "@/services/api";
import { toast } from "sonner";

interface EmployeeRow {
  id: string;
  name: string;
  email: string;
  title: string;
  department: string;
  role: string;
  status: string;
  avatar: string | null;
  location?: string | null;
}

interface AuditLogRow {
  id: string;
  action: string;
  resource: string;
  user: string;
  createdAt: string;
  details: string;
}

export default function AdminPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 8;

  // Real Database Queries
  const { data: employeesResp, isLoading: isEmployeesLoading } = useQuery<{ data: EmployeeRow[] }>({
    queryKey: ["admin-employees-list"],
    queryFn: () => fetcher<{ data: EmployeeRow[] }>("/employees"),
  });

  const { data: auditLogsResp, isLoading: isAuditLoading } = useQuery<{ data: AuditLogRow[] }>({
    queryKey: ["admin-recent-audit-logs"],
    queryFn: () => fetcher<{ data: AuditLogRow[] }>("/admin/audit-logs?limit=5"),
  });

  const { data: deptsResp } = useQuery<{ data: { id: string; name: string; employeeCount: number }[] }>({
    queryKey: ["departments"],
    queryFn: () => fetcher<{ data: { id: string; name: string; employeeCount: number }[] }>("/departments"),
  });

  const allEmployees = employeesResp?.data ?? [];
  const auditLogs = auditLogsResp?.data ?? [];
  const departments = deptsResp?.data ?? [];

  const filteredEmployees = allEmployees.filter(
    (e) =>
      e.name.toLowerCase().includes(search.toLowerCase()) ||
      e.email.toLowerCase().includes(search.toLowerCase()) ||
      e.department?.toLowerCase().includes(search.toLowerCase()) ||
      e.role?.toLowerCase().includes(search.toLowerCase())
  );

  const totalPages = Math.ceil(filteredEmployees.length / pageSize) || 1;
  const paginatedEmployees = filteredEmployees.slice((page - 1) * pageSize, page * pageSize);

  const handleExportEmployees = () => {
    if (allEmployees.length === 0) {
      toast.error("No employee records to export");
      return;
    }
    const headers = ["ID", "Name", "Email", "Role", "Department", "Title", "Status"];
    const rows = allEmployees.map((e) => [
      `"${e.id}"`,
      `"${e.name}"`,
      `"${e.email}"`,
      `"${e.role}"`,
      `"${e.department}"`,
      `"${e.title}"`,
      `"${e.status}"`,
    ]);
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const link = document.createElement("a");
    link.setAttribute("href", encodeURI(csvContent));
    link.setAttribute("download", `story-connect-users-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("User identity directory exported to CSV");
  };

  return (
    <div className="max-w-[1280px] mx-auto space-y-8 pb-12">
      {/* â”€â”€ Page Header & Quick Navigation â”€â”€ */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[#C9A227] font-bold uppercase tracking-wider mb-1">
            Super Admin â€¢ Central Administration
          </p>
          <h1 className="text-3xl font-extrabold text-gray-900">Enterprise System Control</h1>
          <p className="text-sm text-gray-500 mt-1 max-w-2xl leading-relaxed">
            Govern verified user identities, RBAC access policies, organizational departments, and real-time security audit trails.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={handleExportEmployees}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 text-xs font-semibold transition-all shadow-xs cursor-pointer"
          >
            <Download className="w-4 h-4 text-gray-500" />
            Export Directory (CSV)
          </button>
          <Link
            to="/app/departments"
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#C9A227] hover:bg-[#B8921F] text-white text-xs font-bold transition-all shadow-xs"
          >
            <Building2 className="w-4 h-4" />
            Manage Departments
          </Link>
        </div>
      </div>

      {/* ── Admin Modules Quick Cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Link
          to="/app/roles"
          className="bg-white p-5 rounded-2xl border border-gray-100 shadow-2xs hover:shadow-md transition-all flex items-center justify-between group"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-[#8B7319] flex items-center justify-center">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <p className="font-bold text-sm text-gray-900 group-hover:text-[#C9A227] transition-colors">
                Roles &amp; RBAC
              </p>
              <p className="text-[11px] text-gray-400">Fixed access policies</p>
            </div>
          </div>
          <ExternalLink className="w-4 h-4 text-gray-300 group-hover:text-[#C9A227]" />
        </Link>

        <Link
          to="/app/departments"
          className="bg-white p-5 rounded-2xl border border-gray-100 shadow-2xs hover:shadow-md transition-all flex items-center justify-between group"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <p className="font-bold text-sm text-gray-900 group-hover:text-[#C9A227] transition-colors">
                Departments ({departments.length})
              </p>
              <p className="text-[11px] text-gray-400">Business unit hierarchy</p>
            </div>
          </div>
          <ExternalLink className="w-4 h-4 text-gray-300 group-hover:text-[#C9A227]" />
        </Link>

        <Link
          to="/app/audit-logs"
          className="bg-white p-5 rounded-2xl border border-gray-100 shadow-2xs hover:shadow-md transition-all flex items-center justify-between group"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <p className="font-bold text-sm text-gray-900 group-hover:text-[#C9A227] transition-colors">
                Security Ledger
              </p>
              <p className="text-[11px] text-gray-400">Full audit log stream</p>
            </div>
          </div>
          <ExternalLink className="w-4 h-4 text-gray-300 group-hover:text-[#C9A227]" />
        </Link>

        <Link
          to="/app/ai-settings"
          className="bg-white p-5 rounded-2xl border border-gray-100 shadow-2xs hover:shadow-md transition-all flex items-center justify-between group"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <p className="font-bold text-sm text-gray-900 group-hover:text-[#C9A227] transition-colors">
                AI Parameters
              </p>
              <p className="text-[11px] text-gray-400">LLM routing &amp; RAG</p>
            </div>
          </div>
          <ExternalLink className="w-4 h-4 text-gray-300 group-hover:text-[#C9A227]" />
        </Link>
      </div>

      {/* â”€â”€ Section 1: Real Identity Management Table Card â”€â”€ */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-100 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FAF5E6] text-[#8B7319] flex items-center justify-center">
              <Key className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900">User Identity Directory</h2>
              <p className="text-xs text-gray-400 mt-0.5">
                {allEmployees.length} registered employee records across {departments.length} departments.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 bg-gray-50 rounded-xl px-3 py-2 border border-gray-200 w-full sm:w-72">
            <Filter className="w-4 h-4 text-gray-400 shrink-0" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by name, role, department..."
              className="bg-transparent text-xs text-gray-800 outline-none w-full"
            />
          </div>
        </div>

        {/* Identity Table */}
        {isEmployeesLoading ? (
          <div className="py-16 text-center text-gray-400 flex items-center justify-center gap-2">
            <Loader2 className="w-5 h-5 animate-spin text-[#C9A227]" />
            <span className="text-xs font-semibold">Querying live employee records from databaseâ€¦</span>
          </div>
        ) : paginatedEmployees.length === 0 ? (
          <div className="py-12 text-center text-xs text-gray-400">
            No employee records match the search filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-100 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                  <th className="pb-3 pl-2">USER IDENTITY</th>
                  <th className="pb-3">ACCESS ROLE</th>
                  <th className="pb-3">DEPARTMENT</th>
                  <th className="pb-3">TITLE / POSITION</th>
                  <th className="pb-3">STATUS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-xs">
                {paginatedEmployees.map((u) => (
                  <tr key={u.id} className="hover:bg-gray-50/60 transition-colors">
                    {/* User Identity */}
                    <td className="py-3.5 pl-2">
                      <div className="flex items-center gap-3">
                        <img
                          src={
                            u.avatar ||
                            "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=120&q=80"
                          }
                          alt={u.name}
                          className="w-8 h-8 rounded-full object-cover shrink-0 border border-gray-100"
                        />
                        <div>
                          <p className="font-bold text-gray-900 leading-tight">{u.name}</p>
                          <p className="text-[11px] text-gray-400 leading-tight">{u.email}</p>
                        </div>
                      </div>
                    </td>

                    {/* Access Role */}
                    <td className="py-3.5">
                      <span
                        className={`px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider ${
                          u.role === "ADMINISTRATOR"
                            ? "bg-purple-50 text-purple-700 border border-purple-200"
                            : u.role === "HR_MANAGER"
                            ? "bg-amber-50 text-[#8B7319] border border-amber-200"
                            : u.role === "DEPARTMENT_MANAGER"
                            ? "bg-blue-50 text-blue-700 border border-blue-200"
                            : "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {u.role || "EMPLOYEE"}
                      </span>
                    </td>

                    {/* Department */}
                    <td className="py-3.5 font-semibold text-gray-800">{u.department || "General"}</td>

                    {/* Title */}
                    <td className="py-3.5 text-gray-600">{u.title || "Staff"}</td>

                    {/* Compliance Status */}
                    <td className="py-3.5">
                      <span
                        className={`inline-flex items-center gap-1.5 font-semibold text-xs ${
                          u.status === "Active" || u.status === "Verified"
                            ? "text-emerald-600"
                            : "text-amber-600"
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            u.status === "Active" || u.status === "Verified"
                              ? "bg-emerald-500"
                              : "bg-amber-500"
                          }`}
                        />
                        {u.status || "Active"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Footer Pagination */}
        <div className="flex items-center justify-between pt-4 border-t border-gray-100 text-xs text-gray-400">
          <span>
            Showing {(page - 1) * pageSize + 1}-
            {Math.min(page * pageSize, filteredEmployees.length)} of {filteredEmployees.length} entries
          </span>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="w-8 h-8 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-2 text-xs font-semibold text-gray-600">
              {page} / {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="w-8 h-8 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* â”€â”€ Section 2: Real Database Security & Audit Logs (Dark Slate Card) â”€â”€ */}
      <div className="bg-[#1A1D20] text-white rounded-3xl p-6 sm:p-8 shadow-xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#C9A227]/20 text-[#C9A227] flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold">Recent Security Audit Stream</h2>
              <p className="text-xs text-gray-400 mt-0.5">
                Real-time stream of administrative and security events from Prisma AuditLog.
              </p>
            </div>
          </div>

          <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold uppercase tracking-wider self-start sm:self-auto flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            LIVE AUDIT ACTIVE
          </span>
        </div>

        {/* Live Database Audit Stream */}
        {isAuditLoading ? (
          <div className="py-8 text-center text-gray-400 text-xs font-mono">
            Loading recent audit ledger recordsâ€¦
          </div>
        ) : auditLogs.length === 0 ? (
          <div className="py-8 text-center text-gray-400 text-xs font-mono">
            No audit records logged yet.
          </div>
        ) : (
          <div className="space-y-2.5 font-mono text-xs">
            {auditLogs.slice(0, 5).map((log) => (
              <div
                key={log.id}
                className="bg-white/5 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 border border-white/5 hover:bg-white/10 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <span className="text-gray-400 text-[11px] shrink-0">
                    {new Date(log.createdAt).toLocaleTimeString()}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-bold text-[10px]">
                    {log.action}
                  </span>
                  <span className="text-[#C9A227] font-semibold">{log.user}</span>
                  <span className="text-gray-400 text-[11px]">{log.resource}</span>
                </div>
                <span className="text-gray-300 text-[11px] truncate max-w-sm">{log.details || "â€”"}</span>
              </div>
            ))}
          </div>
        )}

        {/* View Full Ledger Button */}
        <Link
          to="/app/audit-logs"
          className="block w-full py-3 text-center rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-white transition-colors border border-white/10 cursor-pointer"
        >
          View Full Paginated Compliance Ledger →
        </Link>
      </div>
    </div>
  );
}

