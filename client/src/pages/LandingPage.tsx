import { createContext, useContext, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Award,
  BarChart3,
  Bell,
  Bot,
  Briefcase,
  Check,
  ClipboardList,
  Compass,
  Database,
  EyeOff,
  Globe,
  GraduationCap,
  Home,
  Key,
  KeyRound,
  Lock,
  Mail,
  MessageSquare,
  Newspaper,
  Play,
  Quote,
  ScrollText,
  Search,
  Server,
  Settings,
  Share2,
  Shield,
  ShieldCheck,
  Sparkles,
  User,
  Users,
  UtensilsCrossed,
  Wrench,
} from "lucide-react";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger, SplitText);

/* ─────────────────────────────────────────────────────────────────
   FOUNDATION — visual identity unchanged
───────────────────────────────────────────────────────────────── */

/** Placeholder photography reused from the original build. Swap for
 *  real property photography before launch. */
const IMG_CONCIERGE =
  "https://lh3.googleusercontent.com/aida-public/AB6AXuBALg24P_r0WQe35s4PqjdIl6Rfk7lSSbRd9oTTUUiqmiollh49P9OHi9tYGM6Xmkb3jbqJ6XwaDORhSBfhjk4ktlIRWuwWjPjGHlba8NJniBJXhi_3VBFYtivv1o67Q5s4n8aDtgJqsxhH4qOMTL2ndTpp-y70QUo8Vbus0XZ406UTmW8nRRuIzvrONq0AbBmscYfRtJUFoy2XQ_oT2PAiDADSJ5SEtj-_-QYDQhBMG1PC_3AWSlPlxmPADcGIUfRCTdwd1sTNOAbA";

const GLOBAL_STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,300;0,9..144,350;0,9..144,450;1,9..144,400&family=Inter:wght@400;500;600;700&display=swap');

  :root{
    --ivory:#FBF9F4;
    --ink:#191C1D;
    --charcoal:#14171A;
    --gold:#C9A227;
    --gold-deep:#755B00;
    --hairline:#E4E1D8;
    --stone:#5D5F5F;
    --white:#FFFFFF;

    --font-display: 'Fraunces', Georgia, serif;
    --font-body: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
  }

  .sc-root{ background:var(--ivory); color:var(--ink); font-family:var(--font-body); }
  .sc-display{ font-family:var(--font-display); font-weight:400; letter-spacing:-0.01em; }
  .sc-eyebrow{ font-family:var(--font-body); font-weight:600; letter-spacing:0.16em; text-transform:uppercase; font-size:12px; }

  .sc-word{ display:inline-block; will-change:transform,opacity; }

  .sc-hero-video{ animation: sc-kenburns 22s ease-in-out infinite alternate; }
  @media (prefers-reduced-motion: reduce){ .sc-hero-video{ animation:none; } }
  @keyframes sc-kenburns{ 0%{ transform:scale(1.0); } 100%{ transform:scale(1.045); } }

  .sc-navbar{
    transition: background-color .5s ease, backdrop-filter .5s ease, border-color .5s ease, padding .4s ease;
  }

  .sc-scrollx{ scrollbar-width:none; -ms-overflow-style:none; }
  .sc-scrollx::-webkit-scrollbar{ display:none; }

  .sc-bento-cell{ transition: transform .4s ease, box-shadow .4s ease, border-color .4s ease; }
  .sc-bento-cell:hover{ transform: translateY(-4px); box-shadow: 0 20px 40px rgba(20,23,26,0.08); }

  /* Consistent tactile transitions on every interactive element */
  .sc-root a,
  .sc-root button{
    transition: background-color .35s ease, color .35s ease, border-color .35s ease,
                transform .25s ease, box-shadow .35s ease, opacity .35s ease;
  }
  .sc-root button:active{ transform: scale(0.97); }

  /* Visible keyboard focus everywhere, always */
  .sc-root a:focus-visible,
  .sc-root button:focus-visible,
  .sc-root input:focus-visible{
    outline: 2px solid var(--gold);
    outline-offset: 3px;
    border-radius: 2px;
  }
`;

function useLenis() {
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    const lenis = new Lenis({
      duration: 1.15,
      easing: (t: number) => 1 - Math.pow(1 - t, 3),
      smoothWheel: true,
    });

    lenis.on("scroll", ScrollTrigger.update);
    const raf = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(raf);
      lenis.destroy();
    };
  }, []);
}

/** Shared scroll-reveal used by every section below Hero. */
function useReveal(
  ref: React.RefObject<HTMLElement | null>,
  selector: string,
  opts: { stagger?: number; start?: string } = {}
) {
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const targets = gsap.utils.toArray<HTMLElement>(selector, root);
    if (!targets.length) return;

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          targets,
          { opacity: 0, y: 22 },
          {
            opacity: 1,
            y: 0,
            duration: 0.8,
            stagger: opts.stagger ?? 0.1,
            ease: "power2.out",
            scrollTrigger: { trigger: root, start: opts.start ?? "top 78%" },
          }
        );
      });
      mm.add("(prefers-reduced-motion: reduce)", () => {
        gsap.set(targets, { opacity: 1, y: 0 });
      });
    }, ref);

    return () => ctx.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref, selector, opts.stagger, opts.start]);
}

/** Shared page-transition: every CTA that leaves this page routes
 *  through here instead of calling navigate() directly, so leaving
 *  the site feels like a deliberate reveal, not an abrupt jump. One
 *  overlay, one Provider, so multiple buttons across different
 *  sections share the same transition instead of each mounting its
 *  own. */
const TransitionContext = createContext<(path: string) => void>(() => {});
function useGoTo() {
  return useContext(TransitionContext);
}

function TransitionProvider({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();
  const overlayRef = useRef<HTMLDivElement>(null);
  const inFlight = useRef(false);

  const goTo = (path: string) => {
    if (inFlight.current) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const el = overlayRef.current;
    if (reduced || !el) {
      navigate(path);
      return;
    }
    inFlight.current = true;
    gsap.set(el, { display: "flex" });
    gsap.fromTo(
      el,
      { clipPath: "inset(100% 0% 0% 0%)" },
      {
        clipPath: "inset(0% 0% 0% 0%)",
        duration: 0.55,
        ease: "power3.inOut",
        onComplete: () => navigate(path),
      }
    );
  };

  return (
    <TransitionContext.Provider value={goTo}>
      {children}
      <div
        ref={overlayRef}
        aria-hidden="true"
        className="fixed inset-0 z-[100] items-center justify-center pointer-events-none"
        style={{ backgroundColor: "var(--charcoal)", clipPath: "inset(100% 0% 0% 0%)", display: "none" }}
      >
        <span className="sc-display text-xl" style={{ color: "var(--gold)" }}>Story Connect</span>
      </div>
    </TransitionContext.Provider>
  );
}

function Navbar() {
  const goTo = useGoTo();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 72);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const links = [
    { label: "Platform", href: "#capabilities" },
    { label: "AI", href: "#ai" },
    { label: "Analytics", href: "#analytics" },
    { label: "Security", href: "#security" },
  ];

  return (
    <nav
      className="sc-navbar fixed top-0 left-0 right-0 z-50 flex justify-between items-center px-5 md:px-10 h-16"
      style={{
        backgroundColor: scrolled ? "rgba(251,249,244,0.75)" : "transparent",
        backdropFilter: scrolled ? "blur(20px)" : "none",
        WebkitBackdropFilter: scrolled ? "blur(20px)" : "none",
        borderBottom: scrolled ? "1px solid var(--hairline)" : "1px solid transparent",
      }}
    >
      <Link to="/" className="sc-display text-xl tracking-tight" style={{ color: scrolled ? "var(--gold-deep)" : "#FBF9F4" }}>
        Story Connect
      </Link>

      <div className="hidden md:flex items-center gap-10 text-sm font-medium">
        {links.map(({ label, href }) => (
          <a key={label} href={href} className="transition-colors" style={{ color: scrolled ? "var(--stone)" : "rgba(255,255,255,0.82)" }}>
            {label}
          </a>
        ))}
      </div>

      <div className="flex items-center gap-4">
        <button
          className="hidden sm:block text-sm font-medium transition-colors"
          style={{ color: scrolled ? "var(--stone)" : "rgba(255,255,255,0.82)" }}
          onClick={() => goTo("/login")}
        >
          Log In
        </button>
        <button
          onClick={() => goTo("/login")}
          className="px-6 py-2.5 rounded-full text-sm font-semibold transition-all hover:brightness-110"
          style={{ backgroundColor: "var(--gold)", color: "var(--gold-deep)" }}
        >
          Request a Demo
        </button>
      </div>
    </nav>
  );
}

/* ─────────────────────────────────────────────────────────────────
   1. HERO
───────────────────────────────────────────────────────────────── */
function Hero() {
  const goTo = useGoTo();
  const sectionRef = useRef<HTMLElement>(null);
  const videoWrapRef = useRef<HTMLDivElement>(null);
  const headlineRef = useRef<HTMLHeadingElement>(null);
  const subRef = useRef<HTMLDivElement>(null);
  const dashboardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const tl = gsap.timeline({ defaults: { ease: "power2.out" } });

        tl.fromTo(videoWrapRef.current, { opacity: 0, scale: 1.05 }, { opacity: 1, scale: 1, duration: 1.6 });

        if (headlineRef.current) {
          const split = new SplitText(headlineRef.current, { type: "words" });
          tl.fromTo(
            split.words,
            { y: 24, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.9, stagger: 0.045, ease: "power3.out" },
            0.5
          );
        }

        tl.fromTo(subRef.current, { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8 }, 1.05);

        gsap.set(dashboardRef.current, { opacity: 0, rotate: -8, scale: 0.94, y: 24 });
        let played = false;
        ScrollTrigger.create({
          trigger: sectionRef.current,
          start: "top top",
          end: "bottom top",
          onUpdate: (self) => {
            if (!played && self.progress > 0.55) {
              played = true;
              gsap.to(dashboardRef.current, { opacity: 1, rotate: -4, scale: 1, y: 0, duration: 1.2, ease: "power2.out" });
            }
          },
        });
      });

      mm.add("(prefers-reduced-motion: reduce)", () => {
        gsap.set([videoWrapRef.current, headlineRef.current, subRef.current, dashboardRef.current], { opacity: 1 });
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section ref={sectionRef} className="relative min-h-screen flex items-end overflow-hidden">
      <div ref={videoWrapRef} className="absolute inset-0 z-0">
        <video className="sc-hero-video w-full h-full object-cover" autoPlay muted loop playsInline poster="/images/hero-poster.jpg" aria-hidden="true">
          <source src="/videos/hero-lobby.mp4" type="video/mp4" />
        </video>
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(to bottom, rgba(20,23,26,0.32) 0%, rgba(20,23,26,0.02) 32%, rgba(20,23,26,0.05) 60%, rgba(20,23,26,0.55) 100%)",
          }}
        />
      </div>

      <div className="container mx-auto px-5 md:px-10 relative z-10 pb-20 md:pb-28 pt-40">
        <div className="max-w-2xl flex flex-col items-start gap-7">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border" style={{ borderColor: "rgba(255,255,255,0.3)", backgroundColor: "rgba(255,255,255,0.08)" }}>
            <Sparkles className="w-3.5 h-3.5" style={{ color: "var(--gold)" }} />
            <span className="sc-eyebrow" style={{ color: "#F3EFE4" }}>
              AI Employee Experience Platform for Luxury Hospitality
            </span>
          </div>

          <h1 ref={headlineRef} className="sc-display text-[34px] md:text-[54px] lg:text-[60px] leading-[1.12]" style={{ color: "#FFFFFF" }}>
            Every exceptional guest experience begins behind the scenes.
          </h1>

          <div ref={subRef} className="flex flex-col items-start gap-8 w-full">
            <p className="text-lg leading-relaxed max-w-md" style={{ color: "rgba(255,255,255,0.82)" }}>
              Story Connect connects every employee — from the General Manager to the front desk —
              in one intelligent workplace for communication, training, recognition, and AI.
            </p>

            <div className="flex flex-wrap items-center gap-8">
              <button
                onClick={() => goTo("/login")}
                className="flex items-center gap-2 px-8 py-4 rounded-full text-sm font-semibold shadow-lg transition-all hover:brightness-110 group"
                style={{ backgroundColor: "var(--gold)", color: "var(--gold-deep)" }}
              >
                Request a Demo
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </button>
              <a href="#capabilities" className="flex items-center gap-2 text-sm font-semibold transition-colors" style={{ color: "#F3EFE4" }}>
                <Play className="w-4 h-4" />
                <span className="border-b border-transparent hover:border-current transition-colors">Watch Platform Tour</span>
              </a>
            </div>
          </div>
        </div>
      </div>

      <div
        ref={dashboardRef}
        className="hidden lg:block absolute z-10 right-10 xl:right-20 bottom-16 w-[360px] rounded-2xl p-5"
        style={{
          background: "rgba(255,255,255,0.82)",
          backdropFilter: "blur(24px)",
          WebkitBackdropFilter: "blur(24px)",
          border: "1px solid rgba(255,255,255,0.4)",
          boxShadow: "0 24px 60px rgba(20,23,26,0.28)",
        }}
      >
        <div className="flex items-center justify-between mb-4">
          <span className="sc-eyebrow" style={{ color: "var(--gold-deep)" }}>Employee Experience</span>
          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: "#4C9A6A" }} aria-hidden="true" />
        </div>
        <div className="flex items-end gap-1.5 h-20 mb-4">
          {[38, 62, 48, 82, 58, 71, 90].map((h, i) => (
            <div key={i} className="flex-1 rounded-t-sm" style={{ height: `${h}%`, backgroundColor: `rgba(117,91,0,${0.25 + i * 0.09})` }} />
          ))}
        </div>
        <div className="flex items-center justify-between text-xs" style={{ color: "var(--stone)" }}>
          <span>Engagement today</span>
          <span className="font-semibold" style={{ color: "var(--ink)" }}>94%</span>
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────────────
   2. THE PROBLEM
───────────────────────────────────────────────────────────────── */
function Problem() {
  const ref = useRef<HTMLElement>(null);
  useReveal(ref, ".reveal");

  const points = [
    "Communication stays siloed inside individual departments.",
    "HR operations still run on paper and spreadsheets.",
    "Training standards vary from property to property.",
    "Turnover rises when new hires feel disconnected.",
    "Recognition happens rarely, if it happens at all.",
    "Leadership has no real-time visibility into operations.",
  ];

  return (
    <section ref={ref} id="problem" className="py-28 md:py-32" style={{ backgroundColor: "var(--white)" }}>
      <div className="container mx-auto px-5 md:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-14 items-center">
          <div className="lg:col-span-5 relative overflow-hidden reveal" style={{ aspectRatio: "4 / 5" }}>
            <img src={IMG_CONCIERGE} alt="Hotel staff coordinating in a lobby" loading="lazy" decoding="async" className="w-full h-full object-cover" />
          </div>

          <div className="lg:col-span-7">
            <span className="reveal sc-eyebrow" style={{ color: "var(--gold-deep)" }}>The Problem</span>
            <h2 className="reveal sc-display text-[30px] md:text-[42px] mt-4 mb-10 leading-[1.15] max-w-lg" style={{ color: "var(--ink)" }}>
              Exceptional service is hard to scale.
            </h2>

            <ul className="flex flex-col">
              {points.map((p, i) => (
                <li
                  key={p}
                  className="reveal flex items-start gap-5 py-5"
                  style={{ borderTop: i === 0 ? "1px solid var(--hairline)" : undefined, borderBottom: "1px solid var(--hairline)" }}
                >
                  <span className="sc-display text-sm mt-1" style={{ color: "var(--gold-deep)" }}>
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <p className="text-base leading-relaxed" style={{ color: "var(--stone)" }}>{p}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────────────
   3. THE SOLUTION
   Short and text-led — deliberately the opposite composition of the
   bento grid that follows it.
───────────────────────────────────────────────────────────────── */
function Solution() {
  const ref = useRef<HTMLElement>(null);
  useReveal(ref, ".reveal", { stagger: 0.08 });

  const pillars = [
    "Internal Communication", "Training", "Recognition", "AI Assistant",
    "Career Development", "Employee Experience", "Analytics", "Department Collaboration",
  ];

  return (
    <section ref={ref} id="solution" className="py-28 md:py-32" style={{ backgroundColor: "var(--ivory)" }}>
      <div className="container mx-auto px-5 md:px-10 text-center">
        <span className="reveal sc-eyebrow" style={{ color: "var(--gold-deep)" }}>The Solution</span>
        <h2 className="reveal sc-display text-[30px] md:text-[44px] mt-4 mb-8 leading-[1.2] max-w-2xl mx-auto" style={{ color: "var(--ink)" }}>
          One intelligent platform for the entire hotel.
        </h2>
        <p className="reveal text-lg leading-relaxed max-w-xl mx-auto mb-12" style={{ color: "var(--stone)" }}>
          Story Connect brings communication, training, recognition, career development, and AI
          assistance into a single workspace — connecting the General Manager's office to the
          front desk, housekeeping, and every department in between.
        </p>
        <div className="reveal flex flex-wrap justify-center gap-3 max-w-2xl mx-auto">
          {pillars.map((p) => (
            <span key={p} className="px-4 py-2 rounded-full text-xs" style={{ border: "1px solid var(--hairline)", color: "var(--stone)" }}>
              {p}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────────────
   4. PLATFORM CAPABILITIES — the one deliberate bento grid
───────────────────────────────────────────────────────────────── */
function Capabilities() {
  const ref = useRef<HTMLElement>(null);
  useReveal(ref, ".reveal-cell", { stagger: 0.06 });

  const cells = [
    { Icon: Bot, name: "AI Assistant", desc: "A personal concierge for every employee, available around the clock.", span: "lg:col-span-6", dark: true },
    { Icon: Users, name: "Employee Directory", desc: "Every team member, every property, searchable in seconds.", span: "lg:col-span-3" },
    { Icon: Award, name: "Recognition", desc: "Make excellence visible across the organization.", span: "lg:col-span-3" },
    { Icon: GraduationCap, name: "Training Platform", desc: "Consistent standards, delivered the same way, every time.", span: "lg:col-span-4" },
    { Icon: Briefcase, name: "Career Development", desc: "Clear paths for growth, tracked and supported.", span: "lg:col-span-4" },
    { Icon: Newspaper, name: "Internal News", desc: "Announcements that actually reach the floor.", span: "lg:col-span-4" },
    { Icon: ClipboardList, name: "Surveys", desc: "Know how your team feels, in real time.", span: "lg:col-span-3" },
    { Icon: BarChart3, name: "Analytics", desc: "Engagement and performance, at a glance, across every department.", span: "lg:col-span-6" },
    { Icon: Bell, name: "Notifications", desc: "The right update, to the right person, at the right time.", span: "lg:col-span-3" },
    { Icon: Settings, name: "Admin Dashboard", desc: "Full platform control — users, permissions, and system health — in one place.", span: "lg:col-span-12", wide: true },
  ];

  return (
    <section ref={ref} id="capabilities" className="py-28 md:py-32" style={{ backgroundColor: "var(--white)" }}>
      <div className="container mx-auto px-5 md:px-10">
        <div className="max-w-xl mb-16">
          <span className="reveal-cell sc-eyebrow" style={{ color: "var(--gold-deep)" }}>Platform Capabilities</span>
          <h2 className="reveal-cell sc-display text-[30px] md:text-[42px] mt-4 leading-[1.15]" style={{ color: "var(--ink)" }}>
            Every module, one intelligent workspace.
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {cells.map(({ Icon, name, desc, span, dark, wide }) => (
            <div
              key={name}
              className={`reveal-cell sc-bento-cell col-span-1 rounded-2xl p-8 ${span} ${wide ? "flex items-center justify-between gap-8 flex-wrap" : "flex flex-col"}`}
              style={{
                backgroundColor: dark ? "var(--charcoal)" : "var(--ivory)",
                border: dark ? "1px solid rgba(201,162,39,0.25)" : "1px solid var(--hairline)",
              }}
            >
              <div className={wide ? "flex items-center gap-5" : ""}>
                <Icon className={`w-6 h-6 ${wide ? "" : "mb-6"}`} style={{ color: dark ? "var(--gold)" : "var(--gold-deep)" }} />
                {wide && (
                  <h4 className="text-lg font-semibold" style={{ color: "var(--ink)" }}>{name}</h4>
                )}
              </div>
              {!wide && (
                <h4 className="text-lg font-semibold mb-2" style={{ color: dark ? "#F3EFE4" : "var(--ink)" }}>{name}</h4>
              )}
              <p
                className={`text-sm leading-relaxed ${wide ? "flex-1 min-w-[200px]" : ""}`}
                style={{ color: dark ? "rgba(243,239,228,0.7)" : "var(--stone)" }}
              >
                {desc}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────────────
   5. AI SECTION
───────────────────────────────────────────────────────────────── */
function AISection() {
  const ref = useRef<HTMLElement>(null);
  useReveal(ref, ".reveal", { stagger: 0.06 });

  const steps = [
    { Icon: MessageSquare, label: "Employee asks a question" },
    { Icon: Search, label: "Intent detection" },
    { Icon: Bot, label: "AI agent" },
    { Icon: Database, label: "Knowledge base" },
    { Icon: Sparkles, label: "Mistral AI" },
    { Icon: Check, label: "Personalized answer" },
  ];

  const useCases = [
    "Hotel Policies", "HR Policies", "Training Recommendations", "Career Advisor",
    "Recognition Generator", "Survey Analytics", "Internal Announcements",
  ];

  const architecture = ["RAG", "Multi-Agent AI", "Mistral", "Local AI", "Privacy First"];

  return (
    <section ref={ref} id="ai" className="py-32 md:py-40" style={{ backgroundColor: "var(--charcoal)" }}>
      <div className="container mx-auto px-5 md:px-10">
        <div className="max-w-xl mb-20">
          <span className="reveal sc-eyebrow" style={{ color: "var(--gold)" }}>Enterprise AI</span>
          <h2 className="reveal sc-display text-[30px] md:text-[42px] mt-4 leading-[1.15]" style={{ color: "#F3EFE4" }}>
            Artificial intelligence, built for hospitality.
          </h2>
        </div>

        <div className="sc-scrollx flex items-center gap-0 mb-16 overflow-x-auto pb-2">
          {steps.map(({ Icon, label }, i) => (
            <div key={label} className="flex items-center shrink-0">
              <div className="reveal flex flex-col items-center text-center w-[140px]">
                <div className="w-12 h-12 rounded-full flex items-center justify-center mb-3" style={{ border: "1px solid rgba(201,162,39,0.4)" }}>
                  <Icon className="w-5 h-5" style={{ color: "var(--gold)" }} />
                </div>
                <p className="text-xs leading-snug" style={{ color: "rgba(243,239,228,0.8)" }}>{label}</p>
              </div>
              {i < steps.length - 1 && <div className="w-8 h-px shrink-0" style={{ backgroundColor: "rgba(201,162,39,0.3)" }} />}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-10 max-w-4xl">
          <div className="reveal">
            <p className="sc-eyebrow mb-4" style={{ color: "rgba(243,239,228,0.5)" }}>Every day, for every role</p>
            <div className="flex flex-wrap gap-3">
              {useCases.map((u) => (
                <span key={u} className="px-4 py-2 rounded-full text-xs" style={{ border: "1px solid rgba(243,239,228,0.2)", color: "rgba(243,239,228,0.75)" }}>
                  {u}
                </span>
              ))}
            </div>
          </div>

          <div className="reveal">
            <p className="sc-eyebrow mb-4" style={{ color: "rgba(243,239,228,0.5)" }}>A private, hospitality-grade architecture</p>
            <div className="flex flex-wrap gap-3">
              {architecture.map((a) => (
                <span key={a} className="px-4 py-2 rounded-full text-xs font-medium" style={{ border: "1px solid rgba(201,162,39,0.4)", color: "var(--gold)" }}>
                  {a}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────────────
   6. DEPARTMENT COLLABORATION
───────────────────────────────────────────────────────────────── */
function DepartmentCollaboration() {
  const ref = useRef<HTMLElement>(null);
  useReveal(ref, ".reveal", { stagger: 0.07 });

  const chain = [
    { Icon: Shield, label: "General Manager" },
    { Icon: Users, label: "HR" },
    { Icon: Home, label: "Housekeeping" },
    { Icon: UtensilsCrossed, label: "Restaurant" },
    { Icon: Key, label: "Front Desk" },
    { Icon: Wrench, label: "Maintenance" },
    { Icon: Compass, label: "Concierge" },
    { Icon: User, label: "Employees" },
  ];

  return (
    <section ref={ref} id="departments" className="py-28 md:py-32" style={{ backgroundColor: "var(--ivory)" }}>
      <div className="container mx-auto px-5 md:px-10">
        <div className="max-w-xl mb-16 mx-auto text-center">
          <span className="reveal sc-eyebrow" style={{ color: "var(--gold-deep)" }}>Department Collaboration</span>
          <h2 className="reveal sc-display text-[30px] md:text-[42px] mt-4 leading-[1.15]" style={{ color: "var(--ink)" }}>
            Every department, one connected hotel.
          </h2>
        </div>

        <div className="relative max-w-md mx-auto">
          <div className="absolute left-[21px] top-2 bottom-2 w-px" style={{ backgroundColor: "var(--hairline)" }} aria-hidden="true" />
          <div className="flex flex-col gap-2">
            {chain.map(({ Icon, label }) => (
              <div key={label} className="reveal flex items-center gap-5 py-3 relative z-10">
                <div
                  className="w-11 h-11 rounded-full flex items-center justify-center shrink-0"
                  style={{ backgroundColor: "var(--white)", border: "1px solid var(--hairline)" }}
                >
                  <Icon className="w-4.5 h-4.5" style={{ color: "var(--gold-deep)" }} />
                </div>
                <span className="text-sm font-medium" style={{ color: "var(--ink)" }}>{label}</span>
              </div>
            ))}
          </div>

          <div className="reveal flex items-center gap-5 py-3 mt-4 relative z-10">
            <div className="w-11 h-11 rounded-full flex items-center justify-center shrink-0" style={{ backgroundColor: "var(--gold-deep)" }}>
              <Sparkles className="w-4.5 h-4.5" style={{ color: "#FFFFFF" }} />
            </div>
            <span className="sc-display text-lg" style={{ color: "var(--gold-deep)" }}>
              Everything connected through Story Connect.
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────────────
   7. ROLE-BASED EXPERIENCE — four comparison cards
───────────────────────────────────────────────────────────────── */
function RoleBased() {
  const ref = useRef<HTMLElement>(null);
  useReveal(ref, ".reveal", { stagger: 0.08 });

  const roles = [
    { Icon: Shield, role: "Administrator", tools: ["Platform administration", "Security", "Analytics", "System health"] },
    { Icon: Settings, role: "HR Manager", tools: ["Employee management", "Training", "Surveys", "Recognition"] },
    { Icon: Briefcase, role: "Department Manager", tools: ["Team performance", "Approvals", "Coaching", "Team training"] },
    { Icon: User, role: "Employee", tools: ["Personal dashboard", "Courses", "Career", "Recognition", "AI Assistant"] },
  ];

  return (
    <section ref={ref} id="roles" className="py-28 md:py-32" style={{ backgroundColor: "var(--white)" }}>
      <div className="container mx-auto px-5 md:px-10">
        <div className="max-w-xl mb-16">
          <span className="reveal sc-eyebrow" style={{ color: "var(--gold-deep)" }}>Role-Based Experience</span>
          <h2 className="reveal sc-display text-[30px] md:text-[42px] mt-4 leading-[1.15]" style={{ color: "var(--ink)" }}>
            A different platform for every role.
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {roles.map(({ Icon, role, tools }) => (
            <div
              key={role}
              className="reveal rounded-2xl p-7 flex flex-col gap-6"
              style={{ background: "var(--ivory)", border: "1px solid var(--hairline)", boxShadow: "0 16px 40px rgba(20,23,26,0.05)" }}
            >
              <div className="w-11 h-11 rounded-full flex items-center justify-center" style={{ backgroundColor: "rgba(117,91,0,0.1)" }}>
                <Icon className="w-5 h-5" style={{ color: "var(--gold-deep)" }} />
              </div>
              <h4 className="text-base font-semibold" style={{ color: "var(--ink)" }}>{role}</h4>
              <div className="flex flex-col gap-3">
                {tools.map((t) => (
                  <div key={t} className="flex items-center gap-2 text-sm" style={{ color: "var(--stone)" }}>
                    <Check className="w-3.5 h-3.5 shrink-0" style={{ color: "var(--gold-deep)" }} />
                    {t}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────────────
   8. ANALYTICS — real mini-charts, not just numbers
───────────────────────────────────────────────────────────────── */
function MiniRing({ value }: { value: number }) {
  return (
    <div className="relative w-16 h-16 rounded-full" style={{ background: `conic-gradient(var(--gold) ${value * 3.6}deg, rgba(255,255,255,0.12) 0deg)` }}>
      <div className="absolute inset-[5px] rounded-full flex items-center justify-center" style={{ backgroundColor: "var(--ink)" }}>
        <span className="text-xs font-semibold" style={{ color: "#FFFFFF" }}>{value}%</span>
      </div>
    </div>
  );
}

function MiniBars({ values }: { values: number[] }) {
  return (
    <div className="flex items-end gap-1 h-16 w-16">
      {values.map((v, i) => (
        <div key={i} className="flex-1 rounded-t-sm" style={{ height: `${v}%`, backgroundColor: `rgba(201,162,39,${0.35 + i * 0.13})` }} />
      ))}
    </div>
  );
}

function Analytics() {
  const sectionRef = useRef<HTMLElement>(null);
  const bgRef = useRef<HTMLDivElement>(null);
  useReveal(sectionRef, ".reveal", { stagger: 0.08 });

  useEffect(() => {
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.to(bgRef.current, { yPercent: -10, ease: "none", scrollTrigger: { trigger: sectionRef.current, start: "top bottom", end: "bottom top", scrub: 0.6 } });
      });
    }, sectionRef);
    return () => ctx.revert();
  }, []);

  const metrics: { title: string; type: "ring" | "bars"; value?: number; values?: number[] }[] = [
    { title: "Employee Satisfaction", type: "ring", value: 92 },
    { title: "Training Progress", type: "bars", values: [55, 70, 82, 90, 96] },
    { title: "Department Performance", type: "bars", values: [68, 84, 60, 92, 77] },
    { title: "Recognition Activity", type: "bars", values: [40, 62, 55, 80, 95] },
    { title: "Employee Growth", type: "ring", value: 76 },
    { title: "AI Usage", type: "ring", value: 83 },
  ];

  return (
    <section ref={sectionRef} id="analytics" className="relative py-32 md:py-40 overflow-hidden" style={{ backgroundColor: "var(--ink)" }}>
      <div ref={bgRef} className="absolute inset-0" style={{ opacity: 0.3 }}>
        <img src="/images/analytics-bg.jpg" alt="" aria-hidden="true" loading="lazy" className="w-full h-full object-cover" style={{ filter: "blur(2px) saturate(0.85)" }} />
      </div>
      <div className="absolute inset-0" style={{ background: "linear-gradient(to bottom, rgba(20,23,26,0.8), rgba(20,23,26,0.94))" }} />

      <div className="container mx-auto px-5 md:px-10 relative z-10">
        <div className="reveal max-w-xl mb-16">
          <span className="sc-eyebrow" style={{ color: "var(--gold)" }}>Analytics</span>
          <h2 className="sc-display text-[30px] md:text-[42px] mt-4 leading-[1.15]" style={{ color: "#F3EFE4" }}>
            Turn engagement into a business metric.
          </h2>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-5 max-w-3xl">
          {metrics.map((m) => (
            <div
              key={m.title}
              className="reveal p-6 rounded-2xl flex flex-col items-center text-center gap-4"
              style={{ border: "1px solid rgba(255,255,255,0.12)" }}
            >
              <span className="text-xs leading-snug" style={{ color: "rgba(243,239,228,0.75)" }}>{m.title}</span>
              {m.type === "ring" ? <MiniRing value={m.value ?? 0} /> : <MiniBars values={m.values ?? []} />}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────────────
   9. TESTIMONIALS
───────────────────────────────────────────────────────────────── */
function InitialsAvatar({ name }: { name: string }) {
  const initials = name.split(" ").map((n) => n[0]).slice(0, 2).join("");
  return (
    <div className="w-11 h-11 rounded-full flex items-center justify-center shrink-0" style={{ backgroundColor: "var(--charcoal)" }} aria-hidden="true">
      <span className="sc-display text-sm" style={{ color: "var(--gold)" }}>{initials}</span>
    </div>
  );
}

function Testimonials() {
  const ref = useRef<HTMLElement>(null);
  useReveal(ref, ".reveal", { stagger: 0.1 });

  const quotes = [
    {
      name: "Isabelle Moreau",
      role: "General Manager, Aurelio Bay Resort",
      quote: "Our team finally has one place to find answers, get recognized, and grow. Onboarding time dropped by half in the first quarter.",
    },
    {
      name: "Marcus Webb",
      role: "HR Director, Kingsley Hotel Group",
      quote: "We went from chasing training completion in spreadsheets to seeing it live, by property, by department.",
    },
    {
      name: "Priya Nair",
      role: "Operations Director, Solene Collection",
      quote: "The AI assistant handles the questions that used to interrupt every shift lead's day. Our floor managers get their time back.",
    },
    {
      name: "Daniel Farrow",
      role: "Training Manager, Aurelio Bay Resort",
      quote: "Consistency was always our hardest problem across properties. Now every new hire gets the exact same standard, every time.",
    },
  ];

  return (
    <section ref={ref} id="testimonials" className="py-28 md:py-32" style={{ backgroundColor: "var(--ivory)" }}>
      <div className="container mx-auto px-5 md:px-10">
        <div className="max-w-xl mb-16">
          <span className="reveal sc-eyebrow" style={{ color: "var(--gold-deep)" }}>What Leaders Say</span>
          <h2 className="reveal sc-display text-[30px] md:text-[42px] mt-4 leading-[1.15]" style={{ color: "var(--ink)" }}>
            Trusted by hospitality leadership.
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {quotes.map((t) => (
            <div key={t.name} className="reveal flex flex-col gap-5 pt-8" style={{ borderTop: "1px solid var(--hairline)" }}>
              <Quote className="w-6 h-6" style={{ color: "var(--gold)" }} aria-hidden="true" />
              <p className="text-sm leading-relaxed" style={{ color: "var(--ink)" }}>&ldquo;{t.quote}&rdquo;</p>
              <div className="flex items-center gap-3 mt-auto">
                <InitialsAvatar name={t.name} />
                <div>
                  <div className="text-sm font-semibold" style={{ color: "var(--ink)" }}>{t.name}</div>
                  <div className="text-xs" style={{ color: "var(--stone)" }}>{t.role}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────────────
   10. SECURITY
───────────────────────────────────────────────────────────────── */
function Security() {
  const ref = useRef<HTMLElement>(null);
  useReveal(ref, ".reveal", { stagger: 0.06 });

  const items = [
    { Icon: Shield, label: "Role-Based Access Control" },
    { Icon: EyeOff, label: "Private AI" },
    { Icon: Lock, label: "Encrypted Data" },
    { Icon: ScrollText, label: "Audit Logs" },
    { Icon: KeyRound, label: "Secure Authentication" },
    { Icon: Server, label: "Local AI Deployment" },
    { Icon: ShieldCheck, label: "Hotel Data Privacy" },
  ];

  return (
    <section ref={ref} id="security" className="py-28 md:py-32" style={{ backgroundColor: "var(--white)" }}>
      <div className="container mx-auto px-5 md:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-14">
          <div className="lg:col-span-4">
            <span className="reveal sc-eyebrow" style={{ color: "var(--gold-deep)" }}>Security &amp; Privacy</span>
            <h2 className="reveal sc-display text-[30px] md:text-[38px] mt-4 leading-[1.2]" style={{ color: "var(--ink)" }}>
              Enterprise-grade, hospitality-ready.
            </h2>
          </div>

          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-x-10">
            {items.map(({ Icon, label }) => (
              <div key={label} className="reveal flex items-center gap-4 py-4" style={{ borderBottom: "1px solid var(--hairline)" }}>
                <Icon className="w-5 h-5 shrink-0" style={{ color: "var(--gold-deep)" }} />
                <span className="text-sm font-medium" style={{ color: "var(--ink)" }}>{label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────────────
   11. REQUEST DEMO
───────────────────────────────────────────────────────────────── */
function RequestDemo() {
  const goTo = useGoTo();
  const ref = useRef<HTMLElement>(null);
  useReveal(ref, ".reveal", { stagger: 0.1 });

  return (
    <section ref={ref} className="relative py-40 md:py-52 overflow-hidden">
      <img src="/images/cta-lobby.jpg" alt="" aria-hidden="true" loading="lazy" className="absolute inset-0 w-full h-full object-cover" />
      <div className="absolute inset-0" style={{ background: "linear-gradient(to bottom, rgba(20,23,26,0.6), rgba(20,23,26,0.82))" }} />
      <div className="container mx-auto px-5 md:px-10 relative z-10 text-center">
        <h2 className="reveal sc-display text-[32px] md:text-[50px] mb-6 leading-[1.15] max-w-2xl mx-auto" style={{ color: "#FFFFFF" }}>
          Elevate Your Employee Experience.
        </h2>
        <p className="reveal text-base max-w-md mx-auto mb-10" style={{ color: "rgba(255,255,255,0.8)" }}>
          See how Story Connect brings your entire hotel together — request a personalized demo.
        </p>
        <button
          onClick={() => goTo("/login")}
          className="reveal px-10 py-5 rounded-full font-semibold text-base transition-all hover:brightness-110 shadow-2xl"
          style={{ backgroundColor: "var(--gold)", color: "var(--gold-deep)" }}
        >
          Request a Demo
        </button>
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────────── */
export default function LandingPage() {
  useLenis();
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (email.trim()) {
      setSubscribed(true);
      setEmail("");
    }
  };

  return (
    <TransitionProvider>
    <div className="sc-root min-h-screen selection:bg-yellow-100">
      <style dangerouslySetInnerHTML={{ __html: GLOBAL_STYLES }} />

      <Navbar />
      <Hero />
      <Problem />
      <Solution />
      <Capabilities />
      <AISection />
      <DepartmentCollaboration />
      <RoleBased />
      <Analytics />
      <Testimonials />
      <Security />
      <RequestDemo />

      {/* 12. FOOTER */}
      <footer className="pt-20 pb-10" style={{ backgroundColor: "var(--white)", borderTop: "1px solid var(--hairline)" }}>
        <div className="container mx-auto px-5 md:px-10">
          <div className="grid grid-cols-1 md:grid-cols-4 lg:grid-cols-12 gap-12 mb-16">
            <div className="lg:col-span-4">
              <div className="sc-display text-2xl mb-6" style={{ color: "var(--gold-deep)" }}>Story Connect</div>
              <p className="max-w-sm mb-8 text-sm leading-relaxed" style={{ color: "var(--stone)" }}>
                The AI Employee Experience Platform for luxury hospitality — communication,
                training, recognition, and AI, in one intelligent workspace.
              </p>
              <div className="flex gap-4">
                {[
                  { Icon: Globe, label: "Story Connect website" },
                  { Icon: Mail, label: "Email Story Connect" },
                  { Icon: Share2, label: "Story Connect on social" },
                ].map(({ Icon, label }, i) => (
                  <a
                    key={i}
                    href="#"
                    aria-label={label}
                    className="w-10 h-10 rounded-full flex items-center justify-center transition-colors"
                    style={{ border: "1px solid var(--hairline)", color: "var(--stone)" }}
                  >
                    <Icon className="w-4 h-4" aria-hidden="true" />
                  </a>
                ))}
              </div>
            </div>

            <div className="lg:col-span-2">
              <h5 className="sc-eyebrow mb-6" style={{ color: "var(--ink)" }}>Platform</h5>
              <ul className="space-y-4 text-sm" style={{ color: "var(--stone)" }}>
                {["Capabilities", "Enterprise AI", "Analytics", "Security"].map((item) => (
                  <li key={item}><a href="#" className="transition-colors hover:opacity-70">{item}</a></li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-2">
              <h5 className="sc-eyebrow mb-6" style={{ color: "var(--ink)" }}>Company</h5>
              <ul className="space-y-4 text-sm" style={{ color: "var(--stone)" }}>
                {["About Us", "Our Vision", "Careers", "Press"].map((item) => (
                  <li key={item}><a href="#" className="transition-colors hover:opacity-70">{item}</a></li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-4">
              <h5 className="sc-eyebrow mb-6" style={{ color: "var(--ink)" }}>Stay Connected</h5>
              <p className="text-sm mb-6" style={{ color: "var(--stone)" }}>Insights into the future of five-star service.</p>
              <form onSubmit={handleSubscribe} className="flex">
                <label htmlFor="footer-email" className="sr-only">Email address</label>
                <input
                  id="footer-email"
                  type="email"
                  required
                  placeholder="Email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="flex-1 px-6 py-3 rounded-l-full border-0 outline-none text-sm"
                  style={{ backgroundColor: "rgba(228,225,216,0.4)" }}
                />
                <button
                  type="submit"
                  className="px-6 py-3 rounded-r-full text-sm font-semibold transition-all hover:brightness-110"
                  style={{ backgroundColor: "var(--gold-deep)", color: "#ffffff" }}
                >
                  {subscribed ? "Joined!" : "Join"}
                </button>
              </form>
            </div>
          </div>

          <div className="pt-10 flex flex-col md:flex-row justify-between items-center gap-6" style={{ borderTop: "1px solid var(--hairline)" }}>
            <div className="text-xs" style={{ color: "var(--stone)" }}>
              © 2024 Story Connect. All rights reserved. Part of the Luxury Enterprise Group.
            </div>
            <div className="flex gap-8 text-xs" style={{ color: "var(--stone)" }}>
              {["Privacy Policy", "Terms of Service", "Cookies"].map((item) => (
                <a key={item} href="#" className="transition-colors hover:opacity-70">{item}</a>
              ))}
            </div>
          </div>
        </div>
      </footer>
    </div>
    </TransitionProvider>
  );
}