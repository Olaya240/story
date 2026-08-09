import { useState } from "react";
import {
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
  UserCheck
} from "lucide-react";

/* ─── Identity Users ────────────────────────────────────────── */
const initialUsers = [
  {
    id: "u1",
    name: "Eleanor Vance",
    email: "evance@storyconnect.com",
    avatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=120&q=80",
    role: "PROPERTY MANAGER",
    roleTone: "gray",
    property: "The Ritz-Carlton, Paris",
    status: "Verified",
    statusTone: "green",
  },
  {
    id: "u2",
    name: "Marcus Wei",
    email: "mwei@storyconnect.com",
    avatar: "https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=120&q=80",
    role: "BRAND STRATEGIST",
    roleTone: "gold",
    property: "Global Marketing",
    status: "Pending Review",
    statusTone: "amber",
  },
  {
    id: "u3",
    name: "Arthur Pendelton",
    email: "apend@storyconnect.com",
    avatar: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=120&q=80",
    role: "IT DIRECTOR",
    roleTone: "gray",
    property: "Operations HQ",
    status: "Verified",
    statusTone: "green",
  },
];

export default function AdminPage() {
  const [users, setUsers] = useState(initialUsers);
  const [brandGold, setBrandGold] = useState("#C9A227");
  const [opacityIndex, setOpacityIndex] = useState(70);
  const [integrations, setIntegrations] = useState({
    workday: true,
    cornerstone: true,
    opera: false,
  });

  const toggleIntegration = (key: keyof typeof integrations) => {
    setIntegrations((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="max-w-[1280px] mx-auto space-y-8 pb-12">
      {/* ── Page Header & Breadcrumb ── */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-gray-400 font-medium mb-1">
            Management <span className="mx-1">•</span> <span className="text-gray-900 font-semibold">Admin Panel</span>
          </p>
          <h1 className="text-3xl font-bold text-gray-900">System Control</h1>
          <p className="text-sm text-gray-400 mt-1 max-w-2xl leading-relaxed">
            Configure enterprise-grade parameters, manage global identities, and monitor cross-platform security logs.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-3 shrink-0">
          <button className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 text-xs font-semibold transition-all shadow-sm">
            <Download className="w-4 h-4 text-gray-500" />
            Export Logs
          </button>
          <button className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#6B5B1E] hover:bg-[#5A4B17] text-white text-xs font-bold transition-all shadow-sm">
            <Plus className="w-4 h-4" />
            Add Property
          </button>
        </div>
      </div>

      {/* ── Section 1: Identity Management Table Card ── */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-100 shadow-sm space-y-6">
        {/* Card Title Bar */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FAF5E6] text-[#8B7319] flex items-center justify-center">
              <Key className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900">Identity Management</h2>
              <p className="text-xs text-gray-400 mt-0.5">Manage 1,248 active users across 12 properties.</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button className="p-2 rounded-xl border border-gray-200 text-gray-500 hover:bg-gray-50 transition-colors">
              <Filter className="w-4 h-4" />
            </button>
            <button className="p-2 rounded-xl border border-gray-200 text-gray-500 hover:bg-gray-50 transition-colors">
              <SlidersHorizontal className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Identity Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-100 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                <th className="pb-3 pl-2">USER IDENTITY</th>
                <th className="pb-3">ACCESS ROLE</th>
                <th className="pb-3">ASSIGNED PROPERTY</th>
                <th className="pb-3">COMPLIANCE STATUS</th>
                <th className="pb-3 text-right pr-2">ACTIONS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-xs">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-gray-50/60 transition-colors">
                  {/* User Identity */}
                  <td className="py-4 pl-2">
                    <div className="flex items-center gap-3">
                      <img src={u.avatar} alt={u.name} className="w-9 h-9 rounded-full object-cover shrink-0" />
                      <div>
                        <p className="font-bold text-gray-900 leading-tight">{u.name}</p>
                        <p className="text-[11px] text-gray-400 leading-tight">{u.email}</p>
                      </div>
                    </div>
                  </td>

                  {/* Access Role */}
                  <td className="py-4">
                    <span
                      className={`px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider ${
                        u.roleTone === "gold"
                          ? "bg-[#FAF5E6] text-[#8B7319] border border-[#F0E4C3]"
                          : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {u.role}
                    </span>
                  </td>

                  {/* Assigned Property */}
                  <td className="py-4 font-semibold text-gray-800">{u.property}</td>

                  {/* Compliance Status */}
                  <td className="py-4">
                    <span
                      className={`inline-flex items-center gap-1.5 font-semibold text-xs ${
                        u.statusTone === "green" ? "text-emerald-600" : "text-amber-600"
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          u.statusTone === "green" ? "bg-emerald-500" : "bg-amber-500"
                        }`}
                      />
                      {u.status}
                    </span>
                  </td>

                  {/* Actions */}
                  <td className="py-4 text-right pr-2">
                    <button className="text-xs font-semibold text-[#C9A227] hover:underline">Edit</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Footer Pagination */}
        <div className="flex items-center justify-between pt-4 border-t border-gray-100 text-xs text-gray-400">
          <span>Showing 1-10 of 1,248 entries</span>
          <div className="flex items-center gap-1">
            <button className="w-8 h-8 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 flex items-center justify-center">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button className="w-8 h-8 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 flex items-center justify-center">
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* ── Middle Row: Brand Visual Identity & Integrations (2 Cards Grid) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Brand Visual Identity */}
        <div className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-8 border border-gray-100 shadow-sm space-y-6">
          <div className="flex items-center gap-3 border-b border-gray-100 pb-4">
            <div className="w-10 h-10 rounded-xl bg-[#FAF5E6] text-[#8B7319] flex items-center justify-center">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900">Brand Visual Identity</h2>
              <p className="text-xs text-gray-400 mt-0.5">Global overrides for luxury styling and asset distribution.</p>
            </div>
          </div>

          <div className="space-y-6">
            {/* Primary Brand Gold */}
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-2">Primary Brand Gold</label>
              <div className="flex items-center gap-3 max-w-sm">
                <div className="w-4 h-10 rounded-md bg-[#C9A227] shrink-0" />
                <input
                  type="text"
                  value={brandGold}
                  onChange={(e) => setBrandGold(e.target.value)}
                  className="flex-1 h-11 px-4 rounded-xl border border-gray-200 bg-gray-50/70 text-xs font-mono font-bold text-gray-900 outline-none focus:border-[#C9A227] focus:bg-white transition-all"
                />
              </div>
              <p className="text-[11px] text-gray-400 mt-1.5 leading-relaxed">
                This color dictates buttons, active navigation states, and premium highlights system-wide.
              </p>
            </div>

            {/* Glass Opacity Index */}
            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="text-xs font-bold text-gray-700">Glass Opacity Index</label>
                <span className="text-xs font-bold text-[#C9A227]">{opacityIndex}%</span>
              </div>
              <input
                type="range"
                min={10}
                max={90}
                value={opacityIndex}
                onChange={(e) => setOpacityIndex(Number(e.target.value))}
                className="w-full accent-[#C9A227] cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-gray-400 font-medium mt-1">
                <span>Minimal (10%)</span>
                <span>Editorial (70%)</span>
                <span>Deep (90%)</span>
              </div>
            </div>

            {/* Upload Custom Logotype Dropzone */}
            <div className="border-2 border-dashed border-[#F0E4C3] bg-[#FAF5E6]/40 rounded-2xl p-6 text-center space-y-3">
              <div className="w-10 h-10 rounded-full bg-[#FAF5E6] text-[#8B7319] flex items-center justify-center mx-auto">
                <Upload className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-gray-900">Upload Custom Logotype</p>
                <p className="text-[11px] text-gray-400 mt-0.5">Supported formats: SVG, PNG (Transparent). Max size 2MB.</p>
              </div>
              <button className="px-5 py-2 rounded-xl border border-gray-200 bg-white text-xs font-semibold text-gray-700 hover:bg-gray-50 transition-colors shadow-sm">
                Select Files
              </button>
            </div>
          </div>
        </div>

        {/* Right: Integrations */}
        <div className="lg:col-span-5 bg-white rounded-3xl p-6 sm:p-8 border border-gray-100 shadow-sm flex flex-col justify-between space-y-6">
          <div>
            <div className="flex items-center gap-3 border-b border-gray-100 pb-4 mb-6">
              <div className="w-10 h-10 rounded-xl bg-[#FAF5E6] text-[#8B7319] flex items-center justify-center">
                <Layers className="w-5 h-5" />
              </div>
              <h2 className="text-xl font-bold text-gray-900">Integrations</h2>
            </div>

            <div className="space-y-4">
              {/* Row 1: Workday HRIS */}
              <div className="bg-gray-50/70 rounded-2xl p-4 border border-gray-100 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-gray-900">Workday HRIS</p>
                  <p className="text-[10px] text-emerald-600 font-semibold mt-0.5">Connected</p>
                </div>
                <button
                  type="button"
                  onClick={() => toggleIntegration("workday")}
                  className={`w-11 h-6 rounded-full transition-colors relative ${
                    integrations.workday ? "bg-[#C9A227]" : "bg-gray-200"
                  }`}
                >
                  <span
                    className={`w-4 h-4 rounded-full bg-white absolute top-1 transition-transform ${
                      integrations.workday ? "translate-x-6" : "translate-x-1"
                    }`}
                  />
                </button>
              </div>

              {/* Row 2: Cornerstone LMS */}
              <div className="bg-gray-50/70 rounded-2xl p-4 border border-gray-100 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-gray-900">Cornerstone LMS</p>
                  <p className="text-[10px] text-emerald-600 font-semibold mt-0.5">Connected</p>
                </div>
                <button
                  type="button"
                  onClick={() => toggleIntegration("cornerstone")}
                  className={`w-11 h-6 rounded-full transition-colors relative ${
                    integrations.cornerstone ? "bg-[#C9A227]" : "bg-gray-200"
                  }`}
                >
                  <span
                    className={`w-4 h-4 rounded-full bg-white absolute top-1 transition-transform ${
                      integrations.cornerstone ? "translate-x-6" : "translate-x-1"
                    }`}
                  />
                </button>
              </div>

              {/* Row 3: Opera PMS */}
              <div className="bg-gray-50/70 rounded-2xl p-4 border border-gray-100 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-gray-900">Opera PMS</p>
                  <p className="text-[10px] text-gray-400 font-semibold mt-0.5">Disconnected</p>
                </div>
                <button
                  type="button"
                  onClick={() => toggleIntegration("opera")}
                  className={`w-11 h-6 rounded-full transition-colors relative ${
                    integrations.opera ? "bg-[#C9A227]" : "bg-gray-200"
                  }`}
                >
                  <span
                    className={`w-4 h-4 rounded-full bg-white absolute top-1 transition-transform ${
                      integrations.opera ? "translate-x-6" : "translate-x-1"
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>

          <button className="w-full py-3 rounded-2xl border border-gray-200 text-xs font-bold text-gray-700 hover:bg-gray-50 transition-colors">
            Browse Marketplace
          </button>
        </div>
      </div>

      {/* ── Section 3: Security & Audit Logs (Dark Slate Card) ── */}
      <div className="bg-[#1A1D20] text-white rounded-3xl p-6 sm:p-8 shadow-xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#C9A227]/20 text-[#C9A227] flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold">Security & Audit Logs</h2>
              <p className="text-xs text-gray-400 mt-0.5">Real-time monitoring of system-wide administrative actions.</p>
            </div>
          </div>

          <span className="px-3 py-1 rounded-full bg-rose-500/20 text-rose-400 border border-rose-500/30 text-[10px] font-bold uppercase tracking-wider self-start sm:self-auto flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
            LIVE SHIELD ACTIVE
          </span>
        </div>

        {/* Terminal Log Rows */}
        <div className="space-y-3 font-mono text-xs">
          {/* Row 1 */}
          <div className="bg-white/5 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center gap-3 border border-white/5">
            <span className="text-gray-400 shrink-0">14:22:10</span>
            <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-bold text-[10px]">
              [SUCCESS]
            </span>
            <p className="text-gray-200">
              User <span className="text-[#C9A227]">@julian_thorne</span> modified global CSS variable <code className="text-gray-300">--brand-gold</code>
            </p>
          </div>

          {/* Row 2 */}
          <div className="bg-white/5 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center gap-3 border border-white/5">
            <span className="text-gray-400 shrink-0">14:15:45</span>
            <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-bold text-[10px]">
              [SUCCESS]
            </span>
            <p className="text-gray-200">
              Automated sync with <span className="text-[#C9A227]">Workday HRIS</span> completed. 14 new records added.
            </p>
          </div>

          {/* Row 3 */}
          <div className="bg-white/5 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center gap-3 border border-white/5">
            <span className="text-gray-400 shrink-0">13:58:02</span>
            <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-400 font-bold text-[10px]">
              [ALERT]
            </span>
            <p className="text-gray-200">
              Multiple failed login attempts from IP <span className="text-rose-400">192.168.1.104</span>. Connection throttled.
            </p>
          </div>
        </div>

        {/* View Full Ledger Button */}
        <button className="w-full py-3 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-white transition-colors border border-white/10">
          View Full Compliance Ledger
        </button>
      </div>
    </div>
  );
}
