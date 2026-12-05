import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Bell,
  Check,
  ChevronDown,
  CreditCard,
  Globe,
  Lock,
  Moon,
  Shield,
  Sliders,
  User,
  UserCheck,
  Loader2,
  AlertCircle,
  Building2,
  Calendar,
  Sparkles,
  KeyRound,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { api, fetcher } from "@/services/api";
import { toast } from "sonner";

interface UserProfileData {
  id: string;
  name: string;
  email: string;
  title: string;
  department: string;
  departmentId?: string;
  role: string;
  avatar?: string | null;
  biography?: string | null;
  phone?: string | null;
  location?: string | null;
  createdAt: string;
}

export default function SettingsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<"general" | "security" | "notifications" | "billing">("general");
  const [darkMode, setDarkMode] = useState(false);
  const [compactView, setCompactView] = useState(false);
  const [autoTranslate, setAutoTranslate] = useState(true);

  // Fetch real database profile
  const { data: profileResp, isLoading, isError } = useQuery<{ profile: UserProfileData }>({
    queryKey: ["my-profile"],
    queryFn: () => fetcher<{ profile: UserProfileData }>("/profile/me"),
  });

  const profile = profileResp?.profile;

  const [form, setForm] = useState({
    name: "",
    email: "",
    biography: "",
    phone: "",
    location: "",
    language: "English (United Kingdom)",
    timezone: "(GMT+01:00) Central European Time (CET)",
  });

  useEffect(() => {
    if (profile) {
      setForm({
        name: profile.name || "",
        email: profile.email || user?.email || "",
        biography: profile.biography || "",
        phone: profile.phone || "",
        location: profile.location || "London Flagship Property",
        language: "English (United Kingdom)",
        timezone: "(GMT+01:00) Central European Time (CET)",
      });
    }
  }, [profile, user]);

  const updateMutation = useMutation({
    mutationFn: (data: { name: string; biography?: string; phone?: string; location?: string }) =>
      api.patch("/profile/me", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["my-profile"] });
      queryClient.invalidateQueries({ queryKey: ["auth-user"] });
      toast.success("Profile preferences saved to database!");
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || "Failed to update profile settings");
    },
  });

  const handleSave = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!form.name.trim()) {
      toast.error("Full name cannot be empty");
      return;
    }
    updateMutation.mutate({
      name: form.name.trim(),
      biography: form.biography.trim(),
      phone: form.phone.trim(),
      location: form.location.trim(),
    });
  };

  const [pwForm, setPwForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const changePwMutation = useMutation({
    mutationFn: (data: { currentPassword: string; newPassword: string }) =>
      api.post("/profile/change-password", data),
    onSuccess: () => {
      toast.success("Security password updated successfully!");
      setPwForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || "Failed to update password. Verify current password.");
    },
  });

  const handlePasswordChange = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pwForm.currentPassword) {
      toast.error("Current password is required.");
      return;
    }
    if (pwForm.newPassword.length < 8) {
      toast.error("New password must be at least 8 characters.");
      return;
    }
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      toast.error("New passwords do not match.");
      return;
    }
    changePwMutation.mutate({
      currentPassword: pwForm.currentPassword,
      newPassword: pwForm.newPassword,
    });
  };


  return (
    <div className="max-w-[1280px] mx-auto space-y-8 pb-12">
      {/* â”€â”€ Page Header â”€â”€ */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Account Settings</h1>
        <p className="text-sm text-gray-400 mt-1 max-w-2xl leading-relaxed">
          Manage your professional profile, security preferences, and hospitality group locale settings.
        </p>
      </div>

      {/* â”€â”€ Tab Navigation â”€â”€ */}
      <div className="flex items-center gap-8 border-b border-gray-200/80 pb-3 text-xs font-bold">
        <button
          onClick={() => setActiveTab("general")}
          className={`flex items-center gap-2 pb-3 -mb-3 transition-all cursor-pointer ${
            activeTab === "general"
              ? "text-[#C9A227] border-b-2 border-[#C9A227]"
              : "text-gray-400 hover:text-gray-700"
          }`}
        >
          <User className="w-3.5 h-3.5" />
          General
        </button>
        <button
          onClick={() => setActiveTab("security")}
          className={`flex items-center gap-2 pb-3 -mb-3 transition-all cursor-pointer ${
            activeTab === "security"
              ? "text-[#C9A227] border-b-2 border-[#C9A227]"
              : "text-gray-400 hover:text-gray-700"
          }`}
        >
          <Shield className="w-3.5 h-3.5" />
          Security &amp; Access
        </button>
        <button
          onClick={() => setActiveTab("notifications")}
          className={`flex items-center gap-2 pb-3 -mb-3 transition-all cursor-pointer ${
            activeTab === "notifications"
              ? "text-[#C9A227] border-b-2 border-[#C9A227]"
              : "text-gray-400 hover:text-gray-700"
          }`}
        >
          <Bell className="w-3.5 h-3.5" />
          Notifications
        </button>
        <button
          onClick={() => setActiveTab("billing")}
          className={`flex items-center gap-2 pb-3 -mb-3 transition-all cursor-pointer ${
            activeTab === "billing"
              ? "text-[#C9A227] border-b-2 border-[#C9A227]"
              : "text-gray-400 hover:text-gray-700"
          }`}
        >
          <CreditCard className="w-3.5 h-3.5" />
          Enterprise License
        </button>
      </div>

      {activeTab === "general" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column (2 Cards) */}
          <div className="lg:col-span-4 space-y-6">
            {/* Avatar Profile Card */}
            <div className="bg-white rounded-3xl p-8 border border-gray-100 shadow-sm flex flex-col items-center text-center">
              <img
                src={
                  profile?.avatar ||
                  user?.avatar ||
                  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80"
                }
                alt={profile?.name || user?.name || "User Avatar"}
                className="w-28 h-28 rounded-full object-cover ring-4 ring-gray-100 mb-4"
              />
              <h2 className="text-xl font-bold text-gray-900">{profile?.name || user?.name}</h2>
              <p className="text-xs text-gray-400 mt-0.5 font-medium">{profile?.title || user?.role}</p>
              <span className="inline-block mt-2 px-3 py-1 bg-amber-50 text-[#8B7319] border border-amber-200/60 rounded-full text-[10px] font-bold uppercase tracking-wider">
                {profile?.department || "Operations"}
              </span>
            </div>

            {/* Quick Stats Card */}
            <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm space-y-4">
              <span className="text-[10px] font-bold uppercase tracking-widest text-[#C9A227]">
                ORGANIZATION CONTEXT
              </span>
              <div className="space-y-3 pt-2 text-xs">
                <div className="flex justify-between items-center">
                  <span className="text-gray-500">Hospitality Group</span>
                  <span className="font-bold text-gray-900">Hotels Story International</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-500">Department</span>
                  <span className="font-bold text-gray-900">{profile?.department || "Corporate"}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-500">Account Role</span>
                  <span className="font-bold text-gray-900">{profile?.role || user?.role}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-500">Member Since</span>
                  <span className="font-bold text-gray-900">
                    {profile?.createdAt ? new Date(profile.createdAt).toLocaleDateString("en-US", { month: "short", year: "numeric" }) : "Active"}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column (3 Cards) */}
          <div className="lg:col-span-8 space-y-6">
            {/* Card 1: Professional Identity */}
            <div className="bg-white rounded-3xl p-8 border border-gray-100 shadow-sm space-y-6">
              <div className="flex items-center gap-2 border-b border-gray-100 pb-4">
                <UserCheck className="w-4 h-4 text-gray-700" />
                <h3 className="text-base font-bold text-gray-900">Professional Identity</h3>
              </div>

              <form onSubmit={handleSave} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1.5">Full Name</label>
                    <input
                      type="text"
                      required
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      className="w-full h-11 px-4 rounded-xl border border-gray-200 bg-gray-50/70 text-xs font-medium text-gray-900 outline-none focus:border-[#C9A227] focus:bg-white transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1.5">Corporate Email</label>
                    <input
                      type="email"
                      disabled
                      value={form.email}
                      className="w-full h-11 px-4 rounded-xl border border-gray-200 bg-gray-100 text-xs font-medium text-gray-500 outline-none cursor-not-allowed"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1.5">Direct Phone</label>
                    <input
                      type="text"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      placeholder="+44 20 7946 0912"
                      className="w-full h-11 px-4 rounded-xl border border-gray-200 bg-gray-50/70 text-xs font-medium text-gray-900 outline-none focus:border-[#C9A227] focus:bg-white transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1.5">Property Location</label>
                    <input
                      type="text"
                      value={form.location}
                      onChange={(e) => setForm({ ...form, location: e.target.value })}
                      placeholder="e.g. London Flagship Property"
                      className="w-full h-11 px-4 rounded-xl border border-gray-200 bg-gray-50/70 text-xs font-medium text-gray-900 outline-none focus:border-[#C9A227] focus:bg-white transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1.5">Professional Biography</label>
                  <textarea
                    rows={4}
                    value={form.biography}
                    onChange={(e) => setForm({ ...form, biography: e.target.value })}
                    placeholder="Share your hospitality expertise, focus areas, and career background..."
                    className="w-full p-4 rounded-2xl border border-gray-200 bg-gray-50/70 text-xs text-gray-900 leading-relaxed outline-none focus:border-[#C9A227] focus:bg-white transition-all resize-none"
                  />
                </div>

                <div className="flex items-center justify-end gap-4 pt-2">
                  <button
                    type="submit"
                    disabled={updateMutation.isPending}
                    className="px-6 py-2.5 rounded-xl bg-[#C9A227] hover:bg-[#B8921F] text-white font-bold text-xs transition-all shadow-sm flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    {updateMutation.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                    Save Changes
                  </button>
                </div>
              </form>
            </div>

            {/* Card 2: Locale & Globalization */}
            <div className="bg-white rounded-3xl p-8 border border-gray-100 shadow-sm space-y-6">
              <div className="flex items-center gap-2 border-b border-gray-100 pb-4">
                <Globe className="w-4 h-4 text-gray-700" />
                <h3 className="text-base font-bold text-gray-900">Locale &amp; Globalization</h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1.5">Interface Language</label>
                  <div className="relative">
                    <select
                      value={form.language}
                      onChange={(e) => setForm({ ...form, language: e.target.value })}
                      className="w-full h-11 px-4 rounded-xl border border-gray-200 bg-gray-50/70 text-xs text-gray-900 outline-none focus:border-[#C9A227] focus:bg-white appearance-none cursor-pointer transition-all"
                    >
                      <option>English (United Kingdom)</option>
                      <option>French (France)</option>
                      <option>German (Germany)</option>
                      <option>Arabic (UAE)</option>
                    </select>
                    <ChevronDown className="w-4 h-4 text-gray-400 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1.5">Time Zone</label>
                  <div className="relative">
                    <select
                      value={form.timezone}
                      onChange={(e) => setForm({ ...form, timezone: e.target.value })}
                      className="w-full h-11 px-4 rounded-xl border border-gray-200 bg-gray-50/70 text-xs text-gray-900 outline-none focus:border-[#C9A227] focus:bg-white appearance-none cursor-pointer transition-all"
                    >
                      <option>(GMT+01:00) Central European Time (CET)</option>
                      <option>(GMT+00:00) Greenwich Mean Time (GMT)</option>
                      <option>(GMT+04:00) Gulf Standard Time (GST)</option>
                    </select>
                    <ChevronDown className="w-4 h-4 text-gray-400 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>
              </div>
            </div>

            {/* Card 3: Interface Preferences */}
            <div className="bg-white rounded-3xl p-8 border border-gray-100 shadow-sm space-y-6">
              <div className="flex items-center gap-2 border-b border-gray-100 pb-4">
                <Sliders className="w-4 h-4 text-gray-700" />
                <h3 className="text-base font-bold text-gray-900">Interface Preferences</h3>
              </div>

              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-bold text-gray-900">Compact View</p>
                    <p className="text-xs text-gray-400 mt-0.5">Increase data density across dashboards.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCompactView(!compactView)}
                    className={`w-12 h-6 rounded-full transition-colors relative cursor-pointer ${
                      compactView ? "bg-[#C9A227]" : "bg-gray-200"
                    }`}
                  >
                    <span
                      className={`w-4 h-4 rounded-full bg-white absolute top-1 transition-transform ${
                        compactView ? "translate-x-7" : "translate-x-1"
                      }`}
                    />
                  </button>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-bold text-gray-900">Automatic Translations</p>
                    <p className="text-xs text-gray-400 mt-0.5">Translate guest notes and announcements automatically.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAutoTranslate(!autoTranslate)}
                    className={`w-12 h-6 rounded-full transition-colors relative cursor-pointer ${
                      autoTranslate ? "bg-[#C9A227]" : "bg-gray-200"
                    }`}
                  >
                    <span
                      className={`w-4 h-4 rounded-full bg-white absolute top-1 transition-transform ${
                        autoTranslate ? "translate-x-7" : "translate-x-1"
                      }`}
                    />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Security Tab */}
      {activeTab === "security" && (
        <div className="max-w-3xl space-y-6">
          <div className="bg-white rounded-3xl p-8 border border-gray-100 shadow-sm space-y-6">
            <div className="flex items-center gap-2 border-b border-gray-100 pb-4">
              <Lock className="w-4 h-4 text-[#C9A227]" />
              <h3 className="text-base font-bold text-gray-900">Authenticated Session &amp; Security</h3>
            </div>

            <div className="space-y-4 text-xs">
              <div className="flex justify-between items-center py-2 border-b border-gray-50">
                <span className="text-gray-500">Authentication Method</span>
                <span className="font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                  JWT Enterprise Bearer Token
                </span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-gray-50">
                <span className="text-gray-500">Security Role</span>
                <span className="font-bold text-gray-900">{user?.role || "EMPLOYEE"}</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-gray-50">
                <span className="text-gray-500">Employee Identifier</span>
                <span className="font-mono text-gray-700">{user?.id || "N/A"}</span>
              </div>
              <div className="flex justify-between items-center py-2">
                <span className="text-gray-500">Audit Logging Status</span>
                <span className="font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                  Active • Recorded in Prisma AuditLog
                </span>
              </div>
            </div>
          </div>

          {/* Change Password Card */}
          <div className="bg-white rounded-3xl p-8 border border-gray-100 shadow-sm space-y-6">
            <div className="flex items-center gap-2 border-b border-gray-100 pb-4">
              <KeyRound className="w-4 h-4 text-[#C9A227]" />
              <h3 className="text-base font-bold text-gray-900">Change Account Password</h3>
            </div>

            <form onSubmit={handlePasswordChange} className="space-y-4 max-w-md">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Current Password</label>
                <input
                  type="password"
                  value={pwForm.currentPassword}
                  onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
                  placeholder="Enter your current password"
                  className="w-full px-3.5 py-2 text-xs border border-gray-200 rounded-xl focus:border-[#C9A227] outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">New Password (min 8 chars)</label>
                <input
                  type="password"
                  value={pwForm.newPassword}
                  onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                  placeholder="Enter new secure password"
                  className="w-full px-3.5 py-2 text-xs border border-gray-200 rounded-xl focus:border-[#C9A227] outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Confirm New Password</label>
                <input
                  type="password"
                  value={pwForm.confirmPassword}
                  onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
                  placeholder="Confirm new password"
                  className="w-full px-3.5 py-2 text-xs border border-gray-200 rounded-xl focus:border-[#C9A227] outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={changePwMutation.isPending}
                className="px-5 py-2.5 bg-[#C9A227] text-black font-bold text-xs rounded-xl hover:bg-[#d8b030] transition-colors disabled:opacity-50"
              >
                {changePwMutation.isPending ? "Updating Password…" : "Update Password"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Notifications Tab */}
      {activeTab === "notifications" && (
        <div className="max-w-3xl space-y-6">
          <div className="bg-white rounded-3xl p-8 border border-gray-100 shadow-sm space-y-6">
            <div className="flex items-center gap-2 border-b border-gray-100 pb-4">
              <Bell className="w-4 h-4 text-[#C9A227]" />
              <h3 className="text-base font-bold text-gray-900">Notification Preferences</h3>
            </div>
            <div className="space-y-4 text-xs text-gray-600">
              <div className="flex items-center justify-between py-2 border-b border-gray-50">
                <div>
                  <p className="font-bold text-gray-900 text-sm">Recognition Alerts</p>
                  <p className="text-gray-400">Receive notifications when peers give you awards or badges.</p>
                </div>
                <span className="text-emerald-700 bg-emerald-50 font-bold px-2 py-0.5 rounded-full">Enabled</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-gray-50">
                <div>
                  <p className="font-bold text-gray-900 text-sm">Training &amp; Course Milestones</p>
                  <p className="text-gray-400">Updates when new mandatory luxury courses are assigned.</p>
                </div>
                <span className="text-emerald-700 bg-emerald-50 font-bold px-2 py-0.5 rounded-full">Enabled</span>
              </div>
              <div className="flex items-center justify-between py-2">
                <div>
                  <p className="font-bold text-gray-900 text-sm">System Broadcasts</p>
                  <p className="text-gray-400">High-priority announcements dispatched by Executive Leadership.</p>
                </div>
                <span className="text-emerald-700 bg-emerald-50 font-bold px-2 py-0.5 rounded-full">Enabled</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Billing Tab */}
      {activeTab === "billing" && (
        <div className="max-w-3xl space-y-6">
          <div className="bg-white rounded-3xl p-8 border border-gray-100 shadow-sm space-y-6">
            <div className="flex items-center gap-2 border-b border-gray-100 pb-4">
              <Building2 className="w-4 h-4 text-[#C9A227]" />
              <h3 className="text-base font-bold text-gray-900">Enterprise Hospitality License</h3>
            </div>
            <div className="space-y-3 text-xs text-gray-600">
              <p className="font-semibold text-gray-800">Hotels Story International â€” Enterprise Group Tier</p>
              <p>All user seats, training licenses, AI RAG vector instances, and mobility modules are fully provisioned under the global corporate master service agreement.</p>
              <div className="mt-4 p-4 rounded-2xl bg-amber-50/60 border border-amber-100 flex items-center justify-between">
                <span className="font-bold text-[#8B7319]">Active Enterprise License</span>
                <span className="text-[11px] font-mono text-[#8B7319]">ID: SC-ENT-2026-GLOBAL</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

