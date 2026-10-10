import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  LockKeyhole,
  Mail,
  RefreshCcw,
  ShieldCheck,
  Sparkles,
  Trophy,
  Users,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { api } from "@/services/api";
import { toast } from "sonner";

/* ─── Brand tokens ───────────────────────────────────────────────── */
const GOLD      = "#C9A227";
const IVORY     = "#FBF9F4";
const INK       = "#191C1D";
const CHARCOAL  = "#14171A";

type Step = "email" | "verify" | "success";

/* ─── Animation ──────────────────────────────────────────────────── */
const stepVariants = {
  enter:  { opacity: 0, y: 14 },
  center: { opacity: 1, y: 0,  transition: { duration: 0.4, ease: [0.16, 1, 0.3, 1] } },
  exit:   { opacity: 0, y: -14, transition: { duration: 0.25 } },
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
      <filter id="sc-fp-g">
        <feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="4" stitchTiles="stitch"/>
        <feColorMatrix type="saturate" values="0"/>
      </filter>
      <rect width="100%" height="100%" filter="url(#sc-fp-g)"/>
    </svg>
  );
}

/* ─── Left Brand Panel ───────────────────────────────────────────── */
function BrandPanel() {
  return (
    <div className="relative hidden lg:flex flex-col justify-between min-h-screen overflow-hidden" style={{ backgroundColor: CHARCOAL }}>
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{
          backgroundImage: "url('/images/lobby-wide.jpg')",
          opacity: 0.35,
        }}
      />
      <div
        className="absolute inset-0"
        style={{
          background: `linear-gradient(160deg, rgba(20,23,26,0.6) 0%, rgba(20,23,26,0.2) 45%, rgba(20,23,26,0.85) 100%)`,
        }}
      />
      <Grain />
      <div className="absolute top-0 left-0 right-0 h-[3px]" style={{ background: `linear-gradient(90deg, transparent, ${GOLD}, transparent)` }} />

      <div className="relative z-10 flex flex-col h-full min-h-screen p-10 xl:p-14">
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

        <div className="flex-1 flex flex-col justify-center py-16">
          <p
            className="text-xs font-bold uppercase tracking-[0.2em] mb-5"
            style={{ color: GOLD }}
          >
            Account Security
          </p>
          <h1
            className="text-5xl xl:text-6xl font-medium leading-[1.08] tracking-tight mb-6"
            style={{ color: IVORY, fontFamily: "'Fraunces', Georgia, serif" }}
          >
            Multi-Layer<br />
            <span style={{ color: GOLD }}>Enterprise Protection.</span>
          </h1>
          <div className="w-14 h-[2px] mb-6 rounded-full" style={{ backgroundColor: GOLD }} />
          <p className="text-base leading-7 max-w-xs" style={{ color: "rgba(251,249,244,0.62)" }}>
            Story Connect secures organizational assets with encrypted verification and role-based administrative governance.
          </p>
        </div>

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
            <span className="text-xs">Multi-layer encryption · Enterprise RBAC</span>
          </div>
        </div>
      </div>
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
function GoldBtn({ children, disabled, type = "submit" }: {
  children: React.ReactNode; disabled?: boolean; type?: "submit" | "button";
}) {
  return (
    <button
      type={type}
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

/* ─── Step 1: Email ──────────────────────────────────────────────── */
function StepEmail({ onNext }: { onNext: (email: string, code?: string) => void }) {
  const [email,   setEmail]   = useState("");
  const [error,   setError]   = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Enter a valid work email address.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const { data } = await api.post<{ message: string; resetToken?: string }>("/auth/forgot-password", { email });
      toast.success(data.message || "Verification code dispatched.");
      onNext(email, data.resetToken);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Could not send verification code. Please check your email.");
    } finally {
      setLoading(false);
    }
  };

  const labelCls = "block text-xs font-semibold uppercase tracking-widest mb-2 text-white/50";
  const inputCls = "w-full bg-transparent text-sm outline-none placeholder:text-white/30 text-white";

  return (
    <div className="space-y-5">
      <div className="pb-4 mb-2 border-b border-white/10">
        <h2 className="text-2xl font-bold tracking-tight text-white" style={{ fontFamily: "'Fraunces', Georgia, serif" }}>
          Reset Password
        </h2>
        <p className="text-xs text-white/40 mt-1">
          Enter your organization email and we'll send a 6-digit verification code.
        </p>
      </div>

      <form className="space-y-4" onSubmit={handleSubmit}>
        <div>
          <label htmlFor="fp-email" className={labelCls}>Work Email Address</label>
          <InputWrap>
            <Mail className="size-4 shrink-0 text-white/30" />
            <input
              id="fp-email"
              type="email"
              autoComplete="email"
              placeholder="name@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputCls}
            />
          </InputWrap>
          {error && <p role="alert" className="mt-1.5 text-xs font-medium text-red-400">{error}</p>}
        </div>

        <GoldBtn disabled={loading}>
          {loading ? (
            <><Loader2 className="size-4 animate-spin" /> Sending code…</>
          ) : (
            <>Send Recovery Code <ArrowRight className="size-4" /></>
          )}
        </GoldBtn>
      </form>
    </div>
  );
}

/* ─── Step 2: OTP Verification & New Password ───────────────────── */
function StepVerify({ email, initialCode, onBack, onNext }: {
  email: string;
  initialCode?: string;
  onBack: () => void;
  onNext: () => void;
}) {
  const refs = useRef<Array<HTMLInputElement | null>>([]);
  const [digits, setDigits] = useState<string[]>(() => {
    if (initialCode && initialCode.length === 6) {
      return initialCode.split("");
    }
    return Array(6).fill("");
  });
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [resent, setResent] = useState(false);

  const handleInput = (i: number, val: string) => {
    const cleaned = val.replace(/\D/g, "");
    if (!cleaned && val !== "") return;
    const next = [...digits];
    next[i] = cleaned.slice(-1);
    setDigits(next);
    if (cleaned && i < 5) refs.current[i + 1]?.focus();
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!pasted) return;
    const next = [...digits];
    for (let j = 0; j < pasted.length; j++) {
      const char = pasted[j];
      if (char !== undefined) next[j] = char;
    }
    setDigits(next);
    const targetIdx = Math.min(pasted.length, 5);
    refs.current[targetIdx]?.focus();
  };

  const handleKeyDown = (i: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !digits[i] && i > 0) {
      refs.current[i - 1]?.focus();
    }
  };

  const handleResend = async () => {
    if (!email) {
      onBack();
      return;
    }
    try {
      const { data } = await api.post<{ message: string; resetToken?: string }>("/auth/forgot-password", { email });
      setResent(true);
      setError("");
      toast.success(data.message || "New code sent.");
      setTimeout(() => setResent(false), 3000);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to resend verification code.");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = digits.join("");
    if (token.length < 6) {
      setError("Please enter the complete 6-digit verification code.");
      return;
    }
    if (password.length < 8) {
      setError("New password must be at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match. Please re-enter your password.");
      return;
    }

    setError("");
    setLoading(true);
    try {
      await api.post("/auth/reset-password", { token, password, email });
      toast.success("Password reset successfully! You can now log in.");
      onNext();
    } catch (err: any) {
      const msg = err?.response?.data?.message;
      if (err?.response?.status === 400 || msg?.toLowerCase().includes("invalid or expired")) {
        setError("Invalid or expired verification code. Please request a new code.");
      } else if (err?.response?.status === 429) {
        setError("Too many attempts. Please try again after 15 minutes.");
      } else {
        setError(msg || "Could not reset password. Please check your verification code.");
      }
    } finally {
      setLoading(false);
    }
  };

  const labelCls = "block text-xs font-semibold uppercase tracking-widest mb-2 text-white/50";
  const inputCls = "w-full bg-transparent text-sm outline-none placeholder:text-white/30 text-white";

  return (
    <div className="space-y-5">
      <div className="pb-4 mb-2 border-b border-white/10">
        <button
          type="button"
          onClick={onBack}
          className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-white/40 hover:text-white/80 transition-colors"
        >
          <ArrowLeft className="size-3.5" /> Back
        </button>
        <h2 className="text-2xl font-bold tracking-tight text-white" style={{ fontFamily: "'Fraunces', Georgia, serif" }}>
          Verification Code
        </h2>
        <p className="text-xs text-white/40 mt-1">
          {email ? (
            <>Enter the 6-digit code sent to <span className="text-[#C9A227] font-semibold">{email}</span> and choose a new password.</>
          ) : (
            <>Enter your 6-digit verification code and choose a new password.</>
          )}
        </p>
      </div>

      <form className="space-y-4" onSubmit={handleSubmit}>
        <div>
          <label className={labelCls}>6-Digit Verification Code</label>
          <div className="flex justify-between gap-2">
            {Array.from({ length: 6 }, (_, i) => (
              <input
                key={i}
                ref={(element) => { refs.current[i] = element; }}
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={1}
                value={digits[i] || ""}
                onChange={(e) => handleInput(i, e.target.value)}
                onPaste={i === 0 ? handlePaste : undefined}
                onKeyDown={(e) => handleKeyDown(i, e)}
                className="h-14 w-full rounded-xl border text-center text-xl font-bold text-white outline-none transition-all focus:border-[#C9A227]"
                style={{
                  background: "rgba(255,255,255,0.06)",
                  borderColor: "rgba(255,255,255,0.12)",
                }}
              />
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="fp-new-password" className={labelCls}>New Password (min 8 chars)</label>
          <InputWrap>
            <LockKeyhole className="size-4 shrink-0 text-white/30" />
            <input
              id="fp-new-password"
              type={showPw ? "text" : "password"}
              placeholder="Enter new password (min. 8 characters)"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputCls}
            />
            <button
              type="button"
              onClick={() => setShowPw((v) => !v)}
              className="shrink-0 text-white/30 hover:text-white/70 transition-colors"
              aria-label={showPw ? "Hide password" : "Show password"}
            >
              {showPw ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </InputWrap>
        </div>

        <div>
          <label htmlFor="fp-confirm-password" className={labelCls}>Confirm New Password</label>
          <InputWrap>
            <LockKeyhole className="size-4 shrink-0 text-white/30" />
            <input
              id="fp-confirm-password"
              type={showConfirmPw ? "text" : "password"}
              placeholder="Re-enter your new password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className={inputCls}
            />
            <button
              type="button"
              onClick={() => setShowConfirmPw((v) => !v)}
              className="shrink-0 text-white/30 hover:text-white/70 transition-colors"
              aria-label={showConfirmPw ? "Hide password" : "Show password"}
            >
              {showConfirmPw ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </InputWrap>
        </div>

        {error && (
          <div role="alert" className="rounded-xl px-3.5 py-2.5 text-xs font-medium text-red-400 bg-red-500/10 border border-red-500/20 space-y-1">
            <p>{error}</p>
            {error.includes("expired") && (
              <button
                type="button"
                onClick={handleResend}
                className="text-[11px] font-semibold text-[#C9A227] hover:underline"
              >
                Request a new verification code
              </button>
            )}
          </div>
        )}

        <div className="text-center pt-1">
          <button
            type="button"
            onClick={handleResend}
            className="inline-flex items-center gap-1.5 text-xs font-semibold transition-colors"
            style={{ color: resent ? "#22C55E" : GOLD }}
          >
            <RefreshCcw className="size-3" />
            {resent ? "Code resent!" : "Resend Code"}
          </button>
        </div>

        <GoldBtn disabled={loading}>
          {loading ? (
            <><Loader2 className="size-4 animate-spin" /> Updating password…</>
          ) : (
            <>Reset Password &amp; Continue <ArrowRight className="size-4" /></>
          )}
        </GoldBtn>
      </form>
    </div>
  );
}

/* ─── Step 3: Success ────────────────────────────────────────────── */
function StepSuccess({ onSignIn }: { onSignIn: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-6 text-center space-y-5">
      <motion.div
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 20 }}
        className="flex size-20 items-center justify-center rounded-full"
        style={{ backgroundColor: `${GOLD}18`, border: `1px solid ${GOLD}40` }}
      >
        <CheckCircle2 className="size-10" style={{ color: GOLD }} />
      </motion.div>

      <div>
        <h2 className="text-2xl font-bold text-white" style={{ fontFamily: "'Fraunces', Georgia, serif" }}>
          Password Reset Complete
        </h2>
        <p className="text-sm text-white/50 mt-2 leading-relaxed max-w-[280px] mx-auto">
          Your credentials have been securely updated in the database. You may now log in to Story Connect.
        </p>
      </div>

      <button
        type="button"
        onClick={onSignIn}
        className="h-12 px-8 flex items-center justify-center gap-2 rounded-xl font-bold text-sm text-black transition-all shadow-sm active:scale-95"
        style={{ backgroundColor: GOLD }}
        onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "#D4AB2E")}
        onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = GOLD)}
      >
        Return to Sign In <ArrowRight className="size-4" />
      </button>
    </div>
  );
}

/* ─── Progress Dots ──────────────────────────────────────────────── */
function ProgressDots({ step }: { step: Step }) {
  if (step === "success") return null;
  const steps: Step[] = ["email", "verify"];
  const current = steps.indexOf(step);
  return (
    <div className="flex items-center justify-center gap-2 mb-6">
      {steps.map((s, i) => (
        <div key={s} className="flex items-center gap-2">
          <div
            className="rounded-full transition-all duration-300"
            style={{
              width: step === s ? "24px" : "8px",
              height: "8px",
              backgroundColor: i <= current ? GOLD : "rgba(255,255,255,0.12)",
            }}
          />
          {i === 0 && (
            <div
              className="h-px w-8 transition-colors duration-500"
              style={{ backgroundColor: current > 0 ? GOLD : "rgba(255,255,255,0.12)" }}
            />
          )}
        </div>
      ))}
    </div>
  );
}

/* ─── Page ───────────────────────────────────────────────────────── */
export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const queryCode = searchParams.get("code") || undefined;
  const queryEmail = searchParams.get("email") || "";

  const [step, setStep] = useState<Step>(() => {
    if (queryCode && queryCode.length === 6) return "verify";
    return "email";
  });
  const [email, setEmail] = useState(() => queryEmail);
  const [code, setCode] = useState<string | undefined>(() => queryCode);

  useEffect(() => {
    if (queryCode && queryCode.length === 6) {
      setCode(queryCode);
      setStep("verify");
    }
    if (queryEmail) {
      setEmail(queryEmail);
    }
  }, [queryCode, queryEmail]);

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
          className="w-full max-w-[400px]"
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

          <ProgressDots step={step} />

          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              variants={stepVariants}
              initial="enter"
              animate="center"
              exit="exit"
            >
              {step === "email" && (
                <StepEmail
                  onNext={(em, cd) => {
                    setEmail(em);
                    setCode(cd);
                    setStep("verify");
                  }}
                />
              )}
              {step === "verify" && (
                <StepVerify
                  email={email}
                  initialCode={code}
                  onBack={() => setStep("email")}
                  onNext={() => setStep("success")}
                />
              )}
              {step === "success" && <StepSuccess onSignIn={() => navigate("/login")} />}
            </motion.div>
          </AnimatePresence>

          {/* Footer links */}
          <div className="mt-8 pt-6 border-t border-white/10 text-center space-y-1.5">
            <p className="text-sm text-white/40">
              Remember your password?{" "}
              <Link
                to="/login"
                className="font-semibold transition-colors"
                style={{ color: GOLD }}
                onMouseEnter={(e) => (e.currentTarget.style.color = "#D4AB2E")}
                onMouseLeave={(e) => (e.currentTarget.style.color = GOLD)}
              >
                Sign in
              </Link>
            </p>
            <p className="text-sm text-white/40">
              New organization?{" "}
              <Link
                to="/register"
                className="font-semibold transition-colors"
                style={{ color: GOLD }}
                onMouseEnter={(e) => (e.currentTarget.style.color = "#D4AB2E")}
                onMouseLeave={(e) => (e.currentTarget.style.color = GOLD)}
              >
                Create an account
              </Link>
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
