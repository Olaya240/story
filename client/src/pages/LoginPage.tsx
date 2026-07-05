import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  BookOpen,
  Check,
  ChevronDown,
  Eye,
  EyeOff,
  Globe,
  KeyRound,
  Loader2,
  LockKeyhole,
  Mail,
  Moon,
  ShieldCheck,
  Sun,
  Trophy,
  Users
} from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { z } from "zod";
import { Button } from "@/components/ui/Button";
import { api } from "@/services/api";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/utils/cn";

const loginSchema = z.object({
  email: z.string().email("Enter a valid work email."),
  password: z.string().min(8, "Password must contain at least 8 characters.")
});

const forgotSchema = z.object({
  email: z.string().email("Enter the email linked to your account.")
});

const resetSchema = z.object({
  token: z.string().min(8, "Reset token must contain at least 8 characters."),
  password: z.string().min(12, "New password must contain at least 12 characters.")
});

type LoginForm = z.infer<typeof loginSchema>;
type ForgotForm = z.infer<typeof forgotSchema>;
type ResetForm = z.infer<typeof resetSchema>;
type AuthMode = "login" | "forgot" | "reset";

// Demo autofill only ever ships in local dev builds — never bundled into production.
const isDev = typeof import.meta !== "undefined" && Boolean((import.meta as any).env?.DEV);
const demoLogin = isDev ? { email: "redoine.elfakir@hotels-story.com", password: "StoryConnect2026!" } : { email: "", password: "" };
const demoForgot = isDev ? { email: "redoine.elfakir@hotels-story.com" } : { email: "" };
const demoReset = isDev ? { token: "demo-reset-token", password: "StoryConnect2026!" } : { token: "", password: "" };

const features = [
  { icon: Users, label: "Empowered Teams" },
  { icon: Trophy, label: "Recognize Excellence" },
  { icon: BookOpen, label: "Continuous Learning" },
  { icon: BarChart3, label: "Data-Driven Insights" }
];

const socialProviders = [
  {
    id: "google",
    label: "Google",
    icon: (
      <svg viewBox="0 0 24 24" className="size-4">
        <path fill="#4285F4" d="M23.52 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.47a5.53 5.53 0 0 1-2.4 3.63v3h3.87c2.27-2.09 3.58-5.17 3.58-8.82Z" />
        <path fill="#34A853" d="M12 24c3.24 0 5.96-1.07 7.94-2.91l-3.87-3c-1.08.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.27v3.1A12 12 0 0 0 12 24Z" />
        <path fill="#FBBC05" d="M5.27 14.28a7.2 7.2 0 0 1 0-4.56v-3.1H1.27a12 12 0 0 0 0 10.76l4-3.1Z" />
        <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.44-3.44C17.95 1.19 15.23 0 12 0A12 12 0 0 0 1.27 6.62l4 3.1C6.22 6.86 8.87 4.75 12 4.75Z" />
      </svg>
    )
  },
  {
    id: "microsoft",
    label: "Microsoft",
    icon: (
      <svg viewBox="0 0 24 24" className="size-4">
        <rect x="1" y="1" width="10" height="10" fill="#F25022" />
        <rect x="13" y="1" width="10" height="10" fill="#7FBA00" />
        <rect x="1" y="13" width="10" height="10" fill="#00A4EF" />
        <rect x="13" y="13" width="10" height="10" fill="#FFB900" />
      </svg>
    )
  },
  {
    id: "apple",
    label: "Apple",
    icon: (
      <svg viewBox="0 0 24 24" className="size-4 fill-ink">
        <path d="M16.36 1.43c0 1.14-.42 2.2-1.25 3.05-.87.9-2.06 1.6-3.16 1.5-.13-1.1.44-2.24 1.24-3.02.86-.86 2.28-1.5 3.17-1.53Zm3.66 16.86c-.32.75-.69 1.44-1.13 2.09-.6.9-1.11 1.53-1.7 2.06-.6.55-1.24.86-1.98.87-.71.02-1.05-.24-1.85-.63-.8-.4-1.53-.63-2.4-.63-.9 0-1.65.24-2.42.63-.79.4-1.19.6-1.87.63-.7.03-1.4-.34-2.02-.9-.61-.55-1.19-1.24-1.77-2.1-.6-.9-1.1-1.95-1.5-3.14-.42-1.28-.63-2.51-.63-3.71 0-1.37.3-2.55.89-3.55.47-.8 1.1-1.44 1.9-1.9.79-.46 1.63-.7 2.55-.72.72-.02 1.42.24 2.32.63.68.29 1.13.44 1.34.44.16 0 .68-.17 1.53-.51.86-.34 1.58-.48 2.19-.44.9.06 1.72.32 2.42.79.62.42 1.13.98 1.5 1.67-.7.43-1.24.94-1.65 1.55-.5.75-.75 1.6-.72 2.53.03 1.1.4 2.02 1.09 2.75.32.35.7.63 1.13.85-.09.28-.19.55-.31.83Z" />
      </svg>
    )
  }
];

const languages = [
  { code: "en", label: "English" },
  { code: "fr", label: "Français" },
  { code: "ar", label: "العربية" }
];

function HexLogo({ className, animate = false }: { className?: string; animate?: boolean }) {
  return (
    <svg viewBox="0 0 48 48" className={className} fill="none">
      <motion.path
        d="M24 2 43 13v22L24 46 5 35V13Z"
        stroke="currentColor"
        strokeWidth="1.5"
        initial={animate ? { pathLength: 0, opacity: 0 } : false}
        animate={animate ? { pathLength: 1, opacity: 1 } : undefined}
        transition={{ duration: 1.1, ease: "easeInOut", delay: 0.15 }}
      />
      <text x="24" y="30" textAnchor="middle" fontSize="16" fontFamily="serif" fill="currentColor">
        SC
      </text>
    </svg>
  );
}

// Fine editorial grain — the one signature texture that carries the print-magazine,
// five-star-hospitality feel across the hero panel without adding motion or clutter.
function GrainOverlay() {
  return (
    <svg aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.06] mix-blend-overlay">
      <filter id="sc-grain">
        <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" stitchTiles="stitch" />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <rect width="100%" height="100%" filter="url(#sc-grain)" />
    </svg>
  );
}

// A slow, single light sweep across the lobby image — evokes ambient hospitality
// lighting. One orchestrated moment rather than scattered effects, and it's skipped
// entirely for people who've asked their system for reduced motion.
function LightSweep() {
  const shouldReduceMotion = useReducedMotion();
  if (shouldReduceMotion) return null;
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <motion.div
        className="absolute inset-y-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-gold/[0.08] to-transparent"
        initial={{ x: "-140%" }}
        animate={{ x: "220%" }}
        transition={{ duration: 10, repeat: Infinity, repeatDelay: 3, ease: "easeInOut" }}
      />
    </div>
  );
}

function FieldError({ id, message }: { id?: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="mt-2 text-xs font-medium text-red-600">
      {message}
    </p>
  );
}

function getPasswordStrength(pw: string) {
  let score = 0;
  if (pw.length >= 12) score++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  return score;
}

const strengthCopy = ["Too short", "Weak", "Fair", "Good", "Strong"];

function PasswordStrengthMeter({ value, dark }: { value: string; dark: boolean }) {
  if (!value) return null;
  const score = getPasswordStrength(value);
  const barColors = ["bg-red-500", "bg-orange-500", "bg-amber-500", "bg-emerald-500"];
  return (
    <div className="mt-2.5">
      <div className="flex gap-1.5">
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            className={cn(
              "h-1 flex-1 rounded-full transition-colors duration-300",
              i < score ? barColors[score - 1] : dark ? "bg-white/10" : "bg-black/[0.08]"
            )}
          />
        ))}
      </div>
      <p className={cn("mt-1.5 text-xs font-medium", dark ? "text-white/50" : "text-muted-foreground")}>
        {strengthCopy[score]}
      </p>
    </div>
  );
}

const panelVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.09, delayChildren: 0.15 } }
};

const itemVariants = {
  hidden: { opacity: 0, y: 14 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] } }
};

export default function LoginPage() {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const shouldReduceMotion = useReducedMotion();
  const [mode, setMode] = useState<AuthMode>("login");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [language, setLanguage] = useState<(typeof languages)[number]>(languages[0]!);
  const [langMenuOpen, setLangMenuOpen] = useState(false);

  const loginForm = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: demoLogin
  });

  const forgotForm = useForm<ForgotForm>({
    resolver: zodResolver(forgotSchema),
    defaultValues: demoForgot
  });

  const resetForm = useForm<ResetForm>({
    resolver: zodResolver(resetSchema),
    defaultValues: demoReset
  });

  const resetPasswordValue = resetForm.watch("password") ?? "";

  if (isAuthenticated) return <Navigate to="/app" replace />;

  const changeMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setError("");
    setSuccess("");
  };

  const theme = darkMode
    ? {
        panelBg: "bg-navy",
        text: "text-white",
        muted: "text-white/55",
        border: "border-white/[0.12]",
        inputBg: "bg-white/[0.04]",
        hoverBg: "hover:bg-white/[0.06]",
        divider: "bg-white/[0.12]",
        cardBg: "bg-white/[0.03]"
      }
    : {
        panelBg: "bg-white",
        text: "text-ink",
        muted: "text-muted-foreground",
        border: "border-black/[0.08]",
        inputBg: "bg-white",
        hoverBg: "hover:bg-[#f7f8fb]",
        divider: "bg-black/[0.08]",
        cardBg: "bg-white"
      };

  return (
    <main className="flex min-h-screen items-center justify-center bg-navy p-4 sm:p-6 lg:p-8">
      <div className="grid w-full max-w-6xl overflow-hidden rounded-[32px] shadow-[0_40px_120px_rgba(0,0,0,.45)] lg:grid-cols-2">
        {/* Left: brand / imagery panel */}
        <motion.section
          initial="hidden"
          animate="visible"
          variants={shouldReduceMotion ? undefined : panelVariants}
          className="relative hidden min-h-[720px] lg:block"
        >
          <div
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: "url('/images/hotel-lobby.jpg')" }}
          />
          <div className="absolute inset-0 bg-gradient-to-b from-navy/80 via-navy/55 to-navy/85" />
          <div className="absolute inset-0 bg-gradient-to-tr from-navy/20 via-transparent to-transparent" />
          <LightSweep />
          <GrainOverlay />

          <div className="relative flex h-full flex-col justify-between p-10 xl:p-12">
            <motion.div variants={shouldReduceMotion ? undefined : itemVariants}>
              <Link to="/" className="inline-flex items-center gap-3">
                <span className="grid size-12 place-items-center rounded-2xl border border-gold/40 text-gold">
                  <HexLogo className="size-7" animate={!shouldReduceMotion} />
                </span>
                <span>
                  <span className="block text-base font-semibold tracking-[0.16em] text-white">STORY CONNECT</span>
                  <span className="text-[11px] font-medium tracking-[0.18em] text-gold/80">EMPLOYEE EXPERIENCE PLATFORM</span>
                </span>
              </Link>
            </motion.div>

            <div className="max-w-xl">
              <motion.h1
                variants={shouldReduceMotion ? undefined : itemVariants}
                className="font-serif text-5xl font-medium leading-tight text-white xl:text-[3.4rem]"
              >
                Elevating People.
                <br />
                Elevating <span className="text-gold">Experiences.</span>
              </motion.h1>
              <motion.span
                variants={shouldReduceMotion ? undefined : itemVariants}
                className="mt-4 block h-[3px] w-14 origin-left rounded-full bg-gold"
              />
              <motion.p
                variants={shouldReduceMotion ? undefined : itemVariants}
                className="mt-5 max-w-md text-base leading-7 text-white/75"
              >
                Story Connect is the all-in-one platform that empowers hotel teams to connect, grow, and deliver exceptional experiences every day.
              </motion.p>
            </div>

            <motion.div variants={shouldReduceMotion ? undefined : itemVariants}>
              <div className="grid grid-cols-2 gap-6 rounded-[24px] border border-white/10 bg-navy/60 p-6 backdrop-blur-xl sm:grid-cols-4">
                {features.map(({ icon: Icon, label }) => (
                  <div key={label} className="group flex flex-col items-center gap-3 text-center">
                    <span className="grid size-11 place-items-center rounded-full border border-gold/25 bg-gold/[0.06] transition-colors duration-300 group-hover:border-gold/50 group-hover:bg-gold/10">
                      <Icon className="size-5 text-gold" />
                    </span>
                    <p className="text-xs font-medium leading-5 text-white/85">{label}</p>
                  </div>
                ))}
              </div>

              <div className="mt-6 flex items-center gap-2 text-sm text-white/65">
                <ShieldCheck className="size-4 text-gold" />
                Trusted by luxury hotels worldwide
              </div>
            </motion.div>
          </div>

          <div className="absolute bottom-6 right-6 grid size-11 place-items-center rounded-xl border border-gold/50 text-gold">
            <HexLogo className="size-6" />
          </div>
        </motion.section>

        {/* Right: form panel */}
        <section
          className={cn(
            "relative flex items-center justify-center px-6 py-12 transition-colors duration-500 sm:px-10 lg:px-14",
            theme.panelBg
          )}
        >
          <div className="absolute right-6 top-6 flex items-center gap-2 sm:right-10 sm:top-8">
            <div className="relative">
              <button
                type="button"
                onClick={() => setLangMenuOpen((v) => !v)}
                aria-expanded={langMenuOpen}
                aria-haspopup="listbox"
                className={cn(
                  "flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/50",
                  theme.border,
                  theme.muted,
                  darkMode ? "hover:text-white" : "hover:text-ink"
                )}
              >
                <Globe className="size-4" />
                {language.label}
                <ChevronDown className={cn("size-3.5 transition-transform", langMenuOpen && "rotate-180")} />
              </button>
              <AnimatePresence>
                {langMenuOpen ? (
                  <motion.ul
                    role="listbox"
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.15 }}
                    className={cn(
                      "absolute right-0 top-full z-10 mt-2 w-36 overflow-hidden rounded-xl border shadow-lg",
                      theme.border,
                      theme.cardBg
                    )}
                  >
                    {languages.map((lng) => (
                      <li key={lng.code}>
                        <button
                          type="button"
                          role="option"
                          aria-selected={lng.code === language.code}
                          onClick={() => {
                            setLanguage(lng);
                            setLangMenuOpen(false);
                          }}
                          className={cn(
                            "flex w-full items-center justify-between px-3.5 py-2.5 text-left text-sm transition",
                            theme.text,
                            theme.hoverBg
                          )}
                        >
                          {lng.label}
                          {lng.code === language.code ? <Check className="size-3.5 text-gold" /> : null}
                        </button>
                      </li>
                    ))}
                  </motion.ul>
                ) : null}
              </AnimatePresence>
            </div>
            <button
              type="button"
              onClick={() => setDarkMode((v) => !v)}
              aria-label={darkMode ? "Switch to light theme" : "Switch to dark theme"}
              aria-pressed={darkMode}
              className={cn(
                "grid size-9 place-items-center rounded-full border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/50",
                theme.border,
                theme.muted,
                darkMode ? "hover:text-white" : "hover:text-ink"
              )}
            >
              {darkMode ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </button>
          </div>

          <motion.div
            initial={shouldReduceMotion ? undefined : { opacity: 0, y: 18 }}
            animate={shouldReduceMotion ? undefined : { opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1], delay: 0.1 }}
            className="w-full max-w-sm"
          >
            <div className="mb-8 lg:hidden">
              <Link to="/" className="inline-flex items-center gap-3">
                <span className="grid size-11 place-items-center rounded-2xl bg-navy text-gold">
                  <HexLogo className="size-6" />
                </span>
                <span className={cn("text-lg font-semibold tracking-[0.1em]", darkMode ? "text-white" : "text-navy")}>
                  STORY CONNECT
                </span>
              </Link>
            </div>

            <div className="mb-8 text-center">
              {mode !== "login" ? (
                <button
                  type="button"
                  onClick={() => changeMode("login")}
                  className={cn(
                    "mb-4 inline-flex items-center gap-1.5 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/50 rounded",
                    theme.muted,
                    darkMode ? "hover:text-white" : "hover:text-ink"
                  )}
                >
                  <ArrowLeft className="size-4" />
                  Back to sign in
                </button>
              ) : null}
              <h1 className={cn("font-serif text-4xl font-medium", darkMode ? "text-white" : "text-navy")}>
                {mode === "login" ? "Welcome back" : mode === "forgot" ? "Recover access" : "Set a new password"}
              </h1>
              <p className={cn("mt-2 text-sm", theme.muted)}>
                {mode === "login"
                  ? "Sign in to your Story Connect account"
                  : mode === "forgot"
                    ? "We'll queue reset instructions for your work email."
                    : "Paste your token and choose a new password."}
              </p>
            </div>

            <div aria-live="polite">
              <AnimatePresence mode="wait">
                {success ? (
                  <motion.div
                    key="success"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="mb-5 overflow-hidden rounded-2xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700"
                  >
                    {success}
                  </motion.div>
                ) : null}
                {error ? (
                  <motion.p
                    key="error"
                    role="alert"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="mb-5 overflow-hidden rounded-2xl bg-red-500/10 px-4 py-3 text-sm text-red-600"
                  >
                    {error}
                  </motion.p>
                ) : null}
              </AnimatePresence>
            </div>

            {mode === "login" ? (
              <form
                className="space-y-5"
                onSubmit={loginForm.handleSubmit(async (values) => {
                  setError("");
                  setSuccess("");
                  try {
                    await login(values.email, values.password);
                    navigate("/app");
                  } catch {
                    setError("The email or password is not correct.");
                  }
                })}
              >
                <label className="block" htmlFor="login-email">
                  <span className={cn("text-sm font-medium", theme.text)}>Email address</span>
                  <div
                    className={cn(
                      "mt-2 flex h-12 items-center gap-2 rounded-2xl border px-3.5 shadow-sm transition focus-within:ring-2 focus-within:ring-gold/40",
                      theme.border,
                      theme.inputBg
                    )}
                  >
                    <Mail className={cn("size-4 shrink-0", theme.muted)} />
                    <input
                      id="login-email"
                      type="email"
                      autoComplete="email"
                      aria-invalid={!!loginForm.formState.errors.email}
                      aria-describedby={loginForm.formState.errors.email ? "login-email-error" : undefined}
                      className={cn("w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground", theme.text)}
                      placeholder="Enter your email"
                      {...loginForm.register("email")}
                    />
                  </div>
                  <FieldError id="login-email-error" message={loginForm.formState.errors.email?.message} />
                </label>

                <label className="block" htmlFor="login-password">
                  <span className={cn("text-sm font-medium", theme.text)}>Password</span>
                  <div
                    className={cn(
                      "mt-2 flex h-12 items-center gap-2 rounded-2xl border px-3.5 shadow-sm transition focus-within:ring-2 focus-within:ring-gold/40",
                      theme.border,
                      theme.inputBg
                    )}
                  >
                    <LockKeyhole className={cn("size-4 shrink-0", theme.muted)} />
                    <input
                      id="login-password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      aria-invalid={!!loginForm.formState.errors.password}
                      aria-describedby={loginForm.formState.errors.password ? "login-password-error" : undefined}
                      className={cn("w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground", theme.text)}
                      placeholder="Enter your password"
                      {...loginForm.register("password")}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className={cn("shrink-0 transition focus-visible:outline-none", theme.muted, darkMode ? "hover:text-white" : "hover:text-ink")}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                  <FieldError id="login-password-error" message={loginForm.formState.errors.password?.message} />
                  <div className="mt-2 flex justify-end">
                    <button
                      type="button"
                      onClick={() => changeMode("forgot")}
                      className="rounded text-sm font-medium text-gold transition hover:text-gold/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/50"
                    >
                      Forgot password?
                    </button>
                  </div>
                </label>

                <label className={cn("flex items-center gap-2 text-sm", theme.text)}>
                  <input
                    type="checkbox"
                    defaultChecked
                    className="size-4 rounded accent-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/50"
                  />
                  Remember me
                </label>

                <Button
                  className="h-12 w-full rounded-2xl bg-navy text-white hover:bg-navy/90 disabled:cursor-not-allowed disabled:opacity-70"
                  disabled={loginForm.formState.isSubmitting}
                >
                  {loginForm.formState.isSubmitting ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      Signing in…
                    </>
                  ) : (
                    <>
                      Sign in
                      <ArrowRight className="size-4" />
                    </>
                  )}
                </Button>

                <div className="relative py-2 text-center">
                  <span className={cn("relative px-3 text-xs font-medium uppercase tracking-wide", theme.panelBg, theme.muted)}>
                    or continue with
                  </span>
                  <div className={cn("absolute inset-x-0 top-1/2 -z-10 h-px -translate-y-1/2", theme.divider)} />
                </div>

                <div className="grid grid-cols-3 gap-3">
                  {socialProviders.map((provider) => (
                    <button
                      key={provider.id}
                      type="button"
                      className={cn(
                        "flex h-11 items-center justify-center gap-2 rounded-xl border text-sm font-medium shadow-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/50",
                        theme.border,
                        theme.inputBg,
                        theme.text,
                        theme.hoverBg
                      )}
                    >
                      {provider.icon}
                      {provider.label}
                    </button>
                  ))}
                </div>

                <p className={cn("pt-2 text-center text-sm", theme.muted)}>
                  Don&apos;t have an account?{" "}
                  <a href="mailto:admin@hotels-story.com" className="rounded font-medium text-gold hover:text-gold/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/50">
                    Contact your administrator
                  </a>
                </p>
              </form>
            ) : null}

            {mode === "forgot" ? (
              <form
                className="space-y-5"
                onSubmit={forgotForm.handleSubmit(async (values) => {
                  setError("");
                  setSuccess("");
                  try {
                    const { data } = await api.post<{ message: string }>("/auth/forgot-password", values);
                    setSuccess(data.message);
                  } catch {
                    setError("We could not start the password reset flow. Please try again.");
                  }
                })}
              >
                <label className="block" htmlFor="forgot-email">
                  <span className={cn("text-sm font-medium", theme.text)}>Work email</span>
                  <div
                    className={cn(
                      "mt-2 flex h-12 items-center gap-2 rounded-2xl border px-3.5 shadow-sm transition focus-within:ring-2 focus-within:ring-gold/40",
                      theme.border,
                      theme.inputBg
                    )}
                  >
                    <Mail className={cn("size-4 shrink-0", theme.muted)} />
                    <input
                      id="forgot-email"
                      type="email"
                      autoComplete="email"
                      aria-invalid={!!forgotForm.formState.errors.email}
                      aria-describedby={forgotForm.formState.errors.email ? "forgot-email-error" : undefined}
                      className={cn("w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground", theme.text)}
                      placeholder="Enter your work email"
                      {...forgotForm.register("email")}
                    />
                  </div>
                  <FieldError id="forgot-email-error" message={forgotForm.formState.errors.email?.message} />
                </label>

                <Button
                  className="h-12 w-full rounded-2xl bg-navy text-white hover:bg-navy/90 disabled:cursor-not-allowed disabled:opacity-70"
                  disabled={forgotForm.formState.isSubmitting}
                >
                  {forgotForm.formState.isSubmitting ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      Sending…
                    </>
                  ) : (
                    <>
                      Send reset instructions
                      <ArrowRight className="size-4" />
                    </>
                  )}
                </Button>

                <p className={cn("text-center text-sm", theme.muted)}>
                  Have a reset token already?{" "}
                  <button
                    type="button"
                    onClick={() => changeMode("reset")}
                    className="rounded font-medium text-gold hover:text-gold/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/50"
                  >
                    Reset password
                  </button>
                </p>
              </form>
            ) : null}

            {mode === "reset" ? (
              <form
                className="space-y-5"
                onSubmit={resetForm.handleSubmit(async (values) => {
                  setError("");
                  setSuccess("");
                  try {
                    const { data } = await api.post<{ message: string }>("/auth/reset-password", values);
                    setSuccess(`${data.message} You can now sign in with your workspace credentials.`);
                  } catch {
                    setError("We could not reset the password. Check the token and password length.");
                  }
                })}
              >
                <label className="block" htmlFor="reset-token">
                  <span className={cn("text-sm font-medium", theme.text)}>Reset token</span>
                  <div
                    className={cn(
                      "mt-2 flex h-12 items-center gap-2 rounded-2xl border px-3.5 shadow-sm transition focus-within:ring-2 focus-within:ring-gold/40",
                      theme.border,
                      theme.inputBg
                    )}
                  >
                    <KeyRound className={cn("size-4 shrink-0", theme.muted)} />
                    <input
                      id="reset-token"
                      autoComplete="one-time-code"
                      aria-invalid={!!resetForm.formState.errors.token}
                      aria-describedby={resetForm.formState.errors.token ? "reset-token-error" : undefined}
                      className={cn("w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground", theme.text)}
                      {...resetForm.register("token")}
                    />
                  </div>
                  <FieldError id="reset-token-error" message={resetForm.formState.errors.token?.message} />
                </label>

                <label className="block" htmlFor="reset-password">
                  <span className={cn("text-sm font-medium", theme.text)}>New password</span>
                  <div
                    className={cn(
                      "mt-2 flex h-12 items-center gap-2 rounded-2xl border px-3.5 shadow-sm transition focus-within:ring-2 focus-within:ring-gold/40",
                      theme.border,
                      theme.inputBg
                    )}
                  >
                    <LockKeyhole className={cn("size-4 shrink-0", theme.muted)} />
                    <input
                      id="reset-password"
                      type="password"
                      autoComplete="new-password"
                      aria-invalid={!!resetForm.formState.errors.password}
                      aria-describedby={resetForm.formState.errors.password ? "reset-password-error" : undefined}
                      className={cn("w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground", theme.text)}
                      {...resetForm.register("password")}
                    />
                  </div>
                  <FieldError id="reset-password-error" message={resetForm.formState.errors.password?.message} />
                  <PasswordStrengthMeter value={resetPasswordValue} dark={darkMode} />
                </label>

                <Button
                  className="h-12 w-full rounded-2xl bg-navy text-white hover:bg-navy/90 disabled:cursor-not-allowed disabled:opacity-70"
                  disabled={resetForm.formState.isSubmitting}
                >
                  {resetForm.formState.isSubmitting ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      Resetting…
                    </>
                  ) : (
                    <>
                      Reset password
                      <ArrowRight className="size-4" />
                    </>
                  )}
                </Button>
              </form>
            ) : null}
          </motion.div>
        </section>
      </div>
    </main>
  );
}
