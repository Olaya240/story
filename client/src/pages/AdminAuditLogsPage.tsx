import { useState } from "react";
import { Download, Filter, Search, ShieldCheck, Terminal } from "lucide-react";

interface AuditEntry {
  id: string;
  timestamp: string;
  user: string;
  role: string;
  action: string;
  module: string;
  ipAddress: string;
  status: "SUCCESS" | "ALERT" | "THROTTLED";
  details: string;
}

const initialLogs: AuditEntry[] = [
  { id: "log-1", timestamp: "2026-06-26 14:22:10", user: "Arthur Pendelton", role: "ADMINISTRATOR", action: "UPDATE_BRAND_THEME", module: "SETTINGS", ipAddress: "192.168.1.45", status: "SUCCESS", details: "Modified CSS variable --brand-gold to #C9A227" },
  { id: "log-2", timestamp: "2026-06-26 14:15:45", user: "SYSTEM_AUTO", role: "SYSTEM", action: "WORKDAY_SYNC", module: "INTEGRATION", ipAddress: "10.0.0.1", status: "SUCCESS", details: "Workday HRIS sync completed. 14 new records imported." },
  { id: "log-3", timestamp: "2026-06-26 13:58:02", user: "UNKNOWN", role: "GUEST", action: "FAILED_LOGIN", module: "AUTH", ipAddress: "192.168.1.104", status: "ALERT", details: "Multiple failed password attempts. IP throttled for 15 minutes." },
  { id: "log-4", timestamp: "2026-06-26 11:40:22", user: "Sophia Laurent", role: "HR_MANAGER", action: "CREATE_SURVEY", module: "SURVEYS", ipAddress: "192.168.1.12", status: "SUCCESS", details: "Published June Employee Pulse Survey to 1,482 users." },
  { id: "log-5", timestamp: "2026-06-26 10:15:00", user: "Redoine El Fakir", role: "DEPARTMENT_MANAGER", action: "ASSIGN_TRAINING", module: "TRAINING", ipAddress: "192.168.1.88", status: "SUCCESS", details: "Assigned Luxury Service Recovery course to Rooms team." },
];

export default function AdminAuditLogsPage() {
  const [logs] = useState(initialLogs);
  const [search, setSearch] = useState("");

  const filtered = logs.filter(
    (l) =>
      l.user.toLowerCase().includes(search.toLowerCase()) ||
      l.action.toLowerCase().includes(search.toLowerCase()) ||
      l.details.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="max-w-[1280px] mx-auto space-y-6 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs text-[#C9A227] font-bold uppercase tracking-wider">Super Admin • Security</p>
          <h1 className="text-3xl font-extrabold text-gray-900 mt-1">Security & Audit Logs Ledger</h1>
          <p className="text-sm text-gray-500 mt-1">
            Immutable, real-time security ledger auditing all administrative actions, authentication attempts, and API transactions.
          </p>
        </div>

        <button className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 text-xs font-semibold shadow-xs">
          <Download className="w-4 h-4" />
          Export Audit Ledger (CSV)
        </button>
      </div>

      <div className="bg-[#1A1D20] text-white rounded-2xl p-6 shadow-xl space-y-4 border border-white/10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <span className="font-mono font-bold text-xs text-gray-300">LIVE SHIELD MONITOR ACTIVE</span>
          </div>

          <div className="flex items-center gap-2 bg-white/5 rounded-xl px-3 py-1.5 border border-white/10 w-full sm:w-72">
            <Search className="w-4 h-4 text-gray-400 shrink-0" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search audit logs..."
              className="bg-transparent text-xs text-white outline-none placeholder:text-gray-500 w-full"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left font-mono text-xs">
            <thead>
              <tr className="border-b border-white/10 text-[10px] text-gray-400 uppercase tracking-wider">
                <th className="pb-3">TIMESTAMP</th>
                <th className="pb-3">USER / ACTOR</th>
                <th className="pb-3">ACTION</th>
                <th className="pb-3">MODULE</th>
                <th className="pb-3">STATUS</th>
                <th className="pb-3">DETAILS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filtered.map((log) => (
                <tr key={log.id} className="hover:bg-white/5 transition-colors">
                  <td className="py-3 text-gray-400">{log.timestamp}</td>
                  <td className="py-3 font-bold text-[#C9A227]">{log.user}</td>
                  <td className="py-3 font-semibold text-gray-200">{log.action}</td>
                  <td className="py-3 text-gray-400">{log.module}</td>
                  <td className="py-3">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        log.status === "SUCCESS"
                          ? "bg-emerald-500/20 text-emerald-400"
                          : log.status === "ALERT"
                          ? "bg-rose-500/20 text-rose-400"
                          : "bg-amber-500/20 text-amber-400"
                      }`}
                    >
                      [{log.status}]
                    </span>
                  </td>
                  <td className="py-3 text-gray-300 max-w-xs truncate">{log.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
