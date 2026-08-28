import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Download, Search, ShieldCheck, RefreshCw, Loader2, AlertCircle, ChevronLeft, ChevronRight } from "lucide-react";
import { fetcher } from "@/services/api";
import { toast } from "sonner";

interface AuditEntry {
  id: string;
  createdAt: string;
  user: string;
  action: string;
  resource: string;
  ipAddress: string;
  details: string;
}

interface AuditLogsResponse {
  data: AuditEntry[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

const PAGE_LIMIT = 50;

export default function AdminAuditLogsPage() {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);

  // Debounce search so API isn't called on every keystroke
  const handleSearchChange = (val: string) => {
    setSearch(val);
    setPage(1);
    clearTimeout((window as any).__auditSearchTimer);
    (window as any).__auditSearchTimer = setTimeout(() => {
      setDebouncedSearch(val);
    }, 350);
  };

  const { data, isLoading, isError, refetch, isFetching } = useQuery<AuditLogsResponse>({
    queryKey: ["admin-audit-logs", page, debouncedSearch],
    queryFn: () => {
      const params = new URLSearchParams();
      params.set("page", String(page));
      params.set("limit", String(PAGE_LIMIT));
      if (debouncedSearch) params.set("search", debouncedSearch);
      return fetcher<AuditLogsResponse>(`/admin/audit-logs?${params.toString()}`);
    },
    staleTime: 15_000,
  });

  const logs = data?.data ?? [];
  const meta = data?.meta;

  const handleExportCSV = () => {
    if (logs.length === 0) {
      toast.error("No audit logs to export");
      return;
    }
    const headers = ["ID", "Timestamp", "User/Actor", "Action", "Resource", "IP Address", "Details"];
    const rows = logs.map((l) => [
      `"${l.id}"`,
      `"${new Date(l.createdAt).toLocaleString()}"`,
      `"${l.user.replace(/"/g, '""')}"`,
      `"${l.action}"`,
      `"${l.resource}"`,
      `"${l.ipAddress}"`,
      `"${(l.details || "").replace(/"/g, '""')}"`,
    ]);
    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `story-connect-audit-logs-p${page}-${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success(`Audit ledger page ${page} exported to CSV`);
  };

  return (
    <div className="max-w-[1280px] mx-auto space-y-6 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs text-[#C9A227] font-bold uppercase tracking-wider">Super Admin â€¢ Security</p>
          <h1 className="text-3xl font-extrabold text-gray-900 mt-1">Security &amp; Audit Logs Ledger</h1>
          <p className="text-sm text-gray-500 mt-1">
            Immutable, real-time database security ledger auditing all administrative actions, authentication attempts, and API transactions.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => refetch()}
            disabled={isFetching}
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 text-xs font-semibold shadow-xs cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? "animate-spin text-[#C9A227]" : ""}`} />
            Refresh
          </button>
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gray-900 hover:bg-gray-800 text-white text-xs font-semibold shadow-xs cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Export Page (CSV)
          </button>
        </div>
      </div>

      <div className="bg-[#1A1D20] text-white rounded-2xl p-6 shadow-xl space-y-4 border border-white/10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <span className="font-mono font-bold text-xs text-gray-300">LIVE DATABASE AUDIT LEDGER</span>
              <span className="text-[10px] text-gray-400 block font-mono">
                Prisma AuditLog â€¢ Verified Persisted State
                {meta ? ` â€¢ ${meta.total.toLocaleString()} total records` : ""}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 bg-white/5 rounded-xl px-3 py-1.5 border border-white/10 w-full sm:w-72">
            <Search className="w-4 h-4 text-gray-400 shrink-0" />
            <input
              type="text"
              value={search}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Search audit logs..."
              className="bg-transparent text-xs text-white outline-none placeholder:text-gray-500 w-full"
            />
          </div>
        </div>

        {isLoading ? (
          <div className="py-16 text-center text-gray-400 flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-[#C9A227]" />
            <span className="font-mono text-xs">Querying security audit recordsâ€¦</span>
          </div>
        ) : isError ? (
          <div className="py-12 text-center text-rose-400 font-mono text-xs flex items-center justify-center gap-2">
            <AlertCircle className="w-4 h-4" />
            <span>Failed to query audit ledger from server.</span>
          </div>
        ) : logs.length === 0 ? (
          <div className="py-16 text-center text-gray-400 font-mono text-xs">
            No audit logs found matching criteria.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left font-mono text-xs">
              <thead>
                <tr className="border-b border-white/10 text-[10px] text-gray-400 uppercase tracking-wider">
                  <th className="pb-3">TIMESTAMP</th>
                  <th className="pb-3">USER / ACTOR</th>
                  <th className="pb-3">ACTION</th>
                  <th className="pb-3">RESOURCE</th>
                  <th className="pb-3">IP ADDRESS</th>
                  <th className="pb-3">DETAILS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-white/5 transition-colors">
                    <td className="py-3 text-gray-400 whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString("en-US", {
                        dateStyle: "short",
                        timeStyle: "medium",
                      })}
                    </td>
                    <td className="py-3 font-bold text-[#C9A227]">{log.user}</td>
                    <td className="py-3 font-semibold text-gray-200">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/20">
                        {log.action}
                      </span>
                    </td>
                    <td className="py-3 text-gray-400">{log.resource}</td>
                    <td className="py-3 text-gray-400">{log.ipAddress}</td>
                    <td className="py-3 text-gray-300 max-w-xs truncate">{log.details || "â€”"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Server-side pagination controls */}
        {meta && meta.totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-white/10 pt-4">
            <span className="font-mono text-[10px] text-gray-400">
              Page {meta.page} of {meta.totalPages} &nbsp;â€¢&nbsp; {meta.total.toLocaleString()} total records
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1 || isFetching}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white/10 hover:bg-white/20 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> Prev
              </button>
              <button
                onClick={() => setPage((p) => Math.min(meta.totalPages, p + 1))}
                disabled={page >= meta.totalPages || isFetching}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white/10 hover:bg-white/20 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors"
              >
                Next <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

