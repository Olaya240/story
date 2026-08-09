import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  BookOpen,
  Building2,
  Crown,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  LockKeyhole,
  Mail,
  Shield,
  ShieldCheck,
  Sparkles,
  Trophy,
  User,
  Users,
  Zap,
} from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { AnimatePresence, motion } from "framer-motion";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { z } from "zod";
import { api } from "@/services/api";
import { useAuth } from "@/contexts/AuthContext";

/* ─── Brand tokens ───────────────────────────────────────────────── */
const GOLD      = "#C9A227";
const GOLD_DEEP = "#755B00";
const IVORY     = "#FBF9F4";
const INK       = "#191C1D";
const CHARCOAL  = "#14171A";
const HAIRLINE  = "#E4E1D8";

/* ─── Zod schemas ────────────────────────────────────────────────── */
const loginSchema = z.object({
  email:    z.string().email("Enter a valid work email."),
  password: z.string().min(8, "Password must be at least 8 characters."),
});
const forgotSchema = z.object({
  email: z.string().email("Enter the email linked to your account."),
});
const resetSchema = z.object({
  token:    z.string().min(8, "Reset token must be at least 8 characters."),
  password: z.string().min(12, "New password must be at least 12 characters."),
});

type LoginForm  = z.infer<typeof loginSchema>;
type ForgotForm = z.infer<typeof forgotSchema>;
type ResetForm  = z.infer<typeof resetSchema>;
type AuthMode   = "login" | "forgot" | "reset";

/* ─── Dev-only autofill ──────────────────────────────────────────── */
const isDev      = import.meta.env.DEV;
const demoLogin  = isDev ? { email: "redoine.elfakir@hotels-story.com", password: "StoryConnect2026!" } : { email: "", password: "" };
const demoForgot = isDev ? { email: "redoine.elfakir@hotels-story.com" } : { email: "" };
const demoReset  = isDev ? { token: "demo-reset-token", password: "StoryConnect2026!" } : { token: "", password: "" };

/* ─── Demo roles ─────────────────────────────────────────────────── */
const DEMO_ROLES = [
  { icon: Crown, role: "HR Manager",   name: "Sophia Laurent",   email: "sophia.laurent@hotels-story.com" },
  { icon: Building2, role: "Dept Manager", name: "Redoine El Fakir", email: "redoine.elfakir@hotels-story.com" },
  { icon: User, role: "Employee",     name: "Rehab Waaziz",     email: "rehab.waaziz@hotels-story.com" },
  { icon: Shield, role: "Super Admin",  name: "Arthur Pendelton", email: "arthur.pendelton@hotels-story.com" },
];

/* ─── Feature pills (left panel) ────────────────────────────────── */
const FEATURES = [
  { icon: Users,    label: "Empowered Teams" },
  { icon: Trophy,   label: "Recognize Excellence" },
  { icon: BookOpen, label: "Continuous Learning" },
  { icon: BarChart3,label: "Data-Driven Insights" },
];

/* ─── Social providers ───────────────────────────────────────────── */
const SOCIAL = [
  {
    id: "google", label: "Google",
    icon: (
      <svg viewBox="0 0 24 24" className="size-[18px]">
        <path fill="#4285F4" d="M23.52 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.47a5.53 5.53 0 0 1-2.4 3.63v3h3.87c2.27-2.09 3.58-5.17 3.58-8.82Z" />
        <path fill="#34A853" d="M12 24c3.24 0 5.96-1.07 7.94-2.91l-3.87-3c-1.08.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.27v3.1A12 12 0 0 0 12 24Z" />
        <path fill="#FBBC05" d="M5.27 14.28a7.2 7.2 0 0 1 0-4.56v-3.1H1.27a12 12 0 0 0 0 10.76l4-3.1Z" />
        <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.44-3.44C17.95 1.19 15.23 0 12 0A12 12 0 0 0 1.27 6.62l4 3.1C6.22 6.86 8.87 4.75 12 4.75Z" />
      </svg>
    ),
  },
  {
    id: "microsoft", label: "Microsoft",
    icon: (
      <svg viewBox="0 0 24 24" className="size-[18px]">
        <rect x="1"  y="1"  width="10" height="10" fill="#F25022" />
        <rect x="13" y="1"  width="10" height="10" fill="#7FBA00" />
        <rect x="1"  y="13" width="10" height="10" fill="#00A4EF" />
        <rect x="13" y="13" width="10" height="10" fill="#FFB900" />
      </svg>
    ),
  },
  {
    id: "apple", label: "Apple",
    icon: (
      <svg viewBox="0 0 24 24" className="size-[18px]" fill={INK}>
        <path d="M16.36 1.43c0 1.14-.42 2.2-1.25 3.05-.87.9-2.06 1.6-3.16 1.5-.13-1.1.44-2.24 1.24-3.02.86-.86 2.28-1.5 3.17-1.53Zm3.66 16.86c-.32.75-.69 1.44-1.13 2.09-.6.9-1.11 1.53-1.7 2.06-.6.55-1.24.86-1.98.87-.71.02-1.05-.24-1.85-.63-.8-.4-1.53-.63-2.4-.63-.9 0-1.65.24-2.42.63-.79.4-1.19.6-1.87.63-.7.03-1.4-.34-2.02-.9-.61-.55-1.19-1.24-1.77-2.1-.6-.9-1.1-1.95-1.5-3.14-.42-1.28-.63-2.51-.63-3.71 0-1.37.3-2.55.89-3.55.47-.8 1.1-1.44 1.9-1.9.79-.46 1.63-.7 2.55-.72.72-.02 1.42.24 2.32.63.68.29 1.13.44 1.34.44.16 0 .68-.17 1.53-.51.86-.34 1.58-.48 2.19-.44.9.06 1.72.32 2.42.79.62.42 1.13.98 1.5 1.67-.7.43-1.24.94-1.65 1.55-.5.75-.75 1.6-.72 2.53.03 1.1.4 2.02 1.09 2.75.32.35.7.63 1.13.85-.09.28-.19.55-.31.83Z" />
      </svg>
    ),
  },
];

/* ─── Password strength ──────────────────────────────────────────── */
function getScore(pw: string) {
  let s = 0;
  if (pw.length >= 12) s++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) s++;
  if (/\d/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw)) s++;
  return s;
}
const SL = ["Too short", "Weak", "Fair", "Good", "Strong"];
const SC = ["#EF4444","#F97316","#F59E0B","#22C55E","#22C55E"];
function PwStrength({ value }: { value: string }) {
  if (!value) return null;
  const s = getScore(value);
  return (
    <div className="mt-2">
      <div className="flex gap-1">
        {[0,1,2,3].map(i => (
          <div key={i} className="h-[3px] flex-1 rounded-full transition-colors duration-300"
            style={{ backgroundColor: i < s ? SC[s-1] : "rgba(255,255,255,0.12)" }} />
        ))}
      </div>
      <p className="mt-1 text-[11px] font-medium" style={{ color: s > 0 ? SC[s-1] : "rgba(255,255,255,0.3)" }}>
        {SL[s]}
      </p>
    </div>
  );
}

/* ─── Field error ────────────────────────────────────────────────── */
function Err({ id, msg }: { id?: string; msg?: string }) {
  if (!msg) return null;
  return <p id={id} role="alert" className="mt-1.5 text-xs font-medium text-red-400">{msg}</p>;
}

/* ─── Grain overlay ──────────────────────────────────────────────── */
function Grain() {
  return (
    <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.035]" style={{ mixBlendMode: "overlay" }}>
      <filter id="sc-g">
        <feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="4" stitchTiles="stitch"/>
        <feColorMatrix type="saturate" values="0"/>
      </filter>
      <rect width="100%" height="100%" filter="url(#sc-g)"/>
    </svg>
  );
}

/* ─── Left brand panel ───────────────────────────────────────────── */
function BrandPanel() {
  return (
    <div className="relative hidden lg:flex flex-col justify-between min-h-screen overflow-hidden" style={{ backgroundColor: CHARCOAL }}>
      {/* Hotel photography */}
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{
          backgroundImage: "url('/images/hotel-lobby.jpg')",
          opacity: 0.35,
        }}
      />
      {/* Dark gradient overlay */}
      <div
        className="absolute inset-0"
        style={{
          background: `linear-gradient(160deg, rgba(20,23,26,0.6) 0%, rgba(20,23,26,0.2) 45%, rgba(20,23,26,0.85) 100%)`,
        }}
      />
      {/* Grain texture */}
      <Grain />
      {/* Thin gold top border */}
      <div className="absolute top-0 left-0 right-0 h-[3px]" style={{ background: `linear-gradient(90deg, transparent, ${GOLD}, transparent)` }} />

      {/* Content */}
      <div className="relative z-10 flex flex-col h-full min-h-screen p-10 xl:p-14">
        {/* Logo */}
        <Link to="/" className="inline-flex items-center gap-3 group w-fit">
          <div
            className="size-10 rounded-xl flex items-center justify-center border transition-all group-hover:scale-105"
            style={{ borderColor: `${GOLD}60`, backgroundColor: `${GOLD}15` }}
          >
            <Sparkles className="size-5" style={{ color: GOLD }} />
          </div>
          <div>
            <span
              className="block text-sm font-bold tracking-[0.18em] uppercase"
              style={{ color: IVORY, fontFamily: "'Fraunces', Georgia, serif" }}
            >
              Story Connect
            </span>
            <span className="text-[10px] tracking-[0.14em] uppercase" style={{ color: `${GOLD}99` }}>
              Enterprise Platform
            </span>
          </div>
        </Link>

        {/* Hero text */}
        <div className="flex-1 flex flex-col justify-center py-16">
          <p
            className="text-xs font-bold uppercase tracking-[0.2em] mb-5"
            style={{ color: GOLD }}
          >
            Luxury Hotel Enterprise
          </p>
          <h1
            className="text-5xl xl:text-6xl font-medium leading-[1.08] tracking-tight mb-6"
            style={{ color: IVORY, fontFamily: "'Fraunces', Georgia, serif" }}
          >
            Elevating People.<br />
            <span style={{ color: GOLD }}>Elevating Experiences.</span>
          </h1>
          <div className="w-14 h-[2px] mb-6 rounded-full" style={{ backgroundColor: GOLD }} />
          <p className="text-base leading-7 max-w-xs" style={{ color: "rgba(251,249,244,0.62)" }}>
            The all-in-one employee experience platform built for the world's finest luxury hotel brands.
          </p>
        </div>

        {/* Feature grid */}
        <div>
          <div
            className="grid grid-cols-2 gap-3 rounded-2xl p-5 mb-6"
            style={{
              background: "rgba(255,255,255,0.04)",
              border: "1px solid rgba(255,255,255,0.08)",
              backdropFilter: "blur(12px)",
            }}
          >
            {FEATURES.map(({ icon: Icon, label }) => (
              <div key={label} className="flex items-center gap-3 group cursor-default">
                <div
                  className="size-8 flex items-center justify-center rounded-lg shrink-0 transition-all group-hover:scale-105"
                  style={{ backgroundColor: `${GOLD}18`, border: `1px solid ${GOLD}35` }}
                >
                  <Icon className="size-4" style={{ color: GOLD }} />
                </div>
                <span className="text-xs font-medium" style={{ color: "rgba(251,249,244,0.75)" }}>{label}</span>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-2" style={{ color: "rgba(251,249,244,0.4)" }}>
            <ShieldCheck className="size-4" style={{ color: GOLD }} />
            <span className="text-xs">Trusted by The Ritz-Carlton, Four Seasons &amp; Rosewood</span>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── Input field ────────────────────────────────────────────────── */
function InputWrap({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="flex h-12 items-center gap-3 rounded-xl px-4 transition-all duration-200"
      style={{
        background: "rgba(255,255,255,0.06)",
        border: "1px solid rgba(255,255,255,0.12)",
      }}
      onFocus={() => {}}
      onBlur={() => {}}
    >
      {children}
    </div>
  );
}

/* ─── Primary CTA button ─────────────────────────────────────────── */
function GoldBtn({ children, disabled, type = "submit" }: {
  children: React.ReactNode; disabled?: boolean; type?: "submit" | "button";
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      className="w-full h-12 flex items-center justify-center gap-2 rounded-xl text-sm font-bold tracking-wide transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
      style={{
        backgroundColor: GOLD,
        color: CHARCOAL,
        boxShadow: `0 0 0 0 ${GOLD}00`,
      }}
      onMouseEnter={(e) => {
        if (!disabled) {
          e.currentTarget.style.backgroundColor = "#D4AB2E";
          e.currentTarget.style.boxShadow = `0 8px 24px ${GOLD}40`;
          e.currentTarget.style.transform = "translateY(-1px)";
        }
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.backgroundColor = GOLD;
        e.currentTarget.style.boxShadow = `0 0 0 0 ${GOLD}00`;
        e.currentTarget.style.transform = "translateY(0)";
      }}
    >
      {children}
    </button>
  );
}

/* ─── Page ───────────────────────────────────────────────────────── */
export default function LoginPage() {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [mode,         setMode]         = useState<AuthMode>("login");
  const [error,        setError]        = useState("");
  const [success,      setSuccess]      = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const loginForm  = useForm<LoginForm>({  resolver: zodResolver(loginSchema),  defaultValues: demoLogin  });
  const forgotForm = useForm<ForgotForm>({ resolver: zodResolver(forgotSchema), defaultValues: demoForgot });
  const resetForm  = useForm<ResetForm>({  resolver: zodResolver(resetSchema),  defaultValues: demoReset  });

  const resetPwValue = resetForm.watch("password") ?? "";

  if (isAuthenticated) return <Navigate to="/app" replace />;

  const changeMode = (next: AuthMode) => { setMode(next); setError(""); setSuccess(""); };

  /* Shared input className */
  const inputCls = "w-full bg-transparent text-sm outline-none placeholder:text-white/30 text-white";
  const iconCls  = "size-4 shrink-0 text-white/30";
  const labelCls = "block text-xs font-semibold uppercase tracking-widest mb-2";

  return (
    <div className="min-h-screen grid lg:grid-cols-2" style={{ backgroundColor: CHARCOAL }}>
      {/* ── Left brand panel ── */}
      <BrandPanel />

      {/* ── Right form panel ── */}
      <div
        className="flex items-center justify-center px-6 py-12 sm:px-10 xl:px-16 relative"
        style={{ backgroundColor: INK }}
      >
        {/* Subtle top gold glow */}
        <div
          className="absolute top-0 right-0 left-0 h-px"
          style={{ background: `linear-gradient(90deg, transparent, ${GOLD}40, transparent)` }}
        />

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-[400px]"
        >
          {/* Mobile logo */}
          <div className="mb-8 lg:hidden">
            <Link to="/" className="inline-flex items-center gap-3">
              <div className="size-9 rounded-xl flex items-center justify-center"
                style={{ backgroundColor: `${GOLD}20`, border: `1px solid ${GOLD}40` }}>
                <Sparkles className="size-4" style={{ color: GOLD }} />
              </div>
              <span className="font-bold tracking-[0.12em] text-white" style={{ fontFamily: "'Fraunces', Georgia, serif" }}>
                STORY CONNECT
              </span>
            </Link>
          </div>

          {/* Back link */}
          {mode !== "login" && (
            <button
              type="button"
              onClick={() => changeMode("login")}
              className="mb-6 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest transition-colors text-white/40 hover:text-white/80"
            >
              <ArrowLeft className="size-3.5" /> Back to sign in
            </button>
          )}

          {/* Heading */}
          <div className="mb-8">
            <h1
              className="text-4xl font-medium tracking-tight mb-2"
              style={{ color: IVORY, fontFamily: "'Fraunces', Georgia, serif" }}
            >
              {mode === "login" ? "Welcome back." : mode === "forgot" ? "Recover access." : "Set new password."}
            </h1>
            <p className="text-sm" style={{ color: "rgba(251,249,244,0.45)" }}>
              {mode === "login"
                ? "Sign in to your Story Connect workspace."
                : mode === "forgot"
                  ? "We'll send reset instructions to your work email."
                  : "Enter your reset token and choose a strong password."}
            </p>
          </div>

          {/* Alerts */}
          <AnimatePresence mode="wait">
            {success && (
              <motion.div key="ok"
                initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
                className="mb-5 overflow-hidden rounded-xl px-4 py-3 text-sm text-emerald-300"
                style={{ background: "rgba(34,197,94,0.1)", border: "1px solid rgba(34,197,94,0.2)" }}
              >
                {success}
              </motion.div>
            )}
            {error && (
              <motion.p key="err" role="alert"
                initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
                className="mb-5 overflow-hidden rounded-xl px-4 py-3 text-sm text-red-400"
                style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.2)" }}
              >
                {error}
              </motion.p>
            )}
          </AnimatePresence>

          {/* ══ LOGIN ══ */}
          {mode === "login" && (
            <form className="space-y-5"
              onSubmit={loginForm.handleSubmit(async (v) => {
                setError(""); setSuccess("");
                try { await login(v.email, v.password); navigate("/app"); }
                catch { setError("The email or password is not correct."); }
              })}
            >
              {/* Email */}
              <div>
                <label htmlFor="l-email" className={labelCls} style={{ color: "rgba(251,249,244,0.5)" }}>Email</label>
                <InputWrap>
                  <Mail className={iconCls} />
                  <input id="l-email" type="email" autoComplete="email" placeholder="name@company.com"
                    className={inputCls} {...loginForm.register("email")} />
                </InputWrap>
                <Err id="l-email-e" msg={loginForm.formState.errors.email?.message} />
              </div>

              {/* Password */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label htmlFor="l-pw" className={labelCls} style={{ color: "rgba(251,249,244,0.5)", marginBottom: 0 }}>Password</label>
                  <button type="button" onClick={() => changeMode("forgot")}
                    className="text-[11px] font-semibold uppercase tracking-widest transition-colors"
                    style={{ color: GOLD }}
                    onMouseEnter={e => (e.currentTarget.style.color = "#D4AB2E")}
                    onMouseLeave={e => (e.currentTarget.style.color = GOLD)}
                  >
                    Forgot?
                  </button>
                </div>
                <InputWrap>
                  <LockKeyhole className={iconCls} />
                  <input id="l-pw" type={showPassword ? "text" : "password"} autoComplete="current-password"
                    placeholder="••••••••••••" className={inputCls} {...loginForm.register("password")} />
                  <button type="button" onClick={() => setShowPassword(v => !v)}
                    className="shrink-0 text-white/30 hover:text-white/70 transition-colors">
                    {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </InputWrap>
                <Err id="l-pw-e" msg={loginForm.formState.errors.password?.message} />
              </div>

              {/* Remember */}
              <label className="flex items-center gap-2.5 cursor-pointer select-none">
                <input type="checkbox" defaultChecked className="size-4 rounded" style={{ accentColor: GOLD }} />
                <span className="text-sm" style={{ color: "rgba(251,249,244,0.5)" }}>Remember this device</span>
              </label>

              {/* Demo panel */}
              <div className="rounded-xl p-4 space-y-3"
                style={{ background: "rgba(201,162,39,0.06)", border: `1px solid ${GOLD}25` }}>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] flex items-center gap-1.5" style={{ color: `${GOLD}cc` }}>
                  <Zap className="w-3 h-3 text-[#C9A227]" /> Quick demo login
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {DEMO_ROLES.map(({ icon: Icon, role, name, email }) => (
                    <button key={email} type="button"
                      onClick={() => { loginForm.setValue("email", email); loginForm.setValue("password", "StoryConnect2026!"); }}
                      className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[11px] font-semibold transition-all active:scale-95"
                      style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}
                      onMouseEnter={e => (e.currentTarget.style.borderColor = `${GOLD}50`)}
                      onMouseLeave={e => (e.currentTarget.style.borderColor = "rgba(255,255,255,0.08)")}
                    >
                      <Icon className="w-4 h-4 text-[#C9A227] shrink-0" />
                      <div className="min-w-0">
                        <p className="font-bold truncate text-white/80">{role}</p>
                        <p className="text-[9px] truncate" style={{ color: "rgba(255,255,255,0.3)" }}>{name}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Submit */}
              <GoldBtn disabled={loginForm.formState.isSubmitting}>
                {loginForm.formState.isSubmitting
                  ? <><Loader2 className="size-4 animate-spin" /> Signing in…</>
                  : <>Sign in <ArrowRight className="size-4" /></>}
              </GoldBtn>

              {/* Divider */}
              <div className="relative text-center">
                <span className="relative z-10 px-3 text-[11px] font-semibold uppercase tracking-widest"
                  style={{ backgroundColor: INK, color: "rgba(255,255,255,0.2)" }}>
                  or continue with
                </span>
                <div className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2"
                  style={{ backgroundColor: "rgba(255,255,255,0.08)" }} />
              </div>

              {/* Social */}
              <div className="grid grid-cols-3 gap-3">
                {SOCIAL.map(p => (
                  <button key={p.id} type="button"
                    className="h-11 flex items-center justify-center gap-2 rounded-xl text-xs font-semibold transition-all active:scale-95"
                    style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", color: "rgba(255,255,255,0.7)" }}
                    onMouseEnter={e => (e.currentTarget.style.borderColor = "rgba(255,255,255,0.22)")}
                    onMouseLeave={e => (e.currentTarget.style.borderColor = "rgba(255,255,255,0.1)")}
                  >
                    {p.icon}
                    <span className="hidden sm:inline">{p.label}</span>
                  </button>
                ))}
              </div>

              {/* Footer links */}
              <div className="pt-1 space-y-1.5 text-center">
                <p className="text-sm" style={{ color: "rgba(251,249,244,0.4)" }}>
                  New organization?{" "}
                  <Link to="/register"
                    className="font-semibold transition-colors"
                    style={{ color: GOLD }}
                    onMouseEnter={e => (e.currentTarget.style.color = "#D4AB2E")}
                    onMouseLeave={e => (e.currentTarget.style.color = GOLD)}
                  >
                    Create an account
                  </Link>
                </p>
                <p className="text-sm" style={{ color: "rgba(251,249,244,0.4)" }}>
                  Need help?{" "}
                  <a href="mailto:admin@hotels-story.com"
                    className="font-semibold transition-colors"
                    style={{ color: GOLD }}
                    onMouseEnter={e => (e.currentTarget.style.color = "#D4AB2E")}
                    onMouseLeave={e => (e.currentTarget.style.color = GOLD)}
                  >
                    Contact your administrator
                  </a>
                </p>
              </div>
            </form>
          )}

          {/* ══ FORGOT ══ */}
          {mode === "forgot" && (
            <form className="space-y-5"
              onSubmit={forgotForm.handleSubmit(async (v) => {
                setError(""); setSuccess("");
                try {
                  const { data } = await api.post<{ message: string }>("/auth/forgot-password", v);
                  setSuccess(data.message);
                } catch { setError("We could not start the reset flow. Please try again."); }
              })}
            >
              <div>
                <label htmlFor="f-email" className={labelCls} style={{ color: "rgba(251,249,244,0.5)" }}>Work email</label>
                <InputWrap>
                  <Mail className={iconCls} />
                  <input id="f-email" type="email" autoComplete="email" placeholder="name@company.com"
                    className={inputCls} {...forgotForm.register("email")} />
                </InputWrap>
                <Err id="f-email-e" msg={forgotForm.formState.errors.email?.message} />
              </div>

              <GoldBtn disabled={forgotForm.formState.isSubmitting}>
                {forgotForm.formState.isSubmitting
                  ? <><Loader2 className="size-4 animate-spin" /> Sending…</>
                  : <>Send reset instructions <ArrowRight className="size-4" /></>}
              </GoldBtn>

              <p className="text-center text-sm" style={{ color: "rgba(251,249,244,0.4)" }}>
                Have a token?{" "}
                <button type="button" onClick={() => changeMode("reset")}
                  className="font-semibold" style={{ color: GOLD }}>
                  Reset password
                </button>
              </p>
            </form>
          )}

          {/* ══ RESET ══ */}
          {mode === "reset" && (
            <form className="space-y-5"
              onSubmit={resetForm.handleSubmit(async (v) => {
                setError(""); setSuccess("");
                try {
                  const { data } = await api.post<{ message: string }>("/auth/reset-password", v);
                  setSuccess(`${data.message} You can now sign in with your new credentials.`);
                } catch { setError("Could not reset password. Check the token and password length."); }
              })}
            >
              <div>
                <label htmlFor="r-token" className={labelCls} style={{ color: "rgba(251,249,244,0.5)" }}>Reset token</label>
                <InputWrap>
                  <KeyRound className={iconCls} />
                  <input id="r-token" autoComplete="one-time-code" placeholder="Paste your reset token"
                    className={inputCls} {...resetForm.register("token")} />
                </InputWrap>
                <Err id="r-token-e" msg={resetForm.formState.errors.token?.message} />
              </div>

              <div>
                <label htmlFor="r-pw" className={labelCls} style={{ color: "rgba(251,249,244,0.5)" }}>New password</label>
                <InputWrap>
                  <LockKeyhole className={iconCls} />
                  <input id="r-pw" type="password" autoComplete="new-password" placeholder="Min. 12 characters"
                    className={inputCls} {...resetForm.register("password")} />
                </InputWrap>
                <Err id="r-pw-e" msg={resetForm.formState.errors.password?.message} />
                <PwStrength value={resetPwValue} />
              </div>

              <GoldBtn disabled={resetForm.formState.isSubmitting}>
                {resetForm.formState.isSubmitting
                  ? <><Loader2 className="size-4 animate-spin" /> Resetting…</>
                  : <>Reset password <ArrowRight className="size-4" /></>}
              </GoldBtn>
            </form>
          )}

          {/* Security badge */}
          <div className="mt-10 flex items-center justify-center gap-2">
            <ShieldCheck className="size-3.5" style={{ color: `${GOLD}70` }} />
            <span className="text-[11px] tracking-wide" style={{ color: "rgba(255,255,255,0.2)" }}>
              Multi-layer encryption · Enterprise RBAC
            </span>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
