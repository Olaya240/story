import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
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
  Star,
  User,
  Users,
  UtensilsCrossed,
  Wrench,
  X,
  Menu,
  ChevronRight,
  TrendingUp,
} from "lucide-react";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import Lenis from "lenis";
import { TransitionProvider, useGoTo } from "@/hooks/usePageTransition";

gsap.registerPlugin(ScrollTrigger, SplitText);

/* ─────────────────────────────────────────────────────────────────
   GLOBAL STYLES
───────────────────────────────────────────────────────────────── */
const GLOBAL_STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=DM+Sans:opsz,ital,wght@9..40,0,300;9..40,0,400;9..40,0,500;9..40,0,600;9..40,1,300;9..40,1,400;9..40,1,500&display=swap');

  :root {
    --ivory:      #FBF9F4;
    --parchment:  #F3EDE0;
    --ink:        #191C1D;
    --charcoal:   #14171A;
    --gold:       #C9A227;
    --gold-deep:  #755B00;
    --hairline:   #E4E1D8;
    --stone:      #7A7671;
    --white:      #FFFFFF;

    --font-display:   'DM Sans', -apple-system, BlinkMacSystemFont, sans-serif;
    --font-editorial: 'DM Sans', -apple-system, BlinkMacSystemFont, sans-serif;
    --font-body:      'DM Sans', -apple-system, BlinkMacSystemFont, sans-serif;
  }

  .sc-root {
    background: var(--ivory);
    color: var(--ink);
    font-family: var(--font-body);
  }

  /* Typography utilities */
  .sc-display    { font-family: var(--font-display); font-weight: 400; letter-spacing: -0.04em; }
  .sc-editorial  { font-family: var(--font-editorial); font-weight: 300; letter-spacing: -0.035em; }
  .sc-eyebrow    { font-family: var(--font-body); font-weight: 500; letter-spacing: 0.2em; text-transform: uppercase; font-size: 11px; }

  /* Word animation target */
  .sc-word { display: inline-block; will-change: transform, opacity; }

  /* Hero video */
  .sc-hero-video { animation: sc-kenburns 28s ease-in-out infinite alternate; }
  @media (prefers-reduced-motion: reduce) { .sc-hero-video { animation: none; } }
  @keyframes sc-kenburns { 0% { transform: scale(1.0); } 100% { transform: scale(1.04); } }

  /* Navbar transition */
  .sc-navbar {
    transition: background-color .6s ease, backdrop-filter .6s ease,
                border-color .6s ease, padding .5s ease;
  }

  /* Scrollable container */
  .sc-scrollx { scrollbar-width: none; -ms-overflow-style: none; }
  .sc-scrollx::-webkit-scrollbar { display: none; }

  /* Smooth interactions */
  .sc-root a, .sc-root button {
    transition: background-color .4s ease, color .4s ease, border-color .4s ease,
                transform .3s ease, box-shadow .4s ease, opacity .4s ease;
  }
  .sc-root button:active { transform: scale(0.975); }

  /* Focus states */
  .sc-root a:focus-visible,
  .sc-root button:focus-visible,
  .sc-root input:focus-visible {
    outline: 2px solid var(--gold);
    outline-offset: 3px;
    border-radius: 2px;
  }

  /* Image clip-path mask reveals */
  .sc-mask { overflow: hidden; }
  .sc-mask img { will-change: transform; }

  /* Noise texture overlay */
  .sc-noise::after {
    content: '';
    position: absolute;
    inset: 0;
    background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)' opacity='0.03'/%3E%3C/svg%3E");
    pointer-events: none;
    z-index: 0;
  }

  /* Chat bubble pulse */
  @keyframes sc-blink { 0%,100%{opacity:1} 50%{opacity:0} }

  /* Feature strip hover */
  .sc-feat-item { transition: border-color .3s ease, transform .35s ease; }
  .sc-feat-item:hover { transform: translateY(-2px); }

  /* Mobile menu open/close */
  .sc-mobile-menu { transition: opacity .4s ease, transform .4s ease; }

  /* Sparkline animation */
  @keyframes sc-sparkline-draw {
    from { stroke-dashoffset: 200; }
    to   { stroke-dashoffset: 0; }
  }
  .sc-sparkline { stroke-dasharray: 200; animation: sc-sparkline-draw 1.6s ease forwards; animation-play-state: paused; }
  .sc-sparkline.playing { animation-play-state: running; }

  /* Progress ring */
  @keyframes sc-ring-fill {
    from { stroke-dashoffset: 113; }
    to   { stroke-dashoffset: 28; }
  }
  .sc-ring-fill { stroke-dasharray: 113; animation: sc-ring-fill 1.4s ease forwards; animation-play-state: paused; }
  .sc-ring-fill.playing { animation-play-state: running; }

  /* Typewriter cursor */
  .sc-cursor { display: inline-block; width: 2px; height: 1em; background: var(--gold); margin-left: 2px; animation: sc-blink 0.8s step-end infinite; vertical-align: middle; }

  /* Cinematic first frame: one quiet brand gesture, then the hero takes over. */
  .sc-loader {
    position: fixed;
    inset: 0;
    z-index: 200;
    display: grid;
    place-items: center;
    overflow: hidden;
    background: var(--charcoal);
    animation: sc-loader-out .72s cubic-bezier(.76,0,.24,1) forwards;
    animation-delay: .72s;
  }
  .sc-loader-mark {
    color: var(--ivory);
    font-family: var(--font-display);
    font-size: clamp(24px, 3vw, 42px);
    font-weight: 400;
    letter-spacing: -0.05em;
    animation: sc-loader-mark 1s cubic-bezier(.16,1,.3,1) both;
  }
  .sc-loader-mark::after {
    content: '';
    display: block;
    width: 24px;
    height: 1px;
    margin: 18px auto 0;
    background: var(--gold);
    transform-origin: left;
    animation: sc-loader-line .72s .18s cubic-bezier(.16,1,.3,1) both;
  }
  @keyframes sc-loader-mark { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }
  @keyframes sc-loader-line { from { transform: scaleX(0); } to { transform: scaleX(1); } }
  @keyframes sc-loader-out { to { clip-path: inset(0 0 100% 0); visibility: hidden; } }
  @media (prefers-reduced-motion: reduce) { .sc-loader { display: none; } }
`;

/* ─────────────────────────────────────────────────────────────────
   HOOKS
───────────────────────────────────────────────────────────────── */
function useLenis() {
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;
    const lenis = new Lenis({ duration: 1.2, easing: (t: number) => 1 - Math.pow(1 - t, 3), smoothWheel: true });
    lenis.on("scroll", ScrollTrigger.update);
    const raf = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);
    return () => { gsap.ticker.remove(raf); lenis.destroy(); };
  }, []);
}

function useReveal(
  ref: React.RefObject<HTMLElement | null>,
  selector: string,
  opts: { stagger?: number; start?: string; y?: number } = {}
) {
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const targets = gsap.utils.toArray<HTMLElement>(selector, root);
    if (!targets.length) return;
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(targets,
          { opacity: 0, y: opts.y ?? 28 },
          {
            opacity: 1, y: 0, duration: 0.95,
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
  }, [ref, selector, opts.stagger, opts.start, opts.y]);
}

/* ─────────────────────────────────────────────────────────────────
   NAVBAR
───────────────────────────────────────────────────────────────── */
function Navbar() {
  const goTo = useGoTo();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 80);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Lock body scroll when mobile menu open
  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [menuOpen]);

  const links = [
    { label: "Platform", href: "#capabilities" },
    { label: "Recognition", href: "#recognition" },
    { label: "Analytics", href: "#analytics" },
    { label: "AI", href: "#ai" },
  ];

  return (
    <>
      <nav
        className="sc-navbar fixed top-0 left-0 right-0 z-50 flex justify-between items-center px-6 md:px-12 lg:px-20"
        style={{
          height: "80px",
          backgroundColor: scrolled ? "rgba(251,249,244,0.88)" : "transparent",
          backdropFilter: scrolled ? "blur(28px)" : "none",
          WebkitBackdropFilter: scrolled ? "blur(28px)" : "none",
          borderBottom: scrolled ? "1px solid var(--hairline)" : "1px solid transparent",
        }}
      >
        {/* Logo */}
        <Link
          to="/"
          className="sc-display text-[22px] tracking-tight"
          style={{ color: scrolled ? "var(--gold-deep)" : "#FBF9F4", letterSpacing: "-0.02em" }}
        >
          Story Connect
        </Link>

        {/* Desktop links */}
        <div className="hidden md:flex items-center gap-10">
          {links.map(({ label, href }) => (
            <a
              key={label}
              href={href}
              className="sc-eyebrow transition-colors"
              style={{ color: scrolled ? "var(--stone)" : "rgba(255,255,255,0.75)" }}
            >
              {label}
            </a>
          ))}
        </div>

        {/* Desktop CTA */}
        <div className="hidden md:flex items-center gap-6">
          <button
            className="sc-eyebrow transition-colors"
            style={{ color: scrolled ? "var(--stone)" : "rgba(255,255,255,0.75)" }}
            onClick={() => goTo("/login")}
          >
            Log In
          </button>
          <button
            onClick={() => goTo("/login")}
            className="px-7 py-3 text-[11px] font-medium tracking-widest uppercase transition-all"
            style={{
              border: scrolled ? "1px solid var(--gold-deep)" : "1px solid rgba(255,255,255,0.55)",
              color: scrolled ? "var(--gold-deep)" : "#FFFFFF",
              backgroundColor: "transparent",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = "var(--gold)";
              e.currentTarget.style.borderColor = "var(--gold)";
              e.currentTarget.style.color = "var(--gold-deep)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = "transparent";
              e.currentTarget.style.borderColor = scrolled ? "var(--gold-deep)" : "rgba(255,255,255,0.55)";
              e.currentTarget.style.color = scrolled ? "var(--gold-deep)" : "#FFFFFF";
            }}
          >
            Request Demo
          </button>
        </div>

        {/* Mobile hamburger */}
        <button
          className="md:hidden flex items-center justify-center w-10 h-10"
          style={{ color: scrolled ? "var(--ink)" : "#FFFFFF" }}
          onClick={() => setMenuOpen(true)}
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>
      </nav>

      {/* Mobile menu overlay */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-[100] flex flex-col"
          style={{ backgroundColor: "var(--charcoal)" }}
          onClick={() => setMenuOpen(false)}
        >
          <div className="flex justify-between items-center px-6 h-20">
            <span className="sc-display text-xl" style={{ color: "var(--ivory)" }}>Story Connect</span>
            <button onClick={() => setMenuOpen(false)} style={{ color: "var(--ivory)" }} aria-label="Close menu">
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="flex flex-col gap-1 px-6 pt-8">
            {links.map(({ label, href }) => (
              <a
                key={label}
                href={href}
                onClick={() => setMenuOpen(false)}
                className="sc-editorial text-4xl py-5"
                style={{ color: "var(--ivory)", borderBottom: "1px solid rgba(255,255,255,0.08)" }}
              >
                {label}
              </a>
            ))}
            <button
              onClick={() => { setMenuOpen(false); goTo("/login"); }}
              className="mt-10 py-4 sc-eyebrow text-center"
              style={{ backgroundColor: "var(--gold)", color: "var(--gold-deep)" }}
            >
              Request a Demo
            </button>
          </div>
        </div>
      )}
    </>
  );
}

function LandingLoader() {
  const [visible, setVisible] = useState(() => {
    if (typeof window === "undefined") return false;
    return !window.matchMedia("(prefers-reduced-motion: reduce)").matches && !new URLSearchParams(window.location.search).has("noloader");
  });

  useEffect(() => {
    if (!visible) return;

    let cancelled = false;
    const finish = () => {
      window.setTimeout(() => {
        if (!cancelled) setVisible(false);
      }, 1500);
    };

    // Let the real typeface arrive before the opening motion begins.
    void document.fonts.ready.then(finish).catch(finish);
    return () => { cancelled = true; };
  }, [visible]);

  return visible ? (
    <div className="sc-loader" aria-hidden="true">
      <span className="sc-loader-mark">Story Connect</span>
    </div>
  ) : null;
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
  const sparkRef = useRef<SVGPolylineElement>(null);
  const ringRef = useRef<SVGCircleElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const tl = gsap.timeline({ defaults: { ease: "power2.out" } });

        // 1. Video fade in
        tl.fromTo(videoWrapRef.current, { opacity: 0, scale: 1.04 }, { opacity: 1, scale: 1, duration: 1.8 });

        // 2. Headline split word reveal
        if (headlineRef.current) {
          const split = new SplitText(headlineRef.current, { type: "words" });
          tl.fromTo(
            split.words,
            { y: 32, opacity: 0 },
            { y: 0, opacity: 1, duration: 1.1, stagger: 0.055, ease: "power3.out" },
            0.55
          );
        }

        // 3. Sub content
        tl.fromTo(subRef.current, { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9 }, 1.15);

        // 4. Dashboard float in — always slightly rotated
        gsap.set(dashboardRef.current, { opacity: 0, y: 40, rotate: -2.5, scale: 0.96 });
        tl.to(dashboardRef.current, { opacity: 1, y: 0, scale: 1, duration: 1.3, ease: "power2.out" }, 1.4);

        // 5. Sparkline + ring animate after dashboard appears
        tl.add(() => {
          sparkRef.current?.classList.add("playing");
          ringRef.current?.classList.add("playing");
        }, 2.0);

        // Parallax on scroll
        gsap.to(videoWrapRef.current, {
          yPercent: 12,
          ease: "none",
          scrollTrigger: { trigger: sectionRef.current, start: "top top", end: "bottom top", scrub: 0.8 },
        });
      });

      mm.add("(prefers-reduced-motion: reduce)", () => {
        gsap.set([videoWrapRef.current, headlineRef.current, subRef.current, dashboardRef.current], { opacity: 1, y: 0, scale: 1 });
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section ref={sectionRef} className="relative min-h-screen flex items-end overflow-hidden">
      {/* Video */}
      <div ref={videoWrapRef} className="absolute inset-0 z-0">
        <video
          className="sc-hero-video w-full h-full object-cover"
          autoPlay muted loop playsInline
          poster="/images/hero-poster.jpg"
          aria-hidden="true"
        >
          <source src="/videos/hero-lobby.mp4" type="video/mp4" />
        </video>
        {/* Cinematic overlay — lighter in middle to let video breathe */}
        <div
          className="absolute inset-0"
          style={{
            background: "linear-gradient(135deg, rgba(20,23,26,0.62) 0%, rgba(20,23,26,0.15) 42%, rgba(20,23,26,0.08) 60%, rgba(20,23,26,0.58) 100%)",
          }}
        />
        {/* Bottom vignette for text legibility */}
        <div
          className="absolute bottom-0 left-0 right-0 h-2/3"
          style={{ background: "linear-gradient(to top, rgba(20,23,26,0.7) 0%, transparent 100%)" }}
        />
      </div>

      {/* Content */}
      <div className="container mx-auto px-6 md:px-12 lg:px-20 relative z-10 pb-24 md:pb-36 pt-40 w-full">
        <div className="max-w-[640px] flex flex-col items-start gap-8">
          {/* Headline — Cormorant Garamond Italic, editorial */}
          <h1
            ref={headlineRef}
            className="sc-display"
            style={{
              fontSize: "clamp(48px, 7vw, 88px)",
              lineHeight: 1.08,
              fontStyle: "italic",
              color: "#FFFFFF",
              fontWeight: 300,
              letterSpacing: "-0.025em",
              textShadow: "0 2px 32px rgba(0,0,0,0.25)",
            }}
          >
            Every exceptional guest experience begins here.
          </h1>

          <div ref={subRef} className="flex flex-col items-start gap-10 w-full">
            <p
              style={{
                fontFamily: "var(--font-body)",
                fontSize: "18px",
                lineHeight: 1.72,
                color: "rgba(255,255,255,0.82)",
                maxWidth: "420px",
                fontWeight: 300,
              }}
            >
              Story Connect unifies communication, training, recognition, and AI across every department — from the General Manager's office to the front desk.
            </p>

            <div className="flex flex-wrap items-center gap-6">
              <button
                onClick={() => goTo("/login")}
                className="flex items-center gap-3 px-8 py-4 group transition-all"
                style={{
                  backgroundColor: "var(--gold)",
                  color: "var(--gold-deep)",
                  fontFamily: "var(--font-body)",
                  fontSize: "13px",
                  fontWeight: 600,
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                }}
                onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = "#D4AA2C"; }}
                onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = "var(--gold)"; }}
              >
                Request a Demo
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </button>
              <a
                href="#capabilities"
                className="flex items-center gap-2.5 group"
                style={{
                  color: "rgba(255,255,255,0.88)",
                  fontFamily: "var(--font-body)",
                  fontSize: "13px",
                  letterSpacing: "0.06em",
                  textTransform: "uppercase",
                }}
              >
                <div
                  className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0"
                  style={{ border: "1px solid rgba(255,255,255,0.35)", backgroundColor: "rgba(255,255,255,0.08)" }}
                >
                  <Play className="w-3.5 h-3.5 ml-0.5" />
                </div>
                <span className="border-b border-transparent group-hover:border-white/50 transition-colors pb-0.5">
                  See the Platform
                </span>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Floating premium dashboard widget */}
      <div
        ref={dashboardRef}
        className="hidden lg:flex flex-col gap-4 absolute z-10 right-16 xl:right-24 bottom-20 w-[340px] p-6 rounded-none"
        style={{
          background: "rgba(255,255,255,0.9)",
          backdropFilter: "blur(40px)",
          WebkitBackdropFilter: "blur(40px)",
          border: "1px solid rgba(255,255,255,0.6)",
          boxShadow: "0 32px 80px rgba(0,0,0,0.38), 0 4px 16px rgba(0,0,0,0.12)",
          transform: "rotate(-2.5deg)",
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-1">
          <span className="sc-eyebrow" style={{ color: "var(--gold-deep)", fontSize: "10px" }}>
            Live · Employee Experience
          </span>
          <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: "#4C9A6A" }} />
        </div>

        {/* Card 1: Engagement */}
        <div className="flex items-center gap-4 py-3" style={{ borderTop: "1px solid var(--hairline)" }}>
          <div
            className="relative flex-shrink-0"
            style={{ width: 44, height: 44 }}
          >
            <svg width="44" height="44" viewBox="0 0 44 44" style={{ transform: "rotate(-90deg)" }}>
              <circle cx="22" cy="22" r="18" fill="none" stroke="var(--hairline)" strokeWidth="3.5" />
              <circle
                ref={ringRef}
                className="sc-ring-fill"
                cx="22" cy="22" r="18"
                fill="none"
                stroke="var(--gold)"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
            </svg>
            <span
              className="absolute inset-0 flex items-center justify-center"
              style={{ fontSize: "11px", fontWeight: 600, color: "var(--ink)", fontFamily: "var(--font-body)" }}
            >
              Live
            </span>
          </div>
          <div>
            <div style={{ fontSize: "13px", fontWeight: 500, color: "var(--ink)", fontFamily: "var(--font-body)", lineHeight: 1.3 }}>
              Team Engagement
            </div>
            <div style={{ fontSize: "11px", color: "var(--stone)", fontFamily: "var(--font-body)" }}>
              Connected signals
            </div>
          </div>
          <div className="ml-auto flex items-center gap-1" style={{ color: "#4C9A6A", fontSize: "11px", fontFamily: "var(--font-body)" }}>
            <TrendingUp className="w-3 h-3" />
            <span>↑</span>
          </div>
        </div>

        {/* Card 2: Recognition notification */}
        <div className="flex items-center gap-3 py-3" style={{ borderTop: "1px solid var(--hairline)" }}>
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0"
            style={{ backgroundColor: "rgba(201,162,39,0.12)" }}
          >
            <Star className="w-3.5 h-3.5" style={{ color: "var(--gold)" }} />
          </div>
          <div className="flex-1 min-w-0">
            <div style={{ fontSize: "12px", fontWeight: 500, color: "var(--ink)", fontFamily: "var(--font-body)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              Isabelle M. recognized
            </div>
            <div style={{ fontSize: "11px", color: "var(--stone)", fontFamily: "var(--font-body)" }}>
              Exceptional guest service · now
            </div>
          </div>
        </div>

        {/* Card 3: Training milestone with sparkline */}
        <div className="flex items-center gap-3 py-3" style={{ borderTop: "1px solid var(--hairline)" }}>
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0"
            style={{ backgroundColor: "rgba(76,154,106,0.1)" }}
          >
            <GraduationCap className="w-3.5 h-3.5" style={{ color: "#4C9A6A" }} />
          </div>
          <div className="flex-1 min-w-0">
            <div style={{ fontSize: "12px", fontWeight: 500, color: "var(--ink)", fontFamily: "var(--font-body)" }}>
              Learning pathway
            </div>
            <div className="flex items-center gap-1 mt-1">
              <svg width="60" height="18" viewBox="0 0 60 18">
                <polyline
                  ref={sparkRef}
                  className="sc-sparkline"
                  points="0,16 10,12 20,10 30,8 40,5 50,3 60,1"
                  fill="none"
                  stroke="var(--gold)"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span style={{ fontSize: "10px", color: "var(--stone)", fontFamily: "var(--font-body)" }}>In progress</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────────────
   2. HOSPITALITY TEAMS — product context, not a made-up logo wall
───────────────────────────────────────────────────────────────── */
function HospitalityTeams() {
  const ref = useRef<HTMLElement>(null);
  useReveal(ref, ".reveal", { stagger: 0.06 });
  const teams = ["Front Office", "Housekeeping", "Food & Beverage", "People & Culture", "Concierge", "Operations"];

  return (
    <section ref={ref} className="py-14 md:py-20" style={{ backgroundColor: "var(--white)", borderBottom: "1px solid var(--hairline)" }}>
      <div className="max-w-[1400px] mx-auto px-6 md:px-12 lg:px-20">
        <p className="reveal sc-eyebrow mb-7" style={{ color: "var(--stone)" }}>Designed around luxury hospitality teams</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-x-6 gap-y-5">
          {teams.map((team) => (
            <div key={team} className="reveal flex items-center gap-3" style={{ color: "var(--ink)" }}>
              <span className="h-px w-5" style={{ backgroundColor: "var(--gold)" }} />
              <span style={{ fontSize: "13px", fontWeight: 500, letterSpacing: "-0.01em" }}>{team}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────────────
   2. MANIFESTO (replaces "The Problem")
───────────────────────────────────────────────────────────────── */
function Manifesto() {
  const ref = useRef<HTMLElement>(null);
  const photoRef = useRef<HTMLDivElement>(null);
  useReveal(ref, ".reveal", { stagger: 0.1 });

  useEffect(() => {
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // Photo clip-path reveal
        if (photoRef.current) {
          gsap.fromTo(
            photoRef.current,
            { clipPath: "inset(0 100% 0 0)" },
            {
              clipPath: "inset(0 0% 0 0)",
              duration: 1.4,
              ease: "power3.inOut",
              scrollTrigger: { trigger: ref.current, start: "top 70%" },
            }
          );
        }
      });
    }, ref);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={ref} id="problem" className="relative overflow-hidden" style={{ backgroundColor: "var(--charcoal)" }}>
      <div className="grid grid-cols-1 lg:grid-cols-2 min-h-[70vh]">
        {/* Text side */}
        <div className="flex flex-col justify-center px-6 md:px-16 lg:px-20 py-28 md:py-36">
          <span className="reveal sc-eyebrow mb-8" style={{ color: "var(--gold)" }}>On Excellence</span>
          <blockquote
            className="reveal sc-editorial mb-10 leading-[1.18]"
            style={{
              fontSize: "clamp(32px, 4vw, 52px)",
              color: "#F3EDE0",
              fontStyle: "italic",
              fontWeight: 300,
            }}
          >
            "The finest guest experiences in the world are built by the most connected teams in the world."
          </blockquote>

          <div className="flex flex-col gap-0 mt-4">
            {[
              "Communication stays siloed between departments.",
              "Training standards vary from property to property.",
              "Recognition happens rarely — if it happens at all.",
              "New hires feel disconnected before their first shift ends.",
              "HR still runs on paper while the industry runs on precision.",
              "Leadership has no real-time view into what matters most.",
            ].map((p, i) => (
              <div
                key={i}
                className="reveal flex items-start gap-5 py-4"
                style={{ borderBottom: "1px solid rgba(255,255,255,0.07)" }}
              >
                <span
                  className="sc-display flex-shrink-0 mt-0.5"
                  style={{ fontSize: "13px", color: "rgba(201,162,39,0.6)", minWidth: "28px" }}
                >
                  {String(i + 1).padStart(2, "0")}
                </span>
                <p style={{ fontSize: "15px", lineHeight: 1.65, color: "rgba(243,237,224,0.65)", fontFamily: "var(--font-body)", fontWeight: 300 }}>
                  {p}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Photo side — clip-path reveal */}
        <div
          ref={photoRef}
          className="hidden lg:block relative"
          style={{ clipPath: "inset(0 100% 0 0)" }}
        >
          <img
            src="/images/concierge-lobby.jpg"
            alt="Hotel staff coordinating in a luxury lobby"
            className="w-full h-full object-cover"
            loading="lazy"
            decoding="async"
          />
          <div
            className="absolute inset-0"
            style={{ background: "linear-gradient(to right, rgba(20,23,26,0.5) 0%, transparent 40%)" }}
          />
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────────────
   3. PLATFORM FEATURES — Asymmetric editorial layout
───────────────────────────────────────────────────────────────── */

// Simulated AI chat UI card
function AIConversationPreview() {
  const messages = [
    { from: "employee", name: "Sofia · Housekeeping", text: "What's our policy on late check-outs today?" },
    { from: "ai", text: "Late check-outs are available until 4:00 PM on request, subject to availability. VIP guests on the Gold List have automatic 2:00 PM protection. Would you like me to check Room 412's status?" },
    { from: "employee", name: "Sofia · Housekeeping", text: "Yes please" },
  ];

  return (
    <div
      className="w-full rounded-none p-6 flex flex-col gap-4"
      style={{
        backgroundColor: "var(--charcoal)",
        border: "1px solid rgba(255,255,255,0.08)",
        boxShadow: "0 24px 60px rgba(0,0,0,0.3)",
      }}
    >
      {/* Header */}
      <div className="flex items-center gap-3 pb-4" style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
        <div className="w-7 h-7 rounded-full flex items-center justify-center" style={{ backgroundColor: "rgba(201,162,39,0.15)", border: "1px solid rgba(201,162,39,0.3)" }}>
          <Sparkles className="w-3.5 h-3.5" style={{ color: "var(--gold)" }} />
        </div>
        <span style={{ fontSize: "12px", fontFamily: "var(--font-body)", fontWeight: 500, color: "rgba(243,237,224,0.9)" }}>Story AI Assistant</span>
        <span className="ml-auto sc-eyebrow" style={{ color: "#4C9A6A", fontSize: "9px" }}>● Online</span>
      </div>
      {/* Messages */}
      {messages.map((m, i) => (
        <div key={i} className={`flex ${m.from === "employee" ? "justify-end" : "justify-start"}`}>
          <div
            className="max-w-[85%] px-4 py-3"
            style={{
              backgroundColor: m.from === "employee" ? "rgba(201,162,39,0.12)" : "rgba(255,255,255,0.05)",
              border: `1px solid ${m.from === "employee" ? "rgba(201,162,39,0.2)" : "rgba(255,255,255,0.06)"}`,
            }}
          >
            {m.name && (
              <div style={{ fontSize: "10px", color: "var(--gold)", fontFamily: "var(--font-body)", letterSpacing: "0.05em", marginBottom: "4px" }}>
                {m.name}
              </div>
            )}
            <p style={{ fontSize: "13px", lineHeight: 1.6, color: m.from === "employee" ? "rgba(243,237,224,0.9)" : "rgba(243,237,224,0.75)", fontFamily: "var(--font-body)" }}>
              {m.text}
            </p>
          </div>
        </div>
      ))}
      {/* Typing indicator */}
      <div className="flex justify-start">
        <div className="px-4 py-3" style={{ backgroundColor: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.06)" }}>
          <div className="flex gap-1 items-center" style={{ height: "16px" }}>
            {[0, 1, 2].map(i => (
              <div
                key={i}
                className="w-1.5 h-1.5 rounded-full"
                style={{
                  backgroundColor: "var(--gold)",
                  opacity: 0.6,
                  animation: `sc-blink 1.2s step-end ${i * 0.3}s infinite`,
                }}
              />
            ))}
          </div>
        </div>
      </div>
      {/* Tech tags */}
      <div className="flex flex-wrap gap-2 pt-2" style={{ borderTop: "1px solid rgba(255,255,255,0.06)" }}>
        {["RAG", "Multi-Agent", "Private AI", "Mistral"].map(tag => (
          <span key={tag} style={{ fontSize: "10px", fontFamily: "var(--font-body)", color: "rgba(201,162,39,0.7)", border: "1px solid rgba(201,162,39,0.2)", padding: "3px 10px", letterSpacing: "0.06em" }}>
            {tag}
          </span>
        ))}
      </div>
    </div>
  );
}

// Mini analytics card preview
function AnalyticsPreview() {
  const bars = [42, 65, 58, 80, 72, 91, 88];
  return (
    <div
      className="w-full p-6 flex flex-col gap-5"
      style={{
        backgroundColor: "var(--white)",
        border: "1px solid var(--hairline)",
        boxShadow: "0 20px 50px rgba(0,0,0,0.06)",
      }}
    >
      <div className="flex items-center justify-between">
        <span className="sc-eyebrow" style={{ color: "var(--gold-deep)" }}>Engagement Trend</span>
        <span style={{ fontSize: "22px", fontFamily: "var(--font-body)", fontWeight: 600, color: "var(--ink)" }}>↑ 94%</span>
      </div>
      <div className="flex items-end gap-2 h-20">
        {bars.map((h, i) => (
          <div
            key={i}
            className="flex-1"
            style={{
              height: `${h}%`,
              backgroundColor: i === 6 ? "var(--gold)" : `rgba(201,162,39,${0.15 + i * 0.08})`,
              transition: "height 0.3s ease",
            }}
          />
        ))}
      </div>
      <div className="grid grid-cols-3 gap-4">
        {[["Training", "87%"], ["Recognition", "234"], ["Turnover", "–18%"]].map(([k, v]) => (
          <div key={k}>
            <div style={{ fontSize: "18px", fontWeight: 600, color: "var(--ink)", fontFamily: "var(--font-body)", lineHeight: 1.1 }}>{v}</div>
            <div style={{ fontSize: "11px", color: "var(--stone)", fontFamily: "var(--font-body)", marginTop: "2px" }}>{k}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Capabilities() {
  const ref = useRef<HTMLElement>(null);
  useReveal(ref, ".reveal", { stagger: 0.08 });

  const features = [
    {
      id: "ai",
      eyebrow: "Enterprise AI",
      headline: "Intelligence, without the noise.",
      headlineItalic: "without the noise.",
      body: "A private AI assistant trained on your hotel's policies, culture, and knowledge — available to every employee, on every shift, in every department.",
      visual: <AIConversationPreview />,
      dark: false,
      reverse: false,
    },
    {
      id: "recognition-feat",
      eyebrow: "Recognition",
      headline: "Make every moment of excellence visible.",
      headlineItalic: "every moment",
      body: "When recognition happens in real time — across every department, every property — it becomes the culture, not just a program.",
      visual: (
        <div className="relative w-full aspect-[4/5] overflow-hidden">
          <img
            src="/images/recognition-hero.jpg"
            alt="Hotel employee recognition"
            className="w-full h-full object-cover"
            loading="lazy"
          />
          {/* Floating recognition card on top of image */}
          <div
            className="absolute bottom-6 left-6 right-6 p-4"
            style={{
              background: "rgba(255,255,255,0.92)",
              backdropFilter: "blur(20px)",
              border: "1px solid rgba(255,255,255,0.7)",
              boxShadow: "0 8px 32px rgba(0,0,0,0.15)",
            }}
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full flex items-center justify-center" style={{ backgroundColor: "rgba(201,162,39,0.12)" }}>
                <Star className="w-4 h-4" style={{ color: "var(--gold)" }} />
              </div>
              <div>
                <div style={{ fontSize: "12px", fontWeight: 600, color: "var(--ink)", fontFamily: "var(--font-body)" }}>Marco recognized by GM</div>
                <div style={{ fontSize: "11px", color: "var(--stone)", fontFamily: "var(--font-body)" }}>Exceptional guest experience · Lobby · 2h ago</div>
              </div>
            </div>
          </div>
        </div>
      ),
      dark: false,
      reverse: true,
    },
    {
      id: "training-feat",
      eyebrow: "Training & Learning",
      headline: "Consistent excellence, at every property.",
      headlineItalic: "every property.",
      body: "Deliver the exact same standard of training — from luxury service protocol to brand culture — across every hire, every department, every location.",
      visual: (
        <div className="relative w-full aspect-[4/3] overflow-hidden">
          <img
            src="/images/training-learning.jpg"
            alt="Hotel training session"
            className="w-full h-full object-cover"
            loading="lazy"
          />
          <div className="absolute inset-0" style={{ background: "linear-gradient(to top, rgba(20,23,26,0.6) 0%, transparent 50%)" }} />
          <div className="absolute bottom-6 left-6">
            <div className="sc-eyebrow mb-2" style={{ color: "var(--gold)" }}>In Progress</div>
            <div style={{ fontSize: "15px", fontWeight: 500, color: "#FFFFFF", fontFamily: "var(--font-body)" }}>Luxury Service Standards · Level 3</div>
            <div className="mt-3 h-1 w-48" style={{ backgroundColor: "rgba(255,255,255,0.2)" }}>
              <div className="h-full" style={{ width: "74%", backgroundColor: "var(--gold)" }} />
            </div>
          </div>
        </div>
      ),
      dark: false,
      reverse: false,
    },
    {
      id: "analytics-feat",
      eyebrow: "Analytics",
      headline: "Turn engagement into a business metric.",
      headlineItalic: "into a business metric.",
      body: "Real-time insight across every department, every property. Know your engagement score before your guests feel the difference.",
      visual: <AnalyticsPreview />,
      dark: false,
      reverse: true,
    },
  ];

  // Secondary capabilities
  const secondary = [
    { Icon: Users, name: "Employee Directory" },
    { Icon: Newspaper, name: "Internal News" },
    { Icon: ClipboardList, name: "Surveys" },
    { Icon: Briefcase, name: "Career Development" },
    { Icon: Bell, name: "Notifications" },
    { Icon: Settings, name: "Admin Dashboard" },
    { Icon: Globe, name: "Multi-Property" },
    { Icon: BarChart3, name: "Reports" },
  ];

  return (
    <section ref={ref} id="capabilities" className="py-0" style={{ backgroundColor: "var(--ivory)" }}>
      {/* Section header */}
      <div className="px-6 md:px-12 lg:px-20 pt-28 pb-20 max-w-[1400px] mx-auto">
        <span className="reveal sc-eyebrow" style={{ color: "var(--gold-deep)" }}>Platform</span>
        <h2
          className="reveal sc-display mt-5 leading-[1.1] max-w-2xl"
          style={{ fontSize: "clamp(36px, 5vw, 60px)", color: "var(--ink)", fontStyle: "italic", fontWeight: 300 }}
        >
          One intelligent workspace for the entire hotel.
        </h2>
      </div>

      {/* Feature rows */}
      {features.map((feat, idx) => (
        <div
          key={feat.id}
          className="w-full"
          style={{
            backgroundColor: idx % 2 === 0 ? "var(--white)" : "var(--ivory)",
            borderTop: "1px solid var(--hairline)",
          }}
        >
          <div
            className={`max-w-[1400px] mx-auto px-6 md:px-12 lg:px-20 py-20 md:py-28 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center ${feat.reverse ? "lg:[&>:first-child]:order-2 lg:[&>:last-child]:order-1" : ""}`}
          >
            {/* Copy */}
            <div className={`reveal lg:col-span-5 flex flex-col gap-6 ${feat.reverse ? "lg:pl-8" : ""}`}>
              <span className="sc-eyebrow" style={{ color: "var(--gold-deep)" }}>{feat.eyebrow}</span>
              <h3
                className="sc-display leading-[1.12]"
                style={{ fontSize: "clamp(28px, 3.5vw, 44px)", color: "var(--ink)", fontStyle: "italic", fontWeight: 300 }}
              >
                {feat.headline.replace(feat.headlineItalic, "")}{" "}
                <em>{feat.headlineItalic}</em>
              </h3>
              <p style={{ fontSize: "16px", lineHeight: 1.72, color: "var(--stone)", fontFamily: "var(--font-body)", fontWeight: 300 }}>
                {feat.body}
              </p>
              <a
                href="#"
                className="flex items-center gap-2 group"
                style={{ color: "var(--gold-deep)", fontSize: "13px", fontFamily: "var(--font-body)", letterSpacing: "0.04em", fontWeight: 500 }}
              >
                <span className="border-b border-current pb-0.5 group-hover:border-transparent transition-colors">Learn more</span>
                <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </a>
            </div>

            {/* Visual */}
            <div className={`reveal lg:col-span-7 ${feat.reverse ? "lg:pr-8" : ""}`}>
              {feat.visual}
            </div>
          </div>
        </div>
      ))}

      {/* Secondary capabilities strip */}
      <div className="max-w-[1400px] mx-auto px-6 md:px-12 lg:px-20 py-16 md:py-20">
        <span className="reveal sc-eyebrow mb-8 block" style={{ color: "var(--stone)" }}>
          Also included
        </span>
        <div className="reveal grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          {secondary.map(({ Icon, name }) => (
            <div
              key={name}
              className="sc-feat-item flex flex-col items-center gap-2.5 py-5 px-3 cursor-default"
              style={{ border: "1px solid var(--hairline)", backgroundColor: "var(--white)" }}
            >
              <Icon className="w-4.5 h-4.5" style={{ color: "var(--gold-deep)" }} />
              <span style={{ fontSize: "11px", fontFamily: "var(--font-body)", color: "var(--stone)", textAlign: "center", lineHeight: 1.4 }}>
                {name}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────────────
   4. WORKFORCE MODULES — three distinct product stories
───────────────────────────────────────────────────────────────── */
function WorkforceModules() {
  const ref = useRef<HTMLElement>(null);
  useReveal(ref, ".reveal", { stagger: 0.08 });

  return (
    <section ref={ref} style={{ backgroundColor: "var(--ivory)" }}>
      {/* HR: an editorial employee profile rather than another card grid */}
      <div className="max-w-[1400px] mx-auto px-6 md:px-12 lg:px-20 py-24 md:py-32 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        <div className="reveal lg:col-span-5">
          <span className="sc-eyebrow block mb-5" style={{ color: "var(--gold-deep)" }}>Human Resources Management</span>
          <h2 className="sc-display leading-[1.1]" style={{ fontSize: "clamp(32px,4vw,52px)", color: "var(--ink)", fontStyle: "italic" }}>
            Every employee story, in one considered view.
          </h2>
          <p className="mt-6" style={{ fontSize: "16px", lineHeight: 1.72, color: "var(--stone)" }}>
            Bring employee records, roles, departments, recognition, learning, and performance conversations into one private workspace for People & Culture.
          </p>
        </div>
        <div className="reveal lg:col-span-7 lg:pl-10">
          <div className="p-6 md:p-8" style={{ backgroundColor: "var(--white)", border: "1px solid var(--hairline)", boxShadow: "0 24px 70px rgba(25,28,29,.08)" }}>
            <div className="flex items-center gap-4 pb-6" style={{ borderBottom: "1px solid var(--hairline)" }}>
              <img src="/images/recognition-hero.jpg" alt="Employee profile preview" className="w-14 h-14 object-cover rounded-full" loading="lazy" />
              <div><p style={{ fontSize: "17px", fontWeight: 500, color: "var(--ink)" }}>Employee profile</p><p style={{ fontSize: "12px", color: "var(--stone)" }}>Private workforce record</p></div>
              <span className="ml-auto sc-eyebrow" style={{ color: "var(--gold-deep)", fontSize: "9px" }}>HR workspace</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6">
              {["Role & department", "Learning history", "Growth conversations"].map((label, index) => (
                <div key={label} className="p-4" style={{ backgroundColor: index === 1 ? "rgba(201,162,39,.08)" : "var(--ivory)", border: "1px solid var(--hairline)" }}>
                  <span className="sc-eyebrow" style={{ color: "var(--stone)", fontSize: "9px" }}>0{index + 1}</span>
                  <p className="mt-7" style={{ fontSize: "14px", fontWeight: 500, color: "var(--ink)" }}>{label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Surveys: a single focused feedback question */}
      <div className="py-24 md:py-32" style={{ backgroundColor: "var(--charcoal)" }}>
        <div className="max-w-[1400px] mx-auto px-6 md:px-12 lg:px-20 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="reveal lg:col-span-6 order-2 lg:order-1">
            <div className="max-w-xl p-7 md:p-10" style={{ border: "1px solid rgba(255,255,255,.12)", backgroundColor: "rgba(255,255,255,.04)" }}>
              <span className="sc-eyebrow" style={{ color: "var(--gold)" }}>Pulse check</span>
              <p className="mt-7" style={{ fontSize: "clamp(24px,3vw,34px)", lineHeight: 1.24, color: "#fff", letterSpacing: "-0.035em" }}>How supported do you feel by your team this week?</p>
              <div className="flex gap-3 mt-10">
                {["Not yet", "Sometimes", "Consistently"].map((answer, index) => <button key={answer} type="button" className="px-4 py-3 text-left transition-colors" style={{ color: index === 2 ? "var(--gold)" : "rgba(255,255,255,.72)", border: `1px solid ${index === 2 ? "var(--gold)" : "rgba(255,255,255,.18)"}`, backgroundColor: index === 2 ? "rgba(201,162,39,.10)" : "transparent", fontSize: "12px" }}>{answer}</button>)}
              </div>
            </div>
          </div>
          <div className="reveal lg:col-span-5 lg:col-start-8 order-1 lg:order-2">
            <span className="sc-eyebrow block mb-5" style={{ color: "var(--gold)" }}>Surveys & Employee Feedback</span>
            <h2 className="sc-display leading-[1.1]" style={{ fontSize: "clamp(32px,4vw,52px)", color: "#F3EDE0", fontStyle: "italic" }}>Listen in the moments that matter.</h2>
            <p className="mt-6" style={{ fontSize: "16px", lineHeight: 1.72, color: "rgba(243,237,224,.66)" }}>Create thoughtful employee feedback loops, surface themes responsibly, and give leaders a clearer signal for meaningful action.</p>
          </div>
        </div>
      </div>

      {/* Career: a vertical pathway, not a progress-card clone */}
      <div className="max-w-[1400px] mx-auto px-6 md:px-12 lg:px-20 py-24 md:py-32 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        <div className="reveal lg:col-span-5">
          <span className="sc-eyebrow block mb-5" style={{ color: "var(--gold-deep)" }}>Career Development</span>
          <h2 className="sc-display leading-[1.1]" style={{ fontSize: "clamp(32px,4vw,52px)", color: "var(--ink)", fontStyle: "italic" }}>Make the next chapter visible.</h2>
          <p className="mt-6" style={{ fontSize: "16px", lineHeight: 1.72, color: "var(--stone)" }}>Give every employee a clear, living path through skills, mentoring, milestones, and internal opportunity.</p>
        </div>
        <div className="reveal lg:col-span-6 lg:col-start-7 relative pl-8 md:pl-12">
          <div className="absolute left-0 top-0 bottom-0 w-px" style={{ backgroundColor: "var(--hairline)" }} />
          {["Explore strengths", "Build role-ready skills", "Prepare the next opportunity"].map((step, index) => (
            <div key={step} className="relative pb-9 last:pb-0">
              <span className="absolute -left-[39px] md:-left-[55px] w-4 h-4 rounded-full" style={{ backgroundColor: index === 1 ? "var(--gold)" : "var(--white)", border: "1px solid var(--gold)" }} />
              <span className="sc-eyebrow" style={{ color: "var(--gold-deep)", fontSize: "9px" }}>Pathway 0{index + 1}</span>
              <p className="mt-2" style={{ fontSize: "20px", letterSpacing: "-0.03em", color: "var(--ink)", fontWeight: 500 }}>{step}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────────────
   4. AI SECTION — Conversation Theater
───────────────────────────────────────────────────────────────── */
function AISection() {
  const ref = useRef<HTMLElement>(null);
  useReveal(ref, ".reveal", { stagger: 0.07 });

  const [activeCase, setActiveCase] = useState(0);
  const useCases = [
    "Hotel Policies", "HR Policies", "Training Guide", "Career Advisor",
    "Recognition Ideas", "Survey Insights", "Service Standards",
  ];

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveCase(prev => (prev + 1) % useCases.length);
    }, 2200);
    return () => clearInterval(interval);
  }, [useCases.length]);

  return (
    <section ref={ref} id="ai" className="py-32 md:py-44 relative" style={{ backgroundColor: "var(--charcoal)" }}>
      <div className="max-w-[1400px] mx-auto px-6 md:px-12 lg:px-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-16 items-start">
          {/* Left: Editorial copy */}
          <div className="lg:col-span-5 flex flex-col gap-8 lg:sticky lg:top-32">
            <span className="reveal sc-eyebrow" style={{ color: "var(--gold)" }}>Enterprise AI</span>
            <h2
              className="reveal sc-display leading-[1.1]"
              style={{ fontSize: "clamp(36px, 4vw, 54px)", color: "#F3EDE0", fontWeight: 300, fontStyle: "italic" }}
            >
              Intelligence built for hospitality, not the inbox.
            </h2>
            <p className="reveal" style={{ fontSize: "16px", lineHeight: 1.72, color: "rgba(243,237,224,0.65)", fontFamily: "var(--font-body)", fontWeight: 300 }}>
              Story AI is a private, hospitality-grade AI assistant. It answers questions from your hotel's own knowledge base — policies, procedures, training materials — with full data privacy.
            </p>

            {/* Use case rotating tags */}
            <div className="reveal">
              <p className="sc-eyebrow mb-4" style={{ color: "rgba(243,237,224,0.35)" }}>Answers questions about</p>
              <div className="flex flex-wrap gap-2">
                {useCases.map((u, i) => (
                  <span
                    key={u}
                    style={{
                      fontSize: "12px",
                      fontFamily: "var(--font-body)",
                      padding: "6px 14px",
                      border: `1px solid ${i === activeCase ? "rgba(201,162,39,0.6)" : "rgba(255,255,255,0.1)"}`,
                      color: i === activeCase ? "var(--gold)" : "rgba(243,237,224,0.5)",
                      backgroundColor: i === activeCase ? "rgba(201,162,39,0.06)" : "transparent",
                      transition: "all 0.5s ease",
                    }}
                  >
                    {u}
                  </span>
                ))}
              </div>
            </div>

            {/* Architecture pills */}
            <div className="reveal flex flex-col gap-3 pt-4" style={{ borderTop: "1px solid rgba(255,255,255,0.07)" }}>
              {[
                { label: "RAG Architecture", desc: "Retrieval-augmented answers from your knowledge base" },
                { label: "Private AI", desc: "Your data never leaves your environment" },
                { label: "Mistral AI", desc: "State-of-the-art open-source model" },
              ].map(({ label, desc }) => (
                <div key={label} className="flex items-start gap-3">
                  <div className="w-1 h-1 rounded-full mt-2.5 flex-shrink-0" style={{ backgroundColor: "var(--gold)" }} />
                  <div>
                    <div style={{ fontSize: "13px", fontWeight: 500, color: "rgba(243,237,224,0.85)", fontFamily: "var(--font-body)" }}>{label}</div>
                    <div style={{ fontSize: "12px", color: "rgba(243,237,224,0.4)", fontFamily: "var(--font-body)", marginTop: "1px" }}>{desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Expanded conversation UI */}
          <div className="reveal lg:col-span-7">
            <div
              className="p-8 flex flex-col gap-5"
              style={{
                backgroundColor: "rgba(255,255,255,0.03)",
                border: "1px solid rgba(255,255,255,0.07)",
                boxShadow: "0 32px 80px rgba(0,0,0,0.35)",
              }}
            >
              {/* Top bar */}
              <div className="flex items-center gap-3 pb-5" style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
                <div className="w-8 h-8 rounded-full flex items-center justify-center" style={{ backgroundColor: "rgba(201,162,39,0.12)", border: "1px solid rgba(201,162,39,0.25)" }}>
                  <Bot className="w-4 h-4" style={{ color: "var(--gold)" }} />
                </div>
                <div>
                  <div style={{ fontSize: "13px", fontWeight: 500, color: "rgba(243,237,224,0.9)", fontFamily: "var(--font-body)" }}>Story AI · Concierge Intelligence</div>
                  <div style={{ fontSize: "11px", color: "rgba(243,237,224,0.35)", fontFamily: "var(--font-body)" }}>Private · Hospitality-Grade · Always On</div>
                </div>
                <div className="ml-auto flex items-center gap-1.5">
                  <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: "#4C9A6A" }} />
                  <span style={{ fontSize: "10px", color: "#4C9A6A", fontFamily: "var(--font-body)" }}>Online</span>
                </div>
              </div>

              {/* Conversation */}
              <div className="flex flex-col gap-4">
                {[
                  {
                    from: "employee",
                    name: "Sofia · Housekeeping Supervisor",
                    text: "What's our late checkout policy for VIP guests on the 5th floor today?",
                  },
                  {
                    from: "ai",
                    text: "VIP guests assigned to Rooms 501–520 have automatic 3:00 PM checkout protection per the current Black Card policy. As of today, Room 512 (Mr. & Mrs. Nakamura) has a confirmed 4:00 PM late departure approved by the General Manager.\n\nWould you like me to notify Housekeeping Scheduling to adjust the turnover window?",
                  },
                  {
                    from: "employee",
                    name: "Sofia · Housekeeping Supervisor",
                    text: "Yes please, and add a complimentary amenity note too.",
                  },
                  {
                    from: "ai",
                    text: "Done. I've updated the shift schedule for Room 512 to a 4:30 PM turnover and added a complimentary amenity request — champagne and seasonal fruit per our VIP protocol.\n\nIs there anything else for this shift?",
                  },
                ].map((m, i) => (
                  <div key={i} className={`flex ${m.from === "employee" ? "justify-end" : "justify-start"}`}>
                    <div
                      className="max-w-[80%] px-5 py-4"
                      style={{
                        backgroundColor: m.from === "employee" ? "rgba(201,162,39,0.09)" : "rgba(255,255,255,0.04)",
                        border: `1px solid ${m.from === "employee" ? "rgba(201,162,39,0.15)" : "rgba(255,255,255,0.06)"}`,
                      }}
                    >
                      {m.name && (
                        <div style={{ fontSize: "10px", color: "var(--gold)", fontFamily: "var(--font-body)", letterSpacing: "0.06em", marginBottom: "6px", textTransform: "uppercase" }}>
                          {m.name}
                        </div>
                      )}
                      <p style={{ fontSize: "14px", lineHeight: 1.65, color: m.from === "employee" ? "rgba(243,237,224,0.88)" : "rgba(243,237,224,0.72)", fontFamily: "var(--font-body)", whiteSpace: "pre-line" }}>
                        {m.text}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────────────
   5. DEPARTMENT COLLABORATION — Keep + Refine
───────────────────────────────────────────────────────────────── */
function DepartmentCollaboration() {
  const ref = useRef<HTMLElement>(null);
  const chainContainerRef = useRef<HTMLDivElement>(null);
  const goldLineRef = useRef<HTMLDivElement>(null);
  const leadDotRef = useRef<HTMLDivElement>(null);
  const nodeRefs = useRef<(HTMLDivElement | null)[]>([]);
  const finalBadgeRef = useRef<HTMLDivElement>(null);

  useReveal(ref, ".reveal", { stagger: 0.07 });

  const chain = [
    { Icon: Shield, label: "General Manager" },
    { Icon: Users, label: "HR & People Ops" },
    { Icon: Home, label: "Housekeeping" },
    { Icon: UtensilsCrossed, label: "Food & Beverage" },
    { Icon: Key, label: "Front Desk" },
    { Icon: Wrench, label: "Engineering" },
    { Icon: Compass, label: "Concierge" },
    { Icon: User, label: "All Employees" },
  ];

  useEffect(() => {
    const container = chainContainerRef.current;
    const line = goldLineRef.current;
    const dot = leadDotRef.current;
    if (!container || !line || !ref.current) return;

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const tl = gsap.timeline({
          scrollTrigger: { trigger: container, start: "top 72%", end: "bottom 52%", scrub: 0.5 },
        });

        tl.fromTo(line, { scaleY: 0 }, { scaleY: 1, ease: "none", duration: 1 });

        if (dot) {
          const totalDistance = container.offsetHeight - 48;
          tl.fromTo(dot, { y: 0, opacity: 1 }, { y: totalDistance, opacity: 1, ease: "none", duration: 1 }, 0);
        }

        const totalNodes = nodeRefs.current.length;
        nodeRefs.current.forEach((node, index) => {
          if (!node) return;
          const circle = node.querySelector(".chain-circle");
          const icon = node.querySelector(".chain-icon");
          const text = node.querySelector(".chain-text");
          const progressStep = (index / totalNodes) * 0.88;

          if (circle && icon && text) {
            tl.to(circle, { backgroundColor: "var(--gold-deep)", borderColor: "var(--gold)", boxShadow: "0 0 24px rgba(201,162,39,0.55), 0 0 0 5px rgba(201,162,39,0.14)", scale: 1.12, duration: 0.08, ease: "power2.out" }, progressStep);
            tl.to(icon, { color: "#FFFFFF", scale: 1.08, duration: 0.08 }, progressStep);
            tl.to(text, { color: "var(--gold-deep)", fontWeight: 600, x: 6, duration: 0.08 }, progressStep);
          }
        });

        if (finalBadgeRef.current) {
          const circle = finalBadgeRef.current.querySelector(".final-circle");
          const text = finalBadgeRef.current.querySelector(".final-text");
          if (circle && text) {
            tl.to(circle, { scale: 1.18, boxShadow: "0 0 32px rgba(201,162,39,0.7), 0 0 0 6px rgba(201,162,39,0.22)", duration: 0.12, ease: "back.out(2)" }, 0.92);
            tl.to(text, { color: "var(--gold-deep)", x: 5, duration: 0.12 }, 0.92);
          }
        }
      });
    }, ref);

    return () => ctx.revert();
  }, []);

  return (
    <section ref={ref} id="departments" className="py-28 md:py-40 relative sc-noise" style={{ backgroundColor: "var(--ivory)" }}>
      <div className="max-w-[1400px] mx-auto px-6 md:px-12 lg:px-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-16 items-start">
          {/* Chain — left column */}
          <div className="lg:col-span-5">
            <div ref={chainContainerRef} className="relative max-w-xs">
              <div className="absolute left-[22px] top-6 bottom-6 w-[2px] -translate-x-1/2" style={{ backgroundColor: "var(--hairline)" }} aria-hidden="true" />
              <div
                ref={goldLineRef}
                className="absolute left-[22px] top-6 bottom-6 w-[2.5px] -translate-x-1/2 origin-top rounded-full z-0"
                style={{
                  transform: "scaleY(0)",
                  background: "linear-gradient(to bottom, #C9A227, #755B00)",
                  boxShadow: "0 0 10px rgba(201,162,39,0.6)",
                }}
                aria-hidden="true"
              />
              <div
                ref={leadDotRef}
                className="absolute left-[22px] top-6 -translate-x-1/2 -translate-y-1/2 rounded-full z-20 pointer-events-none opacity-0"
                style={{ width: "14px", height: "14px", backgroundColor: "var(--gold)", boxShadow: "0 0 16px #C9A227, 0 0 6px #FFFFFF" }}
                aria-hidden="true"
              />

              <div className="flex flex-col gap-1 relative z-10">
                {chain.map(({ Icon, label }, i) => (
                  <div
                    key={label}
                    ref={(el) => { nodeRefs.current[i] = el; }}
                    className="reveal flex items-center gap-5 py-3.5 relative z-10"
                  >
                    <div
                      className="chain-circle w-11 h-11 rounded-full flex items-center justify-center shrink-0 transition-all duration-300 relative z-10"
                      style={{ backgroundColor: "var(--white)", border: "1px solid var(--hairline)", boxShadow: "0 2px 8px rgba(0,0,0,0.04)" }}
                    >
                      <Icon className="chain-icon w-4 h-4 transition-colors duration-300" style={{ color: "var(--gold-deep)" }} />
                    </div>
                    <span
                      className="chain-text transition-all duration-300"
                      style={{ fontSize: "15px", color: "var(--ink)", fontFamily: "var(--font-body)", fontWeight: 400 }}
                    >
                      {label}
                    </span>
                  </div>
                ))}
              </div>

              <div ref={finalBadgeRef} className="reveal flex items-center gap-5 py-3 mt-4 relative z-10">
                <div
                  className="final-circle w-11 h-11 rounded-full flex items-center justify-center shrink-0 transition-all duration-300 relative z-10"
                  style={{ backgroundColor: "var(--gold-deep)", border: "1px solid var(--gold)" }}
                >
                  <Sparkles className="w-4 h-4" style={{ color: "#FFFFFF" }} />
                </div>
                <span className="final-text sc-editorial text-xl transition-all duration-300" style={{ color: "var(--gold-deep)", fontStyle: "italic" }}>
                  Everything connected.
                </span>
              </div>
            </div>
          </div>

          {/* Editorial copy — right column */}
          <div className="lg:col-span-7 flex flex-col justify-center gap-7">
            <span className="reveal sc-eyebrow" style={{ color: "var(--gold-deep)" }}>Department Collaboration</span>
            <h2
              className="reveal sc-display leading-[1.1]"
              style={{ fontSize: "clamp(32px, 4vw, 52px)", color: "var(--ink)", fontStyle: "italic", fontWeight: 300 }}
            >
              Every department. One connected hotel.
            </h2>
            <div className="reveal flex flex-col gap-5">
              <p style={{ fontSize: "17px", lineHeight: 1.72, color: "var(--stone)", fontFamily: "var(--font-body)", fontWeight: 300 }}>
                In a luxury hotel, the guest experience is the sum of a thousand invisible handoffs. When Housekeeping, Front Desk, F&B, and Concierge operate in separate silos, that experience fractures.
              </p>
              <p style={{ fontSize: "17px", lineHeight: 1.72, color: "var(--stone)", fontFamily: "var(--font-body)", fontWeight: 300 }}>
                Story Connect threads every department into a single intelligent system. Information flows from General Manager to employee the moment it matters — not hours later in a group email.
              </p>
            </div>
            <a
              href="#capabilities"
              className="reveal flex items-center gap-2 group w-fit mt-2"
              style={{ color: "var(--gold-deep)", fontSize: "13px", fontFamily: "var(--font-body)", letterSpacing: "0.04em", fontWeight: 500 }}
            >
              <span className="border-b border-current pb-0.5 group-hover:border-transparent transition-colors">Explore the platform</span>
              <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────────────
   6. RECOGNITION — Full-bleed Photography Section
───────────────────────────────────────────────────────────────── */
function RecognitionSection() {
  const ref = useRef<HTMLElement>(null);
  const imgRef = useRef<HTMLDivElement>(null);
  useReveal(ref, ".reveal", { stagger: 0.09 });

  useEffect(() => {
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        if (imgRef.current) {
          gsap.fromTo(
            imgRef.current,
            { clipPath: "inset(0 0 100% 0)" },
            {
              clipPath: "inset(0 0 0% 0)",
              duration: 1.3,
              ease: "power3.inOut",
              scrollTrigger: { trigger: ref.current, start: "top 72%" },
            }
          );
        }
      });
    }, ref);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={ref} id="recognition" className="overflow-hidden" style={{ backgroundColor: "var(--charcoal)" }}>
      <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[80vh]">
        {/* Photo — 7 cols */}
        <div
          ref={imgRef}
          className="lg:col-span-7 relative"
          style={{ minHeight: "400px", clipPath: "inset(0 0 100% 0)" }}
        >
          <img
            src="/images/recognition-hero.jpg"
            alt="Hotel employee being recognized"
            className="w-full h-full object-cover"
            loading="lazy"
          />
          <div
            className="absolute inset-0"
            style={{ background: "linear-gradient(to right, transparent 70%, rgba(20,23,26,0.6) 100%)" }}
          />
        </div>

        {/* Copy — 5 cols */}
        <div className="lg:col-span-5 flex flex-col justify-center px-8 md:px-16 lg:px-16 py-24 md:py-32">
          <span className="reveal sc-eyebrow mb-8" style={{ color: "var(--gold)" }}>Recognition</span>
          <h2
            className="reveal sc-display mb-8 leading-[1.1]"
            style={{ fontSize: "clamp(32px, 4vw, 52px)", color: "#F3EDE0", fontStyle: "italic", fontWeight: 300 }}
          >
            Every exceptional moment, remembered.
          </h2>
          <div className="reveal flex flex-col gap-5 mb-12">
            <p style={{ fontSize: "16px", lineHeight: 1.72, color: "rgba(243,237,224,0.62)", fontFamily: "var(--font-body)", fontWeight: 300 }}>
              In luxury hospitality, excellence is expressed through ten thousand small gestures. Story Connect makes those gestures visible — publicly, immediately, across the entire property.
            </p>
            <p style={{ fontSize: "16px", lineHeight: 1.72, color: "rgba(243,237,224,0.62)", fontFamily: "var(--font-body)", fontWeight: 300 }}>
              Peer recognition. Manager commendations. AI-generated achievement summaries. Every form, in one platform.
            </p>
          </div>

          {/* Recognition card UI */}
          <div
            className="reveal p-5"
            style={{
              backgroundColor: "rgba(255,255,255,0.05)",
              border: "1px solid rgba(255,255,255,0.1)",
              backdropFilter: "blur(12px)",
            }}
          >
            <div className="flex items-start gap-4">
              <div
                className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0"
                style={{ backgroundColor: "rgba(201,162,39,0.12)", border: "1px solid rgba(201,162,39,0.3)" }}
              >
                <Award className="w-4.5 h-4.5" style={{ color: "var(--gold)" }} />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between mb-1">
                  <span style={{ fontSize: "13px", fontWeight: 500, color: "rgba(243,237,224,0.9)", fontFamily: "var(--font-body)" }}>
                    Marco recognized
                  </span>
                  <span style={{ fontSize: "11px", color: "rgba(243,237,224,0.35)", fontFamily: "var(--font-body)" }}>just now</span>
                </div>
                <p style={{ fontSize: "12px", color: "rgba(243,237,224,0.55)", fontFamily: "var(--font-body)", lineHeight: 1.6 }}>
                  "Went far above and beyond for Mr. & Mrs. Nakamura at arrival — arranged a surprise anniversary setup in under 20 minutes."
                </p>
                <div className="mt-2 sc-eyebrow" style={{ fontSize: "9px", color: "var(--gold)", opacity: 0.7 }}>
                  By: Elena Rodriguez · General Manager
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────────────
   7. ANALYTICS — Premium Dashboard Reveal
───────────────────────────────────────────────────────────────── */
function DashboardShowcase() {
  const ref = useRef<HTMLElement>(null);
  useReveal(ref, ".reveal", { stagger: 0.07 });
  const dashboards = [
    { role: "Administrator", title: "Platform overview", items: ["System activity", "Access & roles", "Platform analytics"], tone: "dark" },
    { role: "HR Manager", title: "People intelligence", items: ["Employee directory", "Engagement signals", "Learning overview"], tone: "light" },
    { role: "Department Manager", title: "Team operations", items: ["Team priorities", "Department goals", "Approvals & actions"], tone: "gold" },
    { role: "Employee", title: "My workspace", items: ["Profile & recognition", "Learning pathway", "Career development"], tone: "light" },
  ];

  return (
    <section ref={ref} id="dashboards" className="py-28 md:py-40" style={{ backgroundColor: "var(--ink)" }}>
      <div className="max-w-[1400px] mx-auto px-6 md:px-12 lg:px-20">
        <div className="reveal max-w-2xl mb-16">
          <span className="sc-eyebrow block mb-5" style={{ color: "var(--gold)" }}>Role-based dashboards</span>
          <h2 className="sc-display leading-[1.1]" style={{ fontSize: "clamp(36px,5vw,60px)", color: "#F3EDE0", fontStyle: "italic" }}>One platform. A workspace for every role.</h2>
          <p className="mt-6" style={{ color: "rgba(243,237,224,.64)", fontSize: "16px", lineHeight: 1.7 }}>Story Connect adapts to the responsibilities of the people who use it — from platform governance to the day-to-day employee experience.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {dashboards.map((dashboard, index) => {
            const dark = dashboard.tone === "dark";
            const gold = dashboard.tone === "gold";
            const background = dark ? "#121316" : gold ? "rgba(201,162,39,.13)" : "#F8F9FA";
            const ink = dark ? "#F3EDE0" : "var(--ink)";
            const line = dark ? "rgba(255,255,255,.11)" : gold ? "rgba(201,162,39,.38)" : "var(--hairline)";
            return (
              <article key={dashboard.role} className="reveal p-6 md:p-8 min-h-[290px] flex flex-col" style={{ backgroundColor: background, border: `1px solid ${line}` }}>
                <div className="flex items-center justify-between">
                  <span className="sc-eyebrow" style={{ color: dark || gold ? "var(--gold)" : "var(--gold-deep)" }}>{dashboard.role}</span>
                  <span style={{ fontSize: "12px", color: dark ? "rgba(243,237,224,.48)" : "var(--stone)" }}>0{index + 1}</span>
                </div>
                <h3 className="mt-8" style={{ fontSize: "26px", letterSpacing: "-0.045em", fontWeight: 500, color: ink }}>{dashboard.title}</h3>
                <div className="mt-auto pt-10 grid grid-cols-3 gap-2">
                  {dashboard.items.map((item, itemIndex) => (
                    <div key={item} className="p-3 min-h-[88px] flex flex-col justify-between" style={{ border: `1px solid ${line}`, backgroundColor: dark ? "rgba(255,255,255,.03)" : "rgba(255,255,255,.56)" }}>
                      <span className="w-4 h-px" style={{ backgroundColor: itemIndex === 1 ? "var(--gold)" : line }} />
                      <span style={{ fontSize: "11px", lineHeight: 1.35, color: dark ? "rgba(243,237,224,.78)" : "var(--ink)" }}>{item}</span>
                    </div>
                  ))}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function Analytics() {
  const sectionRef = useRef<HTMLElement>(null);
  const bgRef = useRef<HTMLDivElement>(null);
  const dashRef = useRef<HTMLDivElement>(null);
  useReveal(sectionRef, ".reveal", { stagger: 0.08 });

  useEffect(() => {
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // Parallax bg
        gsap.to(bgRef.current, {
          yPercent: -12,
          ease: "none",
          scrollTrigger: { trigger: sectionRef.current, start: "top bottom", end: "bottom top", scrub: 0.6 },
        });
        // Dashboard reveal
        if (dashRef.current) {
          gsap.fromTo(dashRef.current,
            { clipPath: "inset(6% 0 6% 0)", scale: 0.96, opacity: 0 },
            {
              clipPath: "inset(0% 0 0% 0)", scale: 1, opacity: 1, duration: 1.2, ease: "power3.out",
              scrollTrigger: { trigger: sectionRef.current, start: "top 65%" },
            }
          );
        }
      });
    }, sectionRef);
    return () => ctx.revert();
  }, []);

  const metrics = [
    { label: "Employee Satisfaction", value: "92%", delta: "+4% vs last quarter" },
    { label: "Training Completion", value: "87%", delta: "Across 12 properties" },
    { label: "Recognition Activity", value: "234", delta: "Events this month" },
    { label: "AI Queries Resolved", value: "98%", delta: "Without escalation" },
    { label: "Turnover Reduction", value: "–18%", delta: "Since platform launch" },
    { label: "Avg. Response Time", value: "< 2s", delta: "AI assistant speed" },
  ];

  return (
    <section ref={sectionRef} id="analytics" className="relative py-32 md:py-44 overflow-hidden" style={{ backgroundColor: "var(--ink)" }}>
      {/* Parallax background */}
      <div ref={bgRef} className="absolute inset-0" style={{ opacity: 0.18 }}>
        <img src="/images/lobby-wide.jpg" alt="" aria-hidden="true" loading="lazy" className="w-full h-full object-cover" />
      </div>
      <div className="absolute inset-0" style={{ background: "linear-gradient(to bottom, rgba(25,28,29,0.85), rgba(25,28,29,0.97))" }} />

      <div className="max-w-[1400px] mx-auto px-6 md:px-12 lg:px-20 relative z-10">
        {/* Header */}
        <div className="reveal max-w-2xl mb-20">
          <span className="sc-eyebrow mb-6 block" style={{ color: "var(--gold)" }}>Analytics</span>
          <h2
            className="sc-display leading-[1.1]"
            style={{ fontSize: "clamp(36px, 5vw, 60px)", color: "#F3EDE0", fontStyle: "italic", fontWeight: 300 }}
          >
            Turn engagement into a measurable advantage.
          </h2>
        </div>

        {/* Large Dashboard card */}
        <div
          ref={dashRef}
          className="w-full p-8 md:p-12 opacity-0"
          style={{
            backgroundColor: "rgba(255,255,255,0.04)",
            border: "1px solid rgba(255,255,255,0.08)",
            backdropFilter: "blur(20px)",
            boxShadow: "0 48px 120px rgba(0,0,0,0.5)",
          }}
        >
          {/* Dashboard header */}
          <div className="flex items-center justify-between mb-10 flex-wrap gap-4">
            <div>
              <div className="sc-eyebrow mb-2" style={{ color: "var(--gold)" }}>Story Connect Dashboard</div>
              <div style={{ fontSize: "22px", fontFamily: "var(--font-body)", fontWeight: 300, color: "rgba(243,237,224,0.9)" }}>
                August 2026 · All Properties
              </div>
            </div>
            <div className="flex items-center gap-2 px-4 py-2" style={{ border: "1px solid rgba(255,255,255,0.1)", backgroundColor: "rgba(255,255,255,0.03)" }}>
              <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: "#4C9A6A" }} />
              <span style={{ fontSize: "12px", fontFamily: "var(--font-body)", color: "rgba(243,237,224,0.6)" }}>Live · Updated now</span>
            </div>
          </div>

          {/* Metrics grid */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-10">
            {metrics.map((m) => (
              <div
                key={m.label}
                className="p-5"
                style={{ border: "1px solid rgba(255,255,255,0.07)", backgroundColor: "rgba(255,255,255,0.02)" }}
              >
                <div style={{ fontSize: "28px", fontFamily: "var(--font-body)", fontWeight: 600, color: "#F3EDE0", lineHeight: 1.1, letterSpacing: "-0.02em" }}>
                  {m.value}
                </div>
                <div style={{ fontSize: "11px", color: "rgba(243,237,224,0.55)", fontFamily: "var(--font-body)", marginTop: "4px", lineHeight: 1.4 }}>
                  {m.label}
                </div>
                <div style={{ fontSize: "10px", color: "var(--gold)", fontFamily: "var(--font-body)", marginTop: "8px", opacity: 0.7 }}>
                  {m.delta}
                </div>
              </div>
            ))}
          </div>

          {/* Bar chart area */}
          <div>
            <div className="sc-eyebrow mb-4" style={{ color: "rgba(243,237,224,0.3)" }}>Weekly Engagement Trend</div>
            <div className="flex items-end gap-2 h-28">
              {[52, 68, 61, 80, 72, 88, 82, 91, 78, 94, 88, 96].map((h, i) => (
                <div
                  key={i}
                  className="flex-1 transition-all"
                  style={{
                    height: `${h}%`,
                    backgroundColor: i === 11 ? "var(--gold)" : `rgba(201,162,39,${0.12 + i * 0.06})`,
                  }}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────────────
   8. TRAINING — Luxury Learning Cards
───────────────────────────────────────────────────────────────── */
function Training() {
  const ref = useRef<HTMLElement>(null);
  useReveal(ref, ".reveal", { stagger: 0.09 });

  const courses = [
    { number: "01", title: "Luxury Service Standards", desc: "The art of anticipation. How to serve before the guest knows they need it.", duration: "4.5 hrs", level: "Foundation" },
    { number: "02", title: "Cultural Fluency", desc: "Serving a global clientele with sensitivity, warmth, and expertise.", duration: "3 hrs", level: "Intermediate" },
    { number: "03", title: "Brand Philosophy", desc: "Living the values of your property in every interaction, every day.", duration: "2 hrs", level: "All Levels" },
  ];

  return (
    <section ref={ref} id="training" className="py-28 md:py-40" style={{ backgroundColor: "var(--white)" }}>
      <div className="max-w-[1400px] mx-auto px-6 md:px-12 lg:px-20">
        {/* Header */}
        <div className="reveal grid grid-cols-1 lg:grid-cols-12 gap-8 mb-16 md:mb-20">
          <div className="lg:col-span-6">
            <span className="sc-eyebrow mb-5 block" style={{ color: "var(--gold-deep)" }}>Training & Learning</span>
            <h2
              className="sc-display leading-[1.1]"
              style={{ fontSize: "clamp(32px, 4.5vw, 56px)", color: "var(--ink)", fontStyle: "italic", fontWeight: 300 }}
            >
              Consistent excellence, at every property.
            </h2>
          </div>
          <div className="lg:col-span-5 lg:col-start-8 flex items-end">
            <p style={{ fontSize: "16px", lineHeight: 1.72, color: "var(--stone)", fontFamily: "var(--font-body)", fontWeight: 300 }}>
              Deliver the exact same standard of luxury training across every hire, every role, and every location — from day one.
            </p>
          </div>
        </div>

        {/* Card grid — editorial variety */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Photography card */}
          <div className="reveal relative overflow-hidden md:row-span-1" style={{ aspectRatio: "3/4" }}>
            <img
              src="/images/training-learning.jpg"
              alt="Hotel staff in training"
              className="w-full h-full object-cover"
              loading="lazy"
            />
            <div
              className="absolute inset-0"
              style={{ background: "linear-gradient(to top, rgba(20,23,26,0.85) 0%, transparent 50%)" }}
            />
            <div className="absolute bottom-0 left-0 right-0 p-6">
              <div className="sc-eyebrow mb-3" style={{ color: "var(--gold)" }}>Featured</div>
              <h3 className="sc-editorial text-2xl mb-3" style={{ color: "#F3EDE0", fontStyle: "italic", fontWeight: 300, lineHeight: 1.25 }}>
                Luxury Service Masterclass
              </h3>
              <div
                className="flex items-center gap-2 w-fit px-3 py-1.5"
                style={{ backgroundColor: "rgba(201,162,39,0.15)", border: "1px solid rgba(201,162,39,0.3)" }}
              >
                <GraduationCap className="w-3.5 h-3.5" style={{ color: "var(--gold)" }} />
                <span style={{ fontSize: "11px", fontFamily: "var(--font-body)", color: "var(--gold)", letterSpacing: "0.06em" }}>
                  Certificate Program
                </span>
              </div>
            </div>
          </div>

          {/* Course listing cards */}
          <div className="reveal flex flex-col gap-6 md:col-span-2">
            {courses.map((course) => (
              <div
                key={course.number}
                className="flex gap-6 p-7 group cursor-pointer sc-feat-item"
                style={{ border: "1px solid var(--hairline)", backgroundColor: "var(--ivory)" }}
              >
                <span
                  className="sc-display text-3xl flex-shrink-0"
                  style={{ color: "rgba(201,162,39,0.3)", fontWeight: 300, lineHeight: 1 }}
                >
                  {course.number}
                </span>
                <div className="flex-1 min-w-0">
                  <h4 className="sc-editorial mb-2" style={{ fontSize: "20px", color: "var(--ink)", fontStyle: "italic", fontWeight: 300, lineHeight: 1.25 }}>
                    {course.title}
                  </h4>
                  <p style={{ fontSize: "14px", lineHeight: 1.65, color: "var(--stone)", fontFamily: "var(--font-body)", fontWeight: 300 }}>
                    {course.desc}
                  </p>
                  <div className="flex items-center gap-4 mt-4">
                    <span style={{ fontSize: "11px", fontFamily: "var(--font-body)", color: "var(--stone)", letterSpacing: "0.06em", textTransform: "uppercase" }}>
                      {course.duration}
                    </span>
                    <span style={{ fontSize: "11px", fontFamily: "var(--font-body)", color: "var(--stone)", letterSpacing: "0.06em", textTransform: "uppercase" }}>
                      {course.level}
                    </span>
                  </div>
                </div>
                <ChevronRight
                  className="w-4 h-4 flex-shrink-0 self-center transition-transform group-hover:translate-x-1"
                  style={{ color: "var(--stone)" }}
                />
              </div>
            ))}

            {/* Feature callout */}
            <div
              className="p-7 flex items-center justify-between gap-6"
              style={{ backgroundColor: "var(--charcoal)" }}
            >
              <div>
                <div className="sc-eyebrow mb-3" style={{ color: "var(--gold)" }}>Multi-Property</div>
                <p style={{ fontSize: "15px", fontFamily: "var(--font-body)", color: "rgba(243,237,224,0.75)", fontWeight: 300, lineHeight: 1.6 }}>
                  One training standard. Every property. Every hire.
                </p>
              </div>
              <Check className="w-8 h-8 flex-shrink-0" style={{ color: "var(--gold)" }} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────────────
   9. TESTIMONIALS — Two large editorial quotes
───────────────────────────────────────────────────────────────── */
function Testimonials() {
  const ref = useRef<HTMLElement>(null);
  useReveal(ref, ".reveal", { stagger: 0.1 });

  const quotes = [
    {
      quote: "Our team finally has one place to find answers, get recognized, and grow. Onboarding time dropped by half in the first quarter.",
      name: "Isabelle Moreau",
      role: "General Manager",
      property: "Aurelio Bay Resort",
      dark: true,
    },
    {
      quote: "The AI assistant handles the questions that used to interrupt every shift lead's day. Our floor managers get their time back — and our guests feel the difference.",
      name: "Priya Nair",
      role: "Operations Director",
      property: "Solène Collection",
      dark: false,
    },
  ];

  return (
    <section ref={ref} id="testimonials" className="py-0 overflow-hidden" style={{ backgroundColor: "var(--ivory)" }}>
      <div className="grid grid-cols-1 lg:grid-cols-2">
        {quotes.map((t) => (
          <div
            key={t.name}
            className="reveal px-10 md:px-16 lg:px-16 py-24 md:py-32 flex flex-col gap-8"
            style={{
              backgroundColor: t.dark ? "var(--charcoal)" : "var(--white)",
              borderTop: "1px solid var(--hairline)",
            }}
          >
            {/* Large open quote */}
            <div
              className="sc-display leading-none select-none"
              style={{ fontSize: "120px", color: t.dark ? "rgba(201,162,39,0.12)" : "rgba(201,162,39,0.12)", lineHeight: 0.8, marginBottom: "-8px" }}
              aria-hidden="true"
            >
              &ldquo;
            </div>

            {/* Quote text */}
            <blockquote
              className="sc-editorial leading-[1.3]"
              style={{
                fontSize: "clamp(20px, 2.5vw, 28px)",
                color: t.dark ? "rgba(243,237,224,0.88)" : "var(--ink)",
                fontStyle: "italic",
                fontWeight: 300,
                maxWidth: "520px",
              }}
            >
              {t.quote}
            </blockquote>

            {/* Attribution */}
            <div className="flex flex-col gap-1 pt-6" style={{ borderTop: `1px solid ${t.dark ? "rgba(255,255,255,0.08)" : "var(--hairline)"}` }}>
              <div style={{ fontSize: "14px", fontWeight: 500, color: t.dark ? "rgba(243,237,224,0.75)" : "var(--ink)", fontFamily: "var(--font-body)" }}>
                {t.name}
              </div>
              <div style={{ fontSize: "12px", color: t.dark ? "rgba(243,237,224,0.4)" : "var(--stone)", fontFamily: "var(--font-body)", letterSpacing: "0.04em" }}>
                {t.role} · {t.property}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Two more quotes — smaller, horizontal */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-0" style={{ borderTop: "1px solid var(--hairline)" }}>
        {[
          { quote: "We went from chasing training completion in spreadsheets to seeing it live — by property, by department.", name: "Marcus Webb", role: "HR Director, Kingsley Hotel Group" },
          { quote: "Consistency was our hardest problem across properties. Now every new hire gets the exact same standard, every time.", name: "Daniel Farrow", role: "Training Manager, Aurelio Bay Resort" },
        ].map((t, i) => (
          <div
            key={t.name}
            className="reveal px-10 md:px-16 py-16 flex flex-col gap-5"
            style={{
              borderRight: i === 0 ? "1px solid var(--hairline)" : "none",
              backgroundColor: "var(--ivory)",
            }}
          >
            <Quote className="w-5 h-5" style={{ color: "var(--gold)" }} aria-hidden="true" />
            <p className="sc-editorial" style={{ fontSize: "18px", color: "var(--ink)", fontStyle: "italic", fontWeight: 300, lineHeight: 1.5 }}>
              &ldquo;{t.quote}&rdquo;
            </p>
            <div>
              <div style={{ fontSize: "13px", fontWeight: 500, color: "var(--ink)", fontFamily: "var(--font-body)" }}>{t.name}</div>
              <div style={{ fontSize: "12px", color: "var(--stone)", fontFamily: "var(--font-body)", marginTop: "2px" }}>{t.role}</div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────────────
   10. SECURITY — Calm Architectural Grid
───────────────────────────────────────────────────────────────── */
function Security() {
  const ref = useRef<HTMLElement>(null);
  useReveal(ref, ".reveal", { stagger: 0.06 });

  const items = [
    { n: "01", label: "Role-Based Access Control", desc: "Every permission, precisely scoped." },
    { n: "02", label: "Private AI Deployment", desc: "Your data never leaves your environment." },
    { n: "03", label: "End-to-End Encryption", desc: "At rest and in transit, always." },
    { n: "04", label: "Complete Audit Logs", desc: "Every action, every user, every time." },
    { n: "05", label: "Secure Authentication", desc: "SSO, MFA, and enterprise-grade identity." },
    { n: "06", label: "Hotel Data Privacy", desc: "GDPR-ready. Property-isolated data." },
  ];

  return (
    <section ref={ref} id="security" className="py-28 md:py-40" style={{ backgroundColor: "var(--white)", borderTop: "1px solid var(--hairline)" }}>
      <div className="max-w-[1400px] mx-auto px-6 md:px-12 lg:px-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-14">
          {/* Copy */}
          <div className="lg:col-span-4">
            <span className="reveal sc-eyebrow mb-6 block" style={{ color: "var(--gold-deep)" }}>Security & Privacy</span>
            <h2
              className="reveal sc-display mb-6 leading-[1.15]"
              style={{ fontSize: "clamp(28px, 3.5vw, 44px)", color: "var(--ink)", fontStyle: "italic", fontWeight: 300 }}
            >
              Enterprise-grade. Hospitality-ready.
            </h2>
            <p className="reveal" style={{ fontSize: "16px", lineHeight: 1.72, color: "var(--stone)", fontFamily: "var(--font-body)", fontWeight: 300 }}>
              Story Connect is built to meet the exacting standards of the world's most prestigious hotel groups — from data isolation to enterprise identity management.
            </p>
          </div>

          {/* Numbered grid */}
          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-0">
            {items.map(({ n, label, desc }, i) => (
              <div
                key={n}
                className="reveal flex gap-5 p-7"
                style={{
                  borderTop: i < 2 ? "1px solid var(--hairline)" : "1px solid var(--hairline)",
                  borderRight: i % 2 === 0 ? "1px solid var(--hairline)" : "none",
                }}
              >
                <span
                  className="sc-display flex-shrink-0 mt-0.5"
                  style={{ fontSize: "20px", color: "rgba(201,162,39,0.3)", fontWeight: 300 }}
                >
                  {n}
                </span>
                <div>
                  <div style={{ fontSize: "14px", fontWeight: 500, color: "var(--ink)", fontFamily: "var(--font-body)", marginBottom: "4px" }}>
                    {label}
                  </div>
                  <div style={{ fontSize: "13px", color: "var(--stone)", fontFamily: "var(--font-body)", fontWeight: 300 }}>
                    {desc}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────────────
   11. CTA — Cinematic Hotel Scene
───────────────────────────────────────────────────────────────── */
function RequestDemo() {
  const goTo = useGoTo();
  const ref = useRef<HTMLElement>(null);
  const bgRef = useRef<HTMLDivElement>(null);
  useReveal(ref, ".reveal", { stagger: 0.12 });

  useEffect(() => {
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.to(bgRef.current, {
          yPercent: -10,
          ease: "none",
          scrollTrigger: { trigger: ref.current, start: "top bottom", end: "bottom top", scrub: 0.8 },
        });
      });
    }, ref);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={ref} className="relative py-44 md:py-60 overflow-hidden" style={{ backgroundColor: "var(--charcoal)" }}>
      {/* Background */}
      <div ref={bgRef} className="absolute inset-0" style={{ willChange: "transform" }}>
        <img src="/images/lobby-wide.jpg" alt="" aria-hidden="true" loading="lazy" className="w-full h-full object-cover" style={{ opacity: 0.35 }} />
      </div>
      <div className="absolute inset-0" style={{ background: "linear-gradient(to bottom, rgba(20,23,26,0.65), rgba(20,23,26,0.88))" }} />

      {/* Content */}
      <div className="max-w-[1400px] mx-auto px-6 md:px-12 lg:px-20 relative z-10">
        <div className="max-w-2xl">
          <span className="reveal sc-eyebrow mb-8 block" style={{ color: "var(--gold)" }}>
            Elevate Your Team
          </span>
          <h2
            className="reveal sc-display mb-8 leading-[1.1]"
            style={{ fontSize: "clamp(36px, 5.5vw, 72px)", color: "#FFFFFF", fontStyle: "italic", fontWeight: 300 }}
          >
            Ready to transform your hotel's story?
          </h2>
          <p className="reveal mb-12" style={{ fontSize: "18px", lineHeight: 1.72, color: "rgba(255,255,255,0.65)", fontFamily: "var(--font-body)", fontWeight: 300, maxWidth: "480px" }}>
            A private, personalized demonstration of the platform — at your schedule, for your property.
          </p>
          <div className="reveal flex flex-wrap items-center gap-6">
            <button
              onClick={() => goTo("/login")}
              className="px-10 py-5 transition-all group"
              style={{
                backgroundColor: "var(--gold)",
                color: "var(--gold-deep)",
                fontFamily: "var(--font-body)",
                fontSize: "13px",
                fontWeight: 600,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
              }}
              onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = "#D4AA2C"; }}
              onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = "var(--gold)"; }}
            >
              Request a Demo
            </button>
            <p style={{ fontSize: "14px", color: "rgba(255,255,255,0.4)", fontFamily: "var(--font-body)", fontWeight: 300, fontStyle: "italic" }}>
              No commitment. On your terms.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────────────
   12. FOOTER — Minimal architecture
───────────────────────────────────────────────────────────────── */
function Footer() {
  const goTo = useGoTo();

  return (
    <footer className="pt-20 pb-10" style={{ backgroundColor: "var(--ivory)", borderTop: "1px solid var(--hairline)" }}>
      <div className="max-w-[1400px] mx-auto px-6 md:px-12 lg:px-20">
        {/* Top row */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-12 mb-16">
          {/* Brand */}
          <div className="md:col-span-5">
            <div
              className="sc-display text-2xl mb-4"
              style={{ color: "var(--gold-deep)", fontStyle: "italic", fontWeight: 300 }}
            >
              Story Connect
            </div>
            <p
              className="mb-8"
              style={{ fontSize: "15px", lineHeight: 1.72, color: "var(--stone)", fontFamily: "var(--font-body)", fontWeight: 300, maxWidth: "340px" }}
            >
              The platform for the world's most exceptional hotels. Communication, training, recognition, and AI — in one intelligent workspace.
            </p>
            <div className="flex gap-3">
              {[
                { Icon: Globe, label: "Website" },
                { Icon: Mail, label: "Contact" },
                { Icon: Share2, label: "Social" },
              ].map(({ Icon, label }, i) => (
                <a
                  key={i}
                  href="#"
                  aria-label={`Story Connect ${label}`}
                  className="w-10 h-10 flex items-center justify-center transition-colors"
                  style={{ border: "1px solid var(--hairline)", color: "var(--stone)" }}
                  onMouseEnter={(e) => { (e.currentTarget as HTMLAnchorElement).style.borderColor = "var(--gold)"; (e.currentTarget as HTMLAnchorElement).style.color = "var(--gold-deep)"; }}
                  onMouseLeave={(e) => { (e.currentTarget as HTMLAnchorElement).style.borderColor = "var(--hairline)"; (e.currentTarget as HTMLAnchorElement).style.color = "var(--stone)"; }}
                >
                  <Icon className="w-4 h-4" aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>

          {/* Platform links */}
          <div className="md:col-span-2">
            <h5 className="sc-eyebrow mb-6" style={{ color: "var(--ink)" }}>Platform</h5>
            <ul className="space-y-4">
              {["AI Assistant", "Analytics", "Recognition", "Training", "Security"].map((item) => (
                <li key={item}>
                  <a
                    href="#"
                    style={{ fontSize: "14px", color: "var(--stone)", fontFamily: "var(--font-body)", fontWeight: 300 }}
                    onMouseEnter={(e) => { (e.currentTarget as HTMLAnchorElement).style.color = "var(--ink)"; }}
                    onMouseLeave={(e) => { (e.currentTarget as HTMLAnchorElement).style.color = "var(--stone)"; }}
                  >
                    {item}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Company links */}
          <div className="md:col-span-2">
            <h5 className="sc-eyebrow mb-6" style={{ color: "var(--ink)" }}>Company</h5>
            <ul className="space-y-4">
              {["About Us", "Our Vision", "Careers", "Press"].map((item) => (
                <li key={item}>
                  <a
                    href="#"
                    style={{ fontSize: "14px", color: "var(--stone)", fontFamily: "var(--font-body)", fontWeight: 300 }}
                    onMouseEnter={(e) => { (e.currentTarget as HTMLAnchorElement).style.color = "var(--ink)"; }}
                    onMouseLeave={(e) => { (e.currentTarget as HTMLAnchorElement).style.color = "var(--stone)"; }}
                  >
                    {item}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Philosophy */}
          <div className="md:col-span-3">
            <h5 className="sc-eyebrow mb-6" style={{ color: "var(--ink)" }}>Our Belief</h5>
            <p style={{ fontSize: "15px", lineHeight: 1.72, color: "var(--stone)", fontFamily: "var(--font-body)", fontWeight: 300, fontStyle: "italic" }}>
              "The guest experience will never exceed the employee experience."
            </p>
            <button
              onClick={() => goTo("/login")}
              className="mt-8 px-7 py-3 transition-all"
              style={{
                border: "1px solid var(--gold-deep)",
                color: "var(--gold-deep)",
                backgroundColor: "transparent",
                fontFamily: "var(--font-body)",
                fontSize: "12px",
                fontWeight: 500,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
              }}
              onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = "var(--gold-deep)"; e.currentTarget.style.color = "#FFFFFF"; }}
              onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = "transparent"; e.currentTarget.style.color = "var(--gold-deep)"; }}
            >
              Request Demo
            </button>
          </div>
        </div>

        {/* Bottom row */}
        <div
          className="pt-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-4"
          style={{ borderTop: "1px solid var(--hairline)" }}
        >
          <div style={{ fontSize: "12px", color: "var(--stone)", fontFamily: "var(--font-body)", fontWeight: 300 }}>
            © 2026 Story Connect. The AI Employee Experience Platform for luxury hospitality.
          </div>
          <div className="flex gap-8">
            {["Privacy Policy", "Terms of Service", "Cookies"].map((item) => (
              <a
                key={item}
                href="#"
                style={{ fontSize: "12px", color: "var(--stone)", fontFamily: "var(--font-body)", fontWeight: 300 }}
                onMouseEnter={(e) => { (e.currentTarget as HTMLAnchorElement).style.color = "var(--ink)"; }}
                onMouseLeave={(e) => { (e.currentTarget as HTMLAnchorElement).style.color = "var(--stone)"; }}
              >
                {item}
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}

/* ─────────────────────────────────────────────────────────────────
   ROOT
───────────────────────────────────────────────────────────────── */
export default function LandingPage() {
  useLenis();

  return (
    <TransitionProvider>
      <div className="sc-root min-h-screen">
        <style dangerouslySetInnerHTML={{ __html: GLOBAL_STYLES }} />

        <LandingLoader />
        <Navbar />
        <Hero />
        <HospitalityTeams />
        <Manifesto />
        <Capabilities />
        <WorkforceModules />
        <DepartmentCollaboration />
        <Training />
        <AISection />
        <DashboardShowcase />
        <Security />
        <RequestDemo />
        <Footer />
      </div>
    </TransitionProvider>
  );
}
