import { useState } from "react";
import {
  Bell,
  Check,
  ChevronDown,
  CreditCard,
  Globe,
  Globe2,
  Lock,
  Moon,
  Shield,
  Sliders,
  User,
  UserCheck
} from "lucide-react";

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState<"general" | "security" | "notifications" | "billing">("general");
  const [saved, setSaved] = useState(false);
  const [autoTranslate, setAutoTranslate] = useState(true);
  const [darkMode, setDarkMode] = useState(false);
  const [compactView, setCompactView] = useState(false);

  const [form, setForm] = useState({
    fullName: "Alexandre Dubois",
    email: "a.dubois@lhiver-luxury.com",
    bio: "Alexandre brings over 20 years of expertise in global luxury operations. Passionate about anticipatory service and sustainable high-end hospitality, he oversees the EMEA portfolio for L'Hiver Group.",
    language: "English (United Kingdom)",
    timezone: "(GMT+01:00) Central European Time (CET)",
  });

  const handleSave = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="max-w-[1280px] mx-auto space-y-8 pb-12">
      {/* ── Page Header ── */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Account Settings</h1>
        <p className="text-sm text-gray-400 mt-1 max-w-2xl leading-relaxed">
          Manage your professional profile, security preferences, and hospitality group locale settings.
        </p>
      </div>

      {/* ── Tab Navigation ── */}
      <div className="flex items-center gap-8 border-b border-gray-200/80 pb-3 text-xs font-bold">
        <button
          onClick={() => setActiveTab("general")}
          className={`flex items-center gap-2 pb-3 -mb-3 transition-all ${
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
          className={`flex items-center gap-2 pb-3 -mb-3 transition-all ${
            activeTab === "security"
              ? "text-[#C9A227] border-b-2 border-[#C9A227]"
              : "text-gray-400 hover:text-gray-700"
          }`}
        >
          <Shield className="w-3.5 h-3.5" />
          Security
        </button>
        <button
          onClick={() => setActiveTab("notifications")}
          className={`flex items-center gap-2 pb-3 -mb-3 transition-all ${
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
          className={`flex items-center gap-2 pb-3 -mb-3 transition-all ${
            activeTab === "billing"
              ? "text-[#C9A227] border-b-2 border-[#C9A227]"
              : "text-gray-400 hover:text-gray-700"
          }`}
        >
          <CreditCard className="w-3.5 h-3.5" />
          Billing
        </button>
      </div>

      {activeTab === "general" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column (2 Cards) */}
          <div className="lg:col-span-4 space-y-6">
            {/* Avatar Profile Card */}
            <div className="bg-white rounded-3xl p-8 border border-gray-100 shadow-sm flex flex-col items-center text-center">
              <img
                src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80"
                alt="Alexandre Dubois"
                className="w-28 h-28 rounded-full object-cover ring-4 ring-gray-100 mb-4"
              />
              <h2 className="text-xl font-bold text-gray-900">Alexandre Dubois</h2>
              <p className="text-xs text-gray-400 mt-0.5 font-medium">Chief Operations Officer</p>

              <button className="mt-6 px-8 py-3 rounded-xl bg-[#C9A227] hover:bg-[#B8921F] text-white font-semibold text-xs transition-all shadow-sm">
                Update Photo
              </button>
            </div>

            {/* Quick Stats Card */}
            <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm space-y-4">
              <span className="text-[10px] font-bold uppercase tracking-widest text-[#C9A227]">
                QUICK STATS
              </span>
              <div className="space-y-3 pt-2 text-xs">
                <div className="flex justify-between items-center">
                  <span className="text-gray-500">Organization</span>
                  <span className="font-bold text-gray-900">L'Hiver Group</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-500">Joined</span>
                  <span className="font-bold text-gray-900">March 2021</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-500">Properties</span>
                  <span className="font-bold text-gray-900">12 active</span>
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
                      value={form.fullName}
                      onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                      className="w-full h-11 px-4 rounded-xl border border-gray-200 bg-gray-50/70 text-xs font-medium text-gray-900 outline-none focus:border-[#C9A227] focus:bg-white transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1.5">Corporate Email</label>
                    <input
                      type="email"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      className="w-full h-11 px-4 rounded-xl border border-gray-200 bg-gray-50/70 text-xs font-medium text-gray-900 outline-none focus:border-[#C9A227] focus:bg-white transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1.5">Professional Bio</label>
                  <textarea
                    rows={4}
                    value={form.bio}
                    onChange={(e) => setForm({ ...form, bio: e.target.value })}
                    className="w-full p-4 rounded-2xl border border-gray-200 bg-gray-50/70 text-xs text-gray-900 leading-relaxed outline-none focus:border-[#C9A227] focus:bg-white transition-all resize-none"
                  />
                </div>

                <div className="flex items-center justify-end gap-4 pt-2">
                  <button
                    type="button"
                    onClick={() => setForm({ ...form })}
                    className="text-xs font-medium text-gray-500 hover:text-gray-800 transition-colors"
                  >
                    Discard
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2.5 rounded-xl bg-[#C9A227] hover:bg-[#B8921F] text-white font-bold text-xs transition-all shadow-sm flex items-center gap-1.5"
                  >
                    {saved ? <Check className="w-3.5 h-3.5" /> : null}
                    {saved ? "Saved Changes" : "Save Changes"}
                  </button>
                </div>
              </form>
            </div>

            {/* Card 2: Locale & Globalization */}
            <div className="bg-white rounded-3xl p-8 border border-gray-100 shadow-sm space-y-6">
              <div className="flex items-center gap-2 border-b border-gray-100 pb-4">
                <Globe className="w-4 h-4 text-gray-700" />
                <h3 className="text-base font-bold text-gray-900">Locale & Globalization</h3>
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
                {/* Toggle 1 */}
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-bold text-gray-900">Dark Mode</p>
                    <p className="text-xs text-gray-400 mt-0.5">Switch between light and dark interface styles.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDarkMode(!darkMode)}
                    className={`w-12 h-6 rounded-full transition-colors relative ${
                      darkMode ? "bg-[#C9A227]" : "bg-gray-200"
                    }`}
                  >
                    <span
                      className={`w-4 h-4 rounded-full bg-white absolute top-1 transition-transform ${
                        darkMode ? "translate-x-7" : "translate-x-1"
                      }`}
                    />
                  </button>
                </div>

                {/* Toggle 2 */}
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-bold text-gray-900">Compact View</p>
                    <p className="text-xs text-gray-400 mt-0.5">Increase data density across dashboards.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCompactView(!compactView)}
                    className={`w-12 h-6 rounded-full transition-colors relative ${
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

                {/* Toggle 3 */}
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-bold text-gray-900">Automatic Translations</p>
                    <p className="text-xs text-gray-400 mt-0.5">Instantly translate property reviews and team chats.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAutoTranslate(!autoTranslate)}
                    className={`w-12 h-6 rounded-full transition-colors relative ${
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

      {/* Placeholders for other tabs */}
      {activeTab !== "general" && (
        <div className="bg-white rounded-3xl p-12 border border-gray-100 shadow-sm text-center">
          <h2 className="text-xl font-bold text-gray-900 capitalize">{activeTab} Settings</h2>
          <p className="text-xs text-gray-400 mt-1">Configure your {activeTab} preferences.</p>
        </div>
      )}
    </div>
  );
}
