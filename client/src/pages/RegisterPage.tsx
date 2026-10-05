import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  BookOpen,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Globe,
  Image as ImageIcon,
  Loader2,
  LockKeyhole,
  Mail,
  Plus,
  Shield,
  ShieldCheck,
  Sparkles,
  Trophy,
  Users,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { api } from "@/services/api";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import type { AuthUser } from "@story/shared";

/* ─── Brand tokens ───────────────────────────────────────────────── */
const GOLD         = "#C9A227";
const IVORY        = "#FBF9F4";
const INK          = "#191C1D";
const CHARCOAL     = "#14171A";
const BRAND_COLORS = ["#C9A227", "#2A4B5D", "#4A6741", "#3E3E3E"];
const STEP_LABELS  = ["Company", "Admin", "Branding"];

/* ─── Animation ──────────────────────────────────────────────────── */
const stepVariants = {
  enter:  (dir: number) => ({ opacity: 0, x: dir > 0 ? 32 : -32 }),
  center: { opacity: 1, x: 0,  transition: { duration: 0.4, ease: [0.16, 1, 0.3, 1] } },
  exit:   (dir: number) => ({ opacity: 0, x: dir > 0 ? -32 : 32, transition: { duration: 0.25 } }),
};

/* ─── Feature pills (left panel) ────────────────────────────────── */
const FEATURES = [
  { icon: Users,     label: "Empowered Teams" },
  { icon: Trophy,    label: "Recognize Excellence" },
  { icon: BookOpen,  label: "Continuous Learning" },
  { icon: BarChart3, label: "Data-Driven Insights" },
];

/* ─── Grain overlay ──────────────────────────────────────────────── */
function Grain() {
  return (
    <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.035]" style={{ mixBlendMode: "overlay" }}>
      <filter id="sc-reg-g">
        <feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="4" stitchTiles="stitch"/>
        <feColorMatrix type="saturate" values="0"/>
      </filter>
      <rect width="100%" height="100%" filter="url(#sc-reg-g)"/>
    </svg>
  );
}

/* ─── Left Brand Panel ───────────────────────────────────────────── */
function BrandPanel() {
  return (
    <div className="relative hidden lg:flex flex-col justify-between min-h-screen overflow-hidden" style={{ backgroundColor: CHARCOAL }}>
      {/* Hotel photography background */}
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{
          backgroundImage: "url('/images/lobby-wide.jpg')",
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
      <Grain />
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

        {/* Hero Text */}
        <div className="flex-1 flex flex-col justify-center py-16">
          <p
            className="text-xs font-bold uppercase tracking-[0.2em] mb-5"
            style={{ color: GOLD }}
          >
            Enterprise Onboarding
          </p>
          <h1
            className="text-5xl xl:text-6xl font-medium leading-[1.08] tracking-tight mb-6"
            style={{ color: IVORY, fontFamily: "'Fraunces', Georgia, serif" }}
          >
            Begin Your<br />
            <span style={{ color: GOLD }}>Enterprise Journey.</span>
          </h1>
          <div className="w-14 h-[2px] mb-6 rounded-full" style={{ backgroundColor: GOLD }} />
          <p className="text-base leading-7 max-w-xs" style={{ color: "rgba(251,249,244,0.62)" }}>
            Register your organization on Story Connect to deploy an autonomous AI-driven employee experience platform.
          </p>
        </div>

        {/* Feature Grid */}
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
            <span className="text-xs">Trusted by luxury hotel brands worldwide</span>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── Step progress ──────────────────────────────────────────────── */
function StepProgress({ current }: { current: number }) {
  return (
    <div className="flex items-start mb-8">
      {STEP_LABELS.map((label, idx) => {
        const step   = idx + 1;
        const done   = step < current;
        const active = step === current;
        return (
          <div key={step} className="flex flex-1 flex-col items-center gap-1.5">
            <div className="flex w-full items-center">
              {idx > 0 && (
                <div className="h-px flex-1 transition-colors duration-500"
                  style={{ backgroundColor: done || active ? GOLD : "rgba(255,255,255,0.1)" }} />
              )}
              <div
                className="z-10 flex size-8 items-center justify-center rounded-full text-xs font-bold transition-all duration-300"
                style={{
                  backgroundColor: done ? GOLD : active ? `${GOLD}25` : "rgba(255,255,255,0.05)",
                  color:           done ? CHARCOAL : active ? GOLD : "rgba(255,255,255,0.3)",
                  border:          `2px solid ${done || active ? GOLD : "rgba(255,255,255,0.12)"}`,
                }}
              >
                {done ? <Check className="size-3.5" strokeWidth={3} /> : step}
              </div>
              {idx < STEP_LABELS.length - 1 && (
                <div className="h-px flex-1 transition-colors duration-500"
                  style={{ backgroundColor: done ? GOLD : "rgba(255,255,255,0.1)" }} />
              )}
            </div>
            <span
              className="text-[10px] font-semibold tracking-wider uppercase transition-colors"
              style={{ color: active ? GOLD : "rgba(255,255,255,0.3)" }}
            >
              {label}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/* ─── Input container ────────────────────────────────────────────── */
function InputWrap({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="flex h-12 items-center gap-3 rounded-xl px-4 transition-all duration-200"
      style={{
        background: "rgba(255,255,255,0.06)",
        border: "1px solid rgba(255,255,255,0.12)",
      }}
    >
      {children}
    </div>
  );
}

/* ─── Gold primary button ─────────────────────────────────────────── */
function GoldBtn({ children, onClick, disabled, type = "button" }: {
  children: React.ReactNode; onClick?: () => void; disabled?: boolean; type?: "button" | "submit";
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className="w-full h-12 flex items-center justify-center gap-2 rounded-xl text-sm font-bold tracking-wide transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
      style={{ backgroundColor: GOLD, color: CHARCOAL }}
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

/* ─── Field error ────────────────────────────────────────────────── */
function FieldErr({ message }: { message?: string }) {
  if (!message) return null;
  return <p role="alert" className="mt-1.5 text-xs font-medium text-red-400">{message}</p>;
}

/* ─── Password strength meter ───────────────────────────────────── */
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

type RegisterFormData = {
  company: string;
  location: string;
  sector: string;
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  brandColor: string;
};

/* ─── Step 1: Company Profile ────────────────────────────────────── */
function Step1({ data, update, onNext }: {
  data: RegisterFormData;
  update: (p: Partial<RegisterFormData>) => void;
  onNext: () => void;
}) {
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleNext = () => {
    const e: Record<string, string> = {};
    if (!data.company.trim()) e.company = "Legal company name is required.";
    if (!data.location.trim()) e.location = "Primary location is required.";
    if (Object.keys(e).length) { setErrors(e); return; }
    onNext();
  };

  const labelCls = "block text-xs font-semibold uppercase tracking-widest mb-2 text-white/50";
  const inputCls = "w-full bg-transparent text-sm outline-none placeholder:text-white/30 text-white";
  const iconCls  = "size-4 shrink-0 text-white/30";

  return (
    <div className="space-y-5">
      <div className="pb-4 mb-2 border-b border-white/10">
        <h2 className="text-2xl font-bold tracking-tight text-white" style={{ fontFamily: "'Fraunces', Georgia, serif" }}>
          Company Profile
        </h2>
        <p className="text-xs text-white/40 mt-1">Establish your organization's enterprise profile.</p>
      </div>

      <div>
        <label htmlFor="reg-company" className={labelCls}>Legal Company Name</label>
        <InputWrap>
          <Shield className={iconCls} />
          <input
            id="reg-company"
            placeholder="e.g. Grand Horizon Resorts"
            value={data.company}
            onChange={(e) => update({ company: e.target.value })}
            className={inputCls}
          />
        </InputWrap>
        <FieldErr message={errors.company} />
      </div>

      <div>
        <label htmlFor="reg-location" className={labelCls}>Primary Location</label>
        <InputWrap>
          <Globe className={iconCls} />
          <input
            id="reg-location"
            placeholder="City, Country"
            value={data.location}
            onChange={(e) => update({ location: e.target.value })}
            className={inputCls}
          />
        </InputWrap>
        <FieldErr message={errors.location} />
      </div>

      <div>
        <label htmlFor="reg-sector" className={labelCls}>Industry Sector</label>
        <InputWrap>
          <select
            id="reg-sector"
            value={data.sector}
            onChange={(e) => update({ sector: e.target.value })}
            className={`${inputCls} [&>option]:bg-[#14171A] [&>option]:text-white`}
          >
            <option>Hospitality &amp; Leisure</option>
            <option>Luxury Real Estate</option>
            <option>Bespoke Concierge</option>
            <option>Private Aviation</option>
          </select>
        </InputWrap>
      </div>

      <div className="pt-2">
        <GoldBtn onClick={handleNext}>
          Continue to Admin Setup <ArrowRight className="size-4" />
        </GoldBtn>
      </div>
    </div>
  );
}

/* ─── Step 2: Admin Account ──────────────────────────────────────── */
function Step2({ data, update, onBack, onNext }: {
  data: RegisterFormData;
  update: (p: Partial<RegisterFormData>) => void;
  onBack: () => void;
  onNext: () => void;
}) {
  const [showPw, setShowPw] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleNext = () => {
    const e: Record<string, string> = {};
    if (!data.firstName.trim()) e.firstName = "First name is required.";
    if (!data.lastName.trim())  e.lastName  = "Last name is required.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) e.email = "Enter a valid work email.";
    if (data.password.length < 8) e.password = "Password must be at least 8 characters.";
    if (Object.keys(e).length) { setErrors(e); return; }
    onNext();
  };

  const labelCls = "block text-xs font-semibold uppercase tracking-widest mb-2 text-white/50";
  const inputCls = "w-full bg-transparent text-sm outline-none placeholder:text-white/30 text-white";
  const iconCls  = "size-4 shrink-0 text-white/30";

  return (
    <div className="space-y-5">
      <div className="pb-4 mb-2 border-b border-white/10">
        <h2 className="text-2xl font-bold tracking-tight text-white" style={{ fontFamily: "'Fraunces', Georgia, serif" }}>
          Principal Administrator
        </h2>
        <p className="text-xs text-white/40 mt-1">Primary administrative contact for this enterprise workspace.</p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label htmlFor="reg-first" className={labelCls}>First Name</label>
          <InputWrap>
            <input
              id="reg-first"
              placeholder="Jane"
              value={data.firstName}
              onChange={(e) => update({ firstName: e.target.value })}
              className={inputCls}
            />
          </InputWrap>
          <FieldErr message={errors.firstName} />
        </div>
        <div>
          <label htmlFor="reg-last" className={labelCls}>Last Name</label>
          <InputWrap>
            <input
              id="reg-last"
              placeholder="Smith"
              value={data.lastName}
              onChange={(e) => update({ lastName: e.target.value })}
              className={inputCls}
            />
          </InputWrap>
          <FieldErr message={errors.lastName} />
        </div>
      </div>

      <div>
        <label htmlFor="reg-email" className={labelCls}>Work Email</label>
        <InputWrap>
          <Mail className={iconCls} />
          <input
            id="reg-email"
            type="email"
            placeholder="admin@enterprise.com"
            autoComplete="email"
            value={data.email}
            onChange={(e) => update({ email: e.target.value })}
            className={inputCls}
          />
        </InputWrap>
        <FieldErr message={errors.email} />
      </div>

      <div>
        <label htmlFor="reg-password" className={labelCls}>Access Password</label>
        <InputWrap>
          <LockKeyhole className={iconCls} />
          <input
            id="reg-password"
            type={showPw ? "text" : "password"}
            placeholder="••••••••••••"
            autoComplete="new-password"
            value={data.password}
            onChange={(e) => update({ password: e.target.value })}
            className={inputCls}
          />
          <button
            type="button"
            onClick={() => setShowPw((v) => !v)}
            className="shrink-0 text-white/30 hover:text-white/70 transition-colors"
          >
            {showPw ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </InputWrap>
        <FieldErr message={errors.password} />
        <PwStrength value={data.password} />
      </div>

      <div className="flex gap-3 pt-2">
        <button
          type="button"
          onClick={onBack}
          className="flex-1 h-12 rounded-xl text-xs font-semibold uppercase tracking-widest transition-all text-white/70 hover:text-white border border-white/10 hover:border-white/20 active:scale-95"
          style={{ background: "rgba(255,255,255,0.04)" }}
        >
          Back
        </button>
        <div className="flex-[2]">
          <GoldBtn onClick={handleNext}>
            Branding Setup <ArrowRight className="size-4" />
          </GoldBtn>
        </div>
      </div>
    </div>
  );
}

/* ─── Step 3: Brand Identity & Submission ────────────────────────── */
function Step3({ data, update, onBack, onComplete }: {
  data: RegisterFormData;
  update: (p: Partial<RegisterFormData>) => void;
  onBack: () => void;
  onComplete: () => Promise<void>;
}) {
  const [selected, setSelected] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleFinish = async () => {
    setIsSubmitting(true);
    try {
      await onComplete();
    } finally {
      setIsSubmitting(false);
    }
  };

  const labelCls = "block text-xs font-semibold uppercase tracking-widest mb-2 text-white/50";

  return (
    <div className="space-y-5">
      <div className="pb-4 mb-2 border-b border-white/10">
        <h2 className="text-2xl font-bold tracking-tight text-white" style={{ fontFamily: "'Fraunces', Georgia, serif" }}>
          Brand Identity
        </h2>
        <p className="text-xs text-white/40 mt-1">Customize the portal to mirror your brand's aesthetic.</p>
      </div>

      {/* Logo Upload Display */}
      <div>
        <label className={labelCls}>Brand Logo</label>
        <div
          className="flex items-center gap-4 p-4 rounded-xl transition-all"
          style={{ background: "rgba(255,255,255,0.04)", border: "1px dashed rgba(255,255,255,0.15)" }}
        >
          <div className="flex size-12 shrink-0 items-center justify-center rounded-xl" style={{ background: "rgba(255,255,255,0.06)" }}>
            <ImageIcon className="size-6 text-white/30" />
          </div>
          <div>
            <p className="text-sm font-semibold text-white">Default Luxury Branding Active</p>
            <p className="text-xs text-white/40 mt-0.5">Asset storage automatically configured for {data.company || "Enterprise"}</p>
          </div>
        </div>
      </div>

      {/* Signature Color Swatches */}
      <div>
        <label className={labelCls}>Signature Color</label>
        <div className="flex gap-3">
          {BRAND_COLORS.map((color, i) => (
            <button
              key={color}
              type="button"
              onClick={() => {
                setSelected(i);
                update({ brandColor: color });
              }}
              className="size-9 rounded-full transition-transform hover:scale-110 focus:outline-none"
              style={{
                backgroundColor: color,
                boxShadow: selected === i ? `0 0 0 2px ${CHARCOAL}, 0 0 0 4px ${color}` : "none",
                transform: selected === i ? "scale(1.12)" : undefined,
              }}
            />
          ))}
        </div>
      </div>

      {/* White Label Note */}
      <div
        className="flex gap-3 rounded-xl p-4"
        style={{ background: "rgba(201,162,39,0.08)", border: `1px solid ${GOLD}25` }}
      >
        <ShieldCheck className="mt-0.5 size-5 shrink-0" style={{ color: GOLD }} />
        <div>
          <p className="text-sm font-semibold text-white">Enterprise Ready</p>
          <p className="text-xs text-white/50 mt-0.5 leading-relaxed">
            Your workspace will be provisioned in the central PostgreSQL database with full role-based governance.
          </p>
        </div>
      </div>

      <div className="flex gap-3 pt-2">
        <button
          type="button"
          onClick={onBack}
          disabled={isSubmitting}
          className="flex-1 h-12 rounded-xl text-xs font-semibold uppercase tracking-widest transition-all text-white/70 hover:text-white border border-white/10 hover:border-white/20 active:scale-95 disabled:opacity-50"
          style={{ background: "rgba(255,255,255,0.04)" }}
        >
          Back
        </button>
        <div className="flex-[2]">
          <GoldBtn onClick={handleFinish} disabled={isSubmitting}>
            {isSubmitting ? (
              <><Loader2 className="size-4 animate-spin" /> Provisioning Workspace…</>
            ) : (
              <><CheckCircle2 className="size-4" /> Finalize Registration</>
            )}
          </GoldBtn>
        </div>
      </div>
    </div>
  );
}

/* ─── Page ───────────────────────────────────────────────────────── */
export default function RegisterPage() {
  const navigate = useNavigate();
  const { setAuthSession } = useAuth();
  const [step, setStep] = useState(1);
  const [direction, setDirection] = useState(1);

  const [formData, setFormData] = useState<RegisterFormData>({
    company: "",
    location: "",
    sector: "Hospitality & Leisure",
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    brandColor: BRAND_COLORS[0] ?? "#C9A227",
  });

  const updateFormData = (patch: Partial<RegisterFormData>) => {
    setFormData((prev) => ({ ...prev, ...patch }));
  };

  const goTo = (next: number) => {
    setDirection(next > step ? 1 : -1);
    setStep(next);
  };

  const handleCompleteRegistration = async () => {
    try {
      const payload = {
        name: `${formData.firstName.trim()} ${formData.lastName.trim()}`,
        email: formData.email.trim(),
        password: formData.password,
        departmentName: formData.company.trim() || "Operations",
        title: "Principal Administrator"
      };

      const { data } = await api.post<{ user: AuthUser; token: string }>("/auth/register", payload);
      setAuthSession(data.user, data.token);
      toast.success("Account registered successfully! Welcome to Story Connect.");
      navigate("/app");
    } catch (err: any) {
      const message = err?.response?.data?.message || "Failed to register account. Please check your credentials.";
      toast.error(message);
      throw err;
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2" style={{ backgroundColor: CHARCOAL }}>
      {/* ── Left Brand Panel ── */}
      <BrandPanel />

      {/* ── Right Form Panel ── */}
      <div
        className="flex items-center justify-center px-6 py-12 sm:px-10 xl:px-16 relative"
        style={{ backgroundColor: INK }}
      >
        <div
          className="absolute top-0 right-0 left-0 h-px"
          style={{ background: `linear-gradient(90deg, transparent, ${GOLD}40, transparent)` }}
        />

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-[420px]"
        >
          {/* Mobile Logo */}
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

          {/* Heading */}
          <div className="mb-6 text-center">
            <h1
              className="text-4xl font-medium tracking-tight mb-2"
              style={{ color: IVORY, fontFamily: "'Fraunces', Georgia, serif" }}
            >
              Create Account.
            </h1>
            <p className="text-sm text-white/40">
              Register your luxury enterprise on Story Connect.
            </p>
          </div>

          {/* Step Progress */}
          <StepProgress current={step} />

          {/* Step Content */}
          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={step}
              custom={direction}
              variants={stepVariants}
              initial="enter"
              animate="center"
              exit="exit"
            >
              {step === 1 && <Step1 data={formData} update={updateFormData} onNext={() => goTo(2)} />}
              {step === 2 && <Step2 data={formData} update={updateFormData} onBack={() => goTo(1)} onNext={() => goTo(3)} />}
              {step === 3 && <Step3 data={formData} update={updateFormData} onBack={() => goTo(2)} onComplete={handleCompleteRegistration} />}
            </motion.div>
          </AnimatePresence>

          {/* Footer links */}
          <div className="mt-8 pt-6 border-t border-white/10 text-center space-y-1.5">
            <p className="text-sm text-white/40">
              Already part of the network?{" "}
              <Link
                to="/login"
                className="font-semibold transition-colors"
                style={{ color: GOLD }}
                onMouseEnter={(e) => (e.currentTarget.style.color = "#D4AB2E")}
                onMouseLeave={(e) => (e.currentTarget.style.color = GOLD)}
              >
                Sign in here
              </Link>
            </p>
            <p className="text-xs text-white/30">
              Need help?{" "}
              <a
                href="mailto:admin@hotels-story.com"
                className="font-semibold transition-colors"
                style={{ color: GOLD }}
              >
                Contact your administrator
              </a>
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
