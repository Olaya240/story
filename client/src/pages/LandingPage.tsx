import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "framer-motion";
import type { MotionValue } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  BarChart3,
  Bell,
  CheckCircle2,
  Ear,
  GraduationCap,
  MessageSquareText,
  Play,
  Quote,
  ShieldCheck,
  Smile,
  TrendingUp
} from "lucide-react";
import { Link } from "react-router-dom";

/**
 * STORY CONNECT — Employee Experience Platform for luxury hotels
 * -----------------------------------------------------------------------
 * Design direction: editorial luxury. Think a hand-bound hotel ledger
 * rebuilt as software — Didone display serif, warm ivory paper tones,
 * a single restrained gold, and a "ledger" motif (hairline rules, thin
 * dividers, serif numerals) standing in for the generic stat-card grid.
 *
 * Fonts (add to index.html <head>):
 * <link rel="preconnect" href="https://fonts.googleapis.com">
 * <link href="https://fonts.googleapis.com/css2?family=Bodoni+Moda:ital,opsz,wght@0,6..96,400..700;1,6..96,400..700&family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
 * -----------------------------------------------------------------------
 */

const display = "'Bodoni Moda', 'Playfair Display', ui-serif, Georgia, serif";
const body = "'Inter', ui-sans-serif, system-ui, -apple-system, sans-serif";

const ink = "#081120";
const inkDeep = "#050b16";
const gold = "#D4AF37";
const goldSoft = "#E7C978";
const paper = "#F9F7F2";
const line = "#E7E2D8";
const muted = "#6B6459";

const navItems = ["Platform", "Solutions", "Philosophy", "Case Studies"];

const hotelNames = ["Four Seasons", "The Ritz-Carlton", "Mandarin Oriental", "Raffles", "Sofitel", "Aman"];

const journeySteps = [
  {
    numeral: "I",
    title: "Connect",
    tagline: "One voice, every shift.",
    copy: "Internal news, announcements, and notifications reach every department and every shift the moment they matter — no bulletin boards, no missed handoffs.",
    icon: MessageSquareText
  },
  {
    numeral: "II",
    title: "Recognize",
    tagline: "Excellence, made visible.",
    copy: "Badges and rewards turn a guest compliment or a flawless recovery into a moment that's captured, celebrated, and remembered across the team.",
    icon: Award
  },
  {
    numeral: "III",
    title: "Develop",
    tagline: "Careers, given direction.",
    copy: "Training, courses, and certificates on role-specific paths turn your best people into your longest-tenured people.",
    icon: GraduationCap
  },
  {
    numeral: "IV",
    title: "Listen",
    tagline: "Every voice, heard.",
    copy: "Pulse surveys reach every employee on their own time, surfacing honest feedback without the fatigue of a once-a-year review.",
    icon: Ear
  },
  {
    numeral: "V",
    title: "Improve",
    tagline: "Insight, acted on.",
    copy: "HR analytics and turnover prediction turn engagement, recognition, and survey data into decisions leadership can actually act on.",
    icon: TrendingUp
  }
];

const heroStats = [
  { value: "95%", label: "Satisfaction" },
  { value: "50+", label: "Hotels" },
  { value: "20K+", label: "Employees" },
  { value: "98%", label: "Support" }
];

// Subtle grain, used to keep flat gradients from feeling synthetic.
const noiseUrl =
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='120' height='120'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%25' height='100%25' filter='url(%23n)'/></svg>";

const ledger = [
  { value: "95%", label: "Satisfaction", sub: "Average across properties" },
  { value: "50+", label: "Hotels", sub: "On five continents" },
  { value: "20K+", label: "Employees", sub: "Connected daily" },
  { value: "98%", label: "Support", sub: "Client satisfaction" }
];

const testimonials = [
  {
    quote: "Recognition used to happen in passing. Now it happens on the record — and our people feel the difference.",
    name: "Maria Lopez",
    role: "HR Director, Four Seasons"
  },
  {
    quote: "Our training completion rate nearly doubled within a quarter, without a single additional reminder email.",
    name: "John Smith",
    role: "General Manager, The Ritz-Carlton"
  },
  {
    quote: "For the first time, we can show ownership exactly how culture connects to guest scores.",
    name: "Sophie Dubois",
    role: "HR Manager, Sofitel"
  }
];

function Mark() {
  return (
    <span
      className="grid size-8 place-items-center rounded-full border"
      style={{ borderColor: `${gold}66`, color: gold }}
    >
      <span className="text-[15px] leading-none" style={{ fontFamily: display }}>
        S
      </span>
    </span>
  );
}

function GoldRule({ width = 40 }: { width?: number }) {
  return <span className="block h-px" style={{ width, background: `linear-gradient(90deg, ${gold}, transparent)` }} />;
}

/* ---------------------------------------------------------------------- */
/* Navigation — floating glass pill, shrinks on scroll                     */
/* ---------------------------------------------------------------------- */

function Header() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className="fixed inset-x-0 top-0 z-50 flex justify-center px-4 pt-4 sm:pt-6">
      <motion.header
        animate={{
          width: scrolled ? "min(880px, 94vw)" : "min(1180px, 96vw)",
          paddingTop: scrolled ? 10 : 16,
          paddingBottom: scrolled ? 10 : 16
        }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="flex items-center justify-between gap-6 rounded-full border px-6 backdrop-blur-3xl"
        style={{
          background: "rgba(6,13,26,0.76)",
          borderColor: "rgba(255,255,255,0.14)",
          boxShadow: "0 24px 70px -18px rgba(0,0,0,0.62), inset 0 1px 0 rgba(255,255,255,0.06)"
        }}
      >
        <Link to="/" className="flex items-center gap-2.5">
          <Mark />
          <span className="text-[15px] tracking-[0.01em]" style={{ fontFamily: display, fontStyle: "italic", color: "#ffffff" }}>
            Story Connect
          </span>
        </Link>

        <nav className="hidden items-center gap-8 lg:flex">
          {navItems.map((item) => (
            <a
              key={item}
              href={`#${item.toLowerCase().replace(" ", "-")}`}
              className="text-[12.5px] font-medium tracking-[0.01em] transition"
              style={{ fontFamily: body, color: "rgba(255,255,255,0.85)" }}
              onMouseEnter={(event) => { (event.currentTarget as HTMLAnchorElement).style.color = "#ffffff"; }}
              onMouseLeave={(event) => { (event.currentTarget as HTMLAnchorElement).style.color = "rgba(255,255,255,0.85)"; }}
            >
              {item}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-5">
          <Link
            to="/login"
            className="hidden text-[12.5px] font-medium transition sm:block"
            style={{ fontFamily: body, color: "rgba(255,255,255,0.8)" }}
            onMouseEnter={(event) => { (event.currentTarget as HTMLAnchorElement).style.color = "#ffffff"; }}
            onMouseLeave={(event) => { (event.currentTarget as HTMLAnchorElement).style.color = "rgba(255,255,255,0.8)"; }}
          >
            Sign in
          </Link>
          <Link
            to="/login"
            className="rounded-full px-5 py-2.5 text-[12.5px] font-semibold transition hover:brightness-110"
            style={{ fontFamily: body, background: gold, color: ink }}
          >
            Request Access
          </Link>
        </div>
      </motion.header>
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/* Hero — dark editorial, single interactive product preview               */
/* ---------------------------------------------------------------------- */

function HeroPreview({ tiltX, tiltY }: { tiltX: MotionValue<number>; tiltY: MotionValue<number> }) {
  const stats = [
    { label: "Satisfaction", value: "92%", tone: goldSoft },
    { label: "Training", value: "76%", tone: "#9db8dd" },
    { label: "Recognitions", value: "128", tone: goldSoft }
  ];
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.div className="relative" style={prefersReducedMotion ? undefined : { rotateX: tiltX, rotateY: tiltY, transformPerspective: 1400 }}>
      <div
        className="overflow-hidden rounded-[22px] border shadow-[0_60px_140px_-40px_rgba(0,0,0,0.65)]"
        style={{ borderColor: "rgba(255,255,255,0.08)", background: inkDeep }}
      >
        <div className="flex items-center gap-3 border-b px-5 py-3" style={{ borderColor: "rgba(255,255,255,0.06)" }}>
          <div className="flex gap-1.5">
            <span className="size-2 rounded-full bg-[#ff5f57]" />
            <span className="size-2 rounded-full bg-[#febc2e]" />
            <span className="size-2 rounded-full bg-[#28c840]" />
          </div>
          <div
            className="mx-auto flex h-6 w-full max-w-xs items-center justify-center gap-1.5 rounded-md text-[10px]"
            style={{ background: "rgba(255,255,255,0.05)", color: "rgba(255,255,255,0.35)" }}
          >
            <ShieldCheck className="size-2.5" /> app.storyconnect.io
          </div>
          <div className="w-9" />
        </div>

        <div className="p-6 sm:p-8" style={{ background: paper }}>
          <p className="text-[10px] font-medium uppercase tracking-[0.18em]" style={{ color: muted, fontFamily: body }}>
            Good morning, Sarah
          </p>
          <h3 className="mt-1 text-[22px]" style={{ fontFamily: display, color: ink, fontStyle: "italic" }}>
            Morning Briefing
          </h3>

          <div className="mt-6 grid grid-cols-3 gap-4">
            {stats.map((stat) => (
              <div key={stat.label} className="rounded-xl border bg-white p-4" style={{ borderColor: line }}>
                <p className="text-[9px] font-semibold uppercase tracking-[0.1em]" style={{ color: muted, fontFamily: body }}>
                  {stat.label}
                </p>
                <p className="mt-2 text-xl" style={{ fontFamily: display, color: ink }}>
                  {stat.value}
                </p>
                <span className="mt-2 block h-1 w-full rounded-full" style={{ background: `${stat.tone}33` }}>
                  <span className="block h-1 rounded-full" style={{ width: "70%", background: stat.tone }} />
                </span>
              </div>
            ))}
          </div>

          <div className="mt-5 rounded-xl border bg-white p-4" style={{ borderColor: line }}>
            <p className="text-[9px] font-semibold uppercase tracking-[0.1em]" style={{ color: muted, fontFamily: body }}>
              Recent recognition
            </p>
            <div className="mt-3 flex items-center gap-3">
              <span className="grid size-9 place-items-center rounded-full text-[11px] font-semibold" style={{ background: ink, color: "#ffffff" }}>
                AA
              </span>
              <div>
                <p className="text-[13px] font-semibold" style={{ color: ink, fontFamily: body }}>
                  Ahmed Ala
                </p>
                <p className="text-[11.5px]" style={{ color: muted, fontFamily: body }}>
                  Recognized for guest recovery excellence
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* floating recognition toast — aria-hidden: decorative proof, not content */}
      <motion.div
        aria-hidden="true"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.9, duration: 0.6 }}
        whileHover={prefersReducedMotion ? undefined : { y: -3 }}
        className="absolute -right-6 -top-6 hidden w-52 rounded-2xl border p-4 backdrop-blur-xl sm:block"
        style={{
          background: "rgba(8,17,32,0.85)",
          borderColor: `${gold}40`,
          boxShadow: "0 30px 60px -20px rgba(0,0,0,0.5)",
          translateZ: 40
        }}
      >
        <div className="flex items-center gap-2">
          <Award className="size-3.5" style={{ color: gold }} />
          <p className="text-[10px] font-semibold uppercase tracking-[0.1em]" style={{ fontFamily: body, color: "rgba(255,255,255,0.7)" }}>
            New recognition
          </p>
        </div>
        <p className="mt-2 text-[13px]" style={{ fontFamily: body, color: "#ffffff" }}>
          "Always going above and beyond." — Fatima Z.
        </p>
      </motion.div>

      {/* floating training ring */}
      <motion.div
        aria-hidden="true"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.15, duration: 0.6 }}
        whileHover={prefersReducedMotion ? undefined : { y: -3 }}
        className="absolute -bottom-8 -left-6 hidden items-center gap-3 rounded-2xl border p-4 backdrop-blur-xl sm:flex"
        style={{
          background: "rgba(8,17,32,0.85)",
          borderColor: `${gold}40`,
          boxShadow: "0 30px 60px -20px rgba(0,0,0,0.5)",
          translateZ: 40
        }}
      >
        <svg viewBox="0 0 36 36" className="size-10 -rotate-90">
          <circle cx="18" cy="18" r="15.5" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="3" />
          <motion.circle
            cx="18"
            cy="18"
            r="15.5"
            fill="none"
            stroke={gold}
            strokeWidth="3"
            strokeDasharray={2 * Math.PI * 15.5}
            initial={{ strokeDashoffset: 2 * Math.PI * 15.5 }}
            animate={{ strokeDashoffset: 2 * Math.PI * 15.5 * (1 - 0.76) }}
            transition={{ duration: prefersReducedMotion ? 0 : 1.2, delay: 1.3, ease: "easeOut" }}
            strokeLinecap="round"
          />
        </svg>
        <div>
          <p className="text-[13px] font-semibold" style={{ fontFamily: body, color: "#ffffff" }}>
            76% complete
          </p>
          <p className="text-[11px]" style={{ fontFamily: body, color: "rgba(255,255,255,0.55)" }}>
            Guest Experience path
          </p>
        </div>
      </motion.div>

      {/* floating satisfaction widget */}
      <motion.div
        aria-hidden="true"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.4, duration: 0.6 }}
        whileHover={prefersReducedMotion ? undefined : { y: -3 }}
        className="absolute -right-5 bottom-16 hidden w-40 items-center gap-2.5 rounded-2xl border p-3.5 backdrop-blur-xl lg:flex"
        style={{
          background: "rgba(8,17,32,0.85)",
          borderColor: `${gold}40`,
          boxShadow: "0 30px 60px -20px rgba(0,0,0,0.5)",
          translateZ: 60
        }}
      >
        <span className="grid size-8 shrink-0 place-items-center rounded-full" style={{ background: `${goldSoft}22` }}>
          <Smile className="size-4" style={{ color: goldSoft }} />
        </span>
        <div>
          <p className="text-[13px] font-semibold" style={{ fontFamily: body, color: "#ffffff" }}>
            92% happy
          </p>
          <p className="text-[10.5px]" style={{ fontFamily: body, color: "rgba(255,255,255,0.55)" }}>
            Team sentiment
          </p>
        </div>
      </motion.div>

      {/* mobile fallback — the proof shouldn't vanish, just simplify */}
      <div className="mt-4 flex items-center justify-center gap-4 sm:hidden" aria-hidden="true">
        {[
          { icon: Award, label: "New recognition" },
          { icon: Smile, label: "92% happy" }
        ].map(({ icon: Icon, label }) => (
          <span
            key={label}
            className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-medium"
            style={{ borderColor: `${gold}30`, background: "rgba(255,255,255,0.04)", fontFamily: body, color: "rgba(255,255,255,0.75)" }}
          >
            <Icon className="size-3" style={{ color: goldSoft }} /> {label}
          </span>
        ))}
      </div>
    </motion.div>
  );
}

function Hero() {
  const prefersReducedMotion = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);

  // Mouse-tracked parallax for the dashboard preview. Springs smooth the
  // motion so it reads as weight, not jitter; disabled entirely under
  // prefers-reduced-motion.
  const rawTiltX = useMotionValue(0);
  const rawTiltY = useMotionValue(0);
  const tiltX = useSpring(rawTiltX, { stiffness: 120, damping: 16 });
  const tiltY = useSpring(rawTiltY, { stiffness: 120, damping: 16 });

  const handleMouseMove = (event: React.MouseEvent<HTMLDivElement>) => {
    if (prefersReducedMotion || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width - 0.5;
    const py = (event.clientY - rect.top) / rect.height - 0.5;
    rawTiltY.set(px * 6);
    rawTiltX.set(py * -6);
  };

  const handleMouseLeave = () => {
    rawTiltX.set(0);
    rawTiltY.set(0);
  };

  return (
    <section className="relative overflow-hidden pb-28 pt-40 sm:pt-48" style={{ background: ink }}>
      {/* fine grain — keeps the flat gradients from reading as synthetic */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.05] mix-blend-overlay"
        style={{ backgroundImage: `url("${noiseUrl}")` }}
      />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.4]"
        style={{
          backgroundImage: "radial-gradient(rgba(255,255,255,.09) 1px, transparent 1px)",
          backgroundSize: "26px 26px",
          maskImage: "radial-gradient(ellipse 65% 50% at 50% 15%, black 35%, transparent 85%)",
          WebkitMaskImage: "radial-gradient(ellipse 65% 50% at 50% 15%, black 35%, transparent 85%)"
        }}
      />
      <div
        className="pointer-events-none absolute -top-32 left-1/2 h-[520px] w-[880px] -translate-x-1/2 rounded-full blur-3xl"
        style={{ background: `radial-gradient(closest-side, ${gold}22, transparent)` }}
      />

      <div className="relative mx-auto max-w-4xl px-5 text-center sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.7 }}
        >
          <div className="mx-auto mb-8 flex items-center justify-center gap-3 text-[10.5px] font-semibold uppercase tracking-[0.28em]" style={{ color: goldSoft, fontFamily: body }}>
            <GoldRule width={28} />
            For the world's finest hotels
            <span className="block h-px w-7 scale-x-[-1]" style={{ background: `linear-gradient(90deg, ${gold}, transparent)` }} />
          </div>

          <h1
            className="mx-auto max-w-3xl text-[2.6rem] leading-[1.12] sm:text-[3.6rem] lg:text-[4.4rem]"
            style={{ fontFamily: display, color: "#ffffff" }}
          >
            Where every detail
            <br />
            <span style={{ fontStyle: "italic", color: goldSoft }}>is remembered.</span>
          </h1>

          <p className="mx-auto mt-8 max-w-md text-[15px] leading-7" style={{ fontFamily: body, color: "rgba(255,255,255,0.6)" }}>
            Story Connect unites your hotel's people — communication, recognition, training, and insight — inside one considered platform.
          </p>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <motion.div whileHover={prefersReducedMotion ? undefined : { y: -2 }} whileTap={{ scale: 0.98 }}>
              <Link
                to="/login"
                className="group inline-flex items-center gap-2.5 rounded-full px-7 py-3.5 text-[13px] font-semibold transition-shadow"
                style={{
                  fontFamily: body,
                  background: gold,
                  color: ink,
                  boxShadow: "0 0 0 0 rgba(212,175,55,0)"
                }}
                onMouseEnter={(event) => {
                  (event.currentTarget as HTMLAnchorElement).style.boxShadow = `0 12px 32px -6px ${gold}66`;
                }}
                onMouseLeave={(event) => {
                  (event.currentTarget as HTMLAnchorElement).style.boxShadow = "0 0 0 0 rgba(212,175,55,0)";
                }}
              >
                Request Access
                <ArrowRight className="size-3.5 transition-transform duration-300 group-hover:translate-x-1" />
              </Link>
            </motion.div>
            <motion.a
              whileHover={prefersReducedMotion ? undefined : { y: -2 }}
              whileTap={{ scale: 0.98 }}
              href="#platform"
              className="group inline-flex items-center gap-2 rounded-full border px-6 py-3.5 text-[13px] font-semibold transition"
              style={{ fontFamily: body, borderColor: "rgba(255,255,255,0.16)", color: "#ffffff" }}
              onMouseEnter={(event) => { (event.currentTarget as HTMLAnchorElement).style.background = "rgba(255,255,255,0.05)"; }}
              onMouseLeave={(event) => { (event.currentTarget as HTMLAnchorElement).style.background = "transparent"; }}
            >
              <Play className="size-3.5 transition-transform duration-300 group-hover:scale-110" style={{ fill: goldSoft, color: goldSoft }} />
              View the Platform
            </motion.a>
          </div>
        </motion.div>
      </div>

      <div className="relative mx-auto mt-10 max-w-2xl px-5 text-center sm:px-6">
        <p className="text-[10px] font-semibold uppercase tracking-[0.24em]" style={{ fontFamily: body, color: "rgba(255,255,255,0.35)" }}>
          Trusted by legendary properties
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-x-8 gap-y-3">
          {hotelNames.map((name, index) => (
            <span key={name} className="flex items-center gap-8">
              <span
                className="text-[13px] italic transition"
                style={{ fontFamily: display, color: "rgba(255,255,255,0.45)" }}
                onMouseEnter={(event) => { (event.currentTarget as HTMLSpanElement).style.color = "rgba(255,255,255,0.8)"; }}
                onMouseLeave={(event) => { (event.currentTarget as HTMLSpanElement).style.color = "rgba(255,255,255,0.45)"; }}
              >
                {name}
              </span>
              {index < hotelNames.length - 1 && <span className="h-3 w-px bg-white/10" />}
            </span>
          ))}
        </div>
      </div>

      {/* compact stat strip — credibility before the product preview */}
      <div className="relative mx-auto mt-14 grid max-w-lg grid-cols-4 gap-x-2 gap-y-4 px-5 sm:px-6">
        {heroStats.map((stat, index) => (
          <div key={stat.label} className={`text-center ${index !== 0 ? "border-l" : ""}`} style={{ borderColor: "rgba(255,255,255,0.1)" }}>
            <p className="text-[1.15rem] sm:text-[1.4rem]" style={{ fontFamily: display, color: "#ffffff" }}>
              {stat.value}
            </p>
            <p className="mt-0.5 text-[9.5px] font-medium uppercase tracking-[0.08em]" style={{ fontFamily: body, color: "rgba(255,255,255,0.4)" }}>
              {stat.label}
            </p>
          </div>
        ))}
      </div>

      <motion.div
        ref={containerRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.2 }}
        className="relative mx-auto mt-14 max-w-3xl px-5 sm:px-6"
      >
        <HeroPreview tiltX={tiltX} tiltY={tiltY} />
      </motion.div>
    </section>
  );
}

/* ---------------------------------------------------------------------- */
/* The Employee Journey — five alternating editorial rows, roman numerals  */
/* ---------------------------------------------------------------------- */

function JourneyStepRow({ step, index }: { step: (typeof journeySteps)[number]; index: number }) {
  const Icon = step.icon;
  const reversed = index % 2 === 1;

  return (
    <div className="grid items-center gap-10 py-20 lg:grid-cols-2 lg:gap-20">
      <div className={reversed ? "lg:order-2" : "lg:order-1"}>
        <div className="flex items-center gap-4">
          <span className="text-[15px]" style={{ fontFamily: display, fontStyle: "italic", color: gold }}>
            {step.numeral}
          </span>
          <GoldRule width={28} />
          <span className="text-[10.5px] font-semibold uppercase tracking-[0.2em]" style={{ color: muted, fontFamily: body }}>
            Step
          </span>
        </div>
        <h3 className="mt-5 text-[2rem] leading-tight sm:text-[2.4rem]" style={{ fontFamily: display, color: ink }}>
          {step.title}
          <br />
          <span style={{ fontStyle: "italic", color: "#9B7C1F" }}>{step.tagline}</span>
        </h3>
        <p className="mt-6 max-w-md text-[14.5px] leading-7" style={{ color: muted, fontFamily: body }}>
          {step.copy}
        </p>
        <a href="#platform" className="mt-7 inline-flex items-center gap-2 text-[12.5px] font-semibold" style={{ color: ink, fontFamily: body }}>
          Explore {step.title.toLowerCase()} <ArrowUpRight className="size-3.5" />
        </a>
      </div>

      <div className={`relative ${reversed ? "lg:order-1" : "lg:order-2"}`}>
        <div
          className="flex aspect-[4/3] items-center justify-center rounded-[20px] border"
          style={{ background: ink, borderColor: line }}
        >
          <Icon className="size-14" style={{ color: goldSoft }} strokeWidth={1.25} />
        </div>
      </div>
    </div>
  );
}

function Journey() {
  return (
    <section id="platform" className="px-5 py-24 sm:px-6 lg:px-8" style={{ background: paper }}>
      <div className="mx-auto max-w-5xl">
        <div className="max-w-xl">
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.22em]" style={{ color: "#9B7C1F", fontFamily: body }}>
            The employee journey
          </p>
          <h2 className="mt-4 text-[2.2rem] leading-tight sm:text-[2.7rem]" style={{ fontFamily: display, color: ink }}>
            Five moments. <span style={{ fontStyle: "italic" }}>One workspace.</span>
          </h2>
          <p className="mt-4 text-[14.5px] leading-7" style={{ color: muted, fontFamily: body }}>
            Not a feature list — the path every employee actually walks, from their first shift notification to the insight that shapes their next role.
          </p>
        </div>
        <div className="mt-4 divide-y" style={{ borderColor: line }}>
          {journeySteps.map((step, index) => (
            <div key={step.title} style={{ borderColor: line }} className="border-t first:border-t-0">
              <JourneyStepRow step={step} index={index} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------------- */
/* Ledger — signature stat strip                                           */
/* ---------------------------------------------------------------------- */

function Ledger() {
  return (
    <section className="px-5 py-20 sm:px-6 lg:px-8" style={{ background: ink }}>
      <div className="mx-auto max-w-5xl">
        <div className="flex items-center gap-4">
          <span className="text-[13px] italic" style={{ fontFamily: display, color: "rgba(255,255,255,0.5)" }}>
            The Ledger
          </span>
          <span className="h-px flex-1" style={{ background: "rgba(255,255,255,0.12)" }} />
        </div>
        <div className="mt-8 grid gap-y-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-x-0">
          {ledger.map((item, index) => (
            <div
              key={item.label}
              className={`px-0 lg:px-8 ${index !== 0 ? "lg:border-l" : ""}`}
              style={{ borderColor: "rgba(255,255,255,0.1)" }}
            >
              <p className="text-[2.4rem]" style={{ fontFamily: display, color: "#ffffff" }}>
                {item.value}
              </p>
              <p className="mt-1 text-[13px] font-semibold" style={{ fontFamily: body, color: "rgba(255,255,255,0.85)" }}>
                {item.label}
              </p>
              <p className="mt-0.5 text-[11.5px]" style={{ fontFamily: body, color: "rgba(255,255,255,0.45)" }}>
                {item.sub}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------------- */
/* Testimonials — quiet editorial spotlight                                */
/* ---------------------------------------------------------------------- */

function Testimonials() {
  const [active, setActive] = useState(0);
  const current = testimonials[active] ?? testimonials[0]!;

  return (
    <section className="px-5 py-24 sm:px-6 lg:px-8" style={{ background: paper }}>
      <div className="mx-auto max-w-3xl text-center">
        <Quote className="mx-auto size-6" style={{ color: gold }} />
        <AnimatePresence mode="wait">
          <motion.p
            key={active}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.35 }}
            className="mt-6 text-[1.5rem] leading-snug sm:text-[1.8rem]"
            style={{ fontFamily: display, fontStyle: "italic", color: ink }}
          >
            "{current.quote}"
          </motion.p>
        </AnimatePresence>
        <div className="mt-8">
          <p className="text-[13.5px] font-semibold" style={{ color: ink, fontFamily: body }}>
            {current.name}
          </p>
          <p className="text-[12px]" style={{ color: muted, fontFamily: body }}>
            {current.role}
          </p>
        </div>
        <div className="mt-8 flex justify-center gap-2">
          {testimonials.map((item, index) => (
            <button
              key={item.name}
              onClick={() => setActive(index)}
              aria-label={`Show testimonial from ${item.name}`}
              className="h-1.5 rounded-full transition-all"
              style={{ width: index === active ? 24 : 6, background: index === active ? gold : line }}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------------- */
/* CTA band                                                                 */
/* ---------------------------------------------------------------------- */

function CTABand() {
  return (
    <section className="px-5 py-20 sm:px-6 lg:px-8" style={{ background: paper }}>
      <div
        className="relative mx-auto max-w-5xl overflow-hidden rounded-[28px] px-8 py-16 text-center sm:px-14"
        style={{ background: ink }}
      >
        <div
          className="pointer-events-none absolute inset-0"
          style={{ background: `radial-gradient(circle at 20% 20%, ${gold}20, transparent 60%)` }}
        />
        <div className="relative">
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.24em]" style={{ color: goldSoft, fontFamily: body }}>
            Private demonstration
          </p>
          <h2 className="mx-auto mt-5 max-w-lg text-[2rem] leading-tight sm:text-[2.6rem]" style={{ fontFamily: display, color: "#ffffff" }}>
            Begin the <span style={{ fontStyle: "italic", color: goldSoft }}>conversation.</span>
          </h2>
          <p className="mx-auto mt-5 max-w-sm text-[14px] leading-6" style={{ fontFamily: body, color: "rgba(255,255,255,0.6)" }}>
            A member of our team will walk you through Story Connect for your properties.
          </p>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
            <Link
              to="/login"
              className="inline-flex items-center gap-2.5 rounded-full px-7 py-3.5 text-[13px] font-semibold transition hover:brightness-110"
              style={{ fontFamily: body, background: gold, color: ink }}
            >
              Request Access <ArrowRight className="size-3.5" />
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center rounded-full border px-7 py-3.5 text-[13px] font-semibold transition"
              style={{ fontFamily: body, borderColor: "rgba(255,255,255,0.18)", color: "#ffffff" }}
              onMouseEnter={(event) => { (event.currentTarget as HTMLAnchorElement).style.background = "rgba(255,255,255,0.05)"; }}
              onMouseLeave={(event) => { (event.currentTarget as HTMLAnchorElement).style.background = "transparent"; }}
            >
              Speak with Our Team
            </Link>
          </div>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-6 text-[11.5px]" style={{ fontFamily: body, color: "rgba(255,255,255,0.45)" }}>
            {["Secure & compliant", "Deployed in weeks", "Dedicated success partner"].map((item) => (
              <span key={item} className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="size-3.5" style={{ color: goldSoft }} />
                {item}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------------- */
/* Footer                                                                    */
/* ---------------------------------------------------------------------- */

function Footer() {
  const columns = [
    { heading: "Platform", items: ["Communicate", "Recognize", "Develop", "Understand"] },
    { heading: "Company", items: ["Philosophy", "Case Studies", "Careers", "Contact"] },
    { heading: "Legal", items: ["Privacy Policy", "Terms of Service", "Security"] }
  ];

  return (
    <footer className="px-5 py-16 sm:px-6 lg:px-8" style={{ background: ink }}>
      <div className="mx-auto max-w-5xl">
        <div className="grid gap-12 lg:grid-cols-[1.2fr_2fr]">
          <div>
            <div className="flex items-center gap-2.5">
              <Mark />
              <span className="text-[15px]" style={{ fontFamily: display, fontStyle: "italic", color: "#ffffff" }}>
                Story Connect
              </span>
            </div>
            <p className="mt-6 max-w-xs text-[13.5px] leading-6" style={{ fontFamily: body, color: "rgba(255,255,255,0.5)" }}>
              An employee experience platform built exclusively for luxury hospitality.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
            {columns.map((col) => (
              <div key={col.heading}>
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ fontFamily: body, color: "rgba(255,255,255,0.7)" }}>
                  {col.heading}
                </h3>
                <div className="mt-4 space-y-3">
                  {col.items.map((item) => (
                    <a
                      key={item}
                      href="#"
                      className="block text-[13.5px] transition"
                      style={{ fontFamily: body, color: "rgba(255,255,255,0.45)" }}
                      onMouseEnter={(event) => { (event.currentTarget as HTMLAnchorElement).style.color = "rgba(255,255,255,0.8)"; }}
                      onMouseLeave={(event) => { (event.currentTarget as HTMLAnchorElement).style.color = "rgba(255,255,255,0.45)"; }}
                    >
                      {item}
                    </a>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
        <div
          className="mt-14 flex flex-col gap-3 border-t pt-6 text-[11.5px] sm:flex-row sm:items-center sm:justify-between"
          style={{ borderColor: "rgba(255,255,255,0.08)", fontFamily: body, color: "rgba(255,255,255,0.35)" }}
        >
          <p>© 2026 Story Connect. All rights reserved.</p>
          <div className="flex items-center gap-2">
            <Bell className="size-3" /> Made for hospitality, by design.
          </div>
        </div>
      </div>
    </footer>
  );
}

/* ---------------------------------------------------------------------- */
/* Page                                                                      */
/* ---------------------------------------------------------------------- */

export default function LandingPage() {
  return (
    <main className="text-[#081120]" style={{ fontFamily: body }}>
      <Header />
      <Hero />
      <Journey />
      <Ledger />
      <Testimonials />
      <CTABand />
      <Footer />
    </main>
  );
}