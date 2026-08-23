import { createContext, useContext, useRef, useState } from "react";
import { Link, type LinkProps, useNavigate } from "react-router-dom";

/**
 * Shared "leaving this page" transition: a charcoal-and-gold wipe
 * reveal plays before the route actually changes, so navigating
 * between the marketing site and the app (landing → login → app,
 * login ↔ register ↔ forgot-password, etc.) feels like one
 * continuous, deliberate experience instead of a hard page-swap.
 *
 * Deliberately framework-agnostic (plain CSS transition, no GSAP or
 * framer-motion dependency) so it drops into any route — the
 * GSAP-driven landing page and the framer-motion-driven auth pages
 * both use the exact same overlay.
 *
 * Usage:
 *   <TransitionProvider>
 *     ...page content...
 *   </TransitionProvider>
 *
 *   const goTo = useGoTo();
 *   <button onClick={() => goTo("/app")}>Continue</button>
 *
 *   // or, for a real <Link> (preserves right-click / open-in-new-tab):
 *   <TransitionLink to="/register">Create an account</TransitionLink>
 */

const GOLD = "#C9A227";
const CHARCOAL = "#14171A";
const TRANSITION_MS = 550;

type GoTo = (path: string) => void;

const TransitionContext = createContext<GoTo>(() => {});

export function useGoTo() {
  return useContext(TransitionContext);
}

export function TransitionProvider({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();
  const [active, setActive] = useState(false);
  const inFlight = useRef(false);

  const goTo: GoTo = (path) => {
    if (inFlight.current) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      navigate(path);
      return;
    }
    inFlight.current = true;
    setActive(true);
    window.setTimeout(() => navigate(path), TRANSITION_MS);
  };

  return (
    <TransitionContext.Provider value={goTo}>
      {children}
      <div
        aria-hidden="true"
        className="fixed inset-0 z-[100] flex items-center justify-center pointer-events-none"
        style={{
          backgroundColor: CHARCOAL,
          clipPath: active ? "inset(0% 0% 0% 0%)" : "inset(100% 0% 0% 0%)",
          transition: `clip-path ${TRANSITION_MS}ms cubic-bezier(0.65,0,0.35,1)`,
        }}
      >
        <span className="text-xl font-medium" style={{ color: GOLD, fontFamily: "'Fraunces', Georgia, serif" }}>
          Story Connect
        </span>
      </div>
    </TransitionContext.Provider>
  );
}

/** Drop-in replacement for react-router's <Link> that plays the wipe
 *  before navigating. Keeps normal <Link> semantics (real href, so
 *  middle-click / cmd-click / "open in new tab" still work — the
 *  wipe only intercepts a plain left click). */
export function TransitionLink({ to, onClick, ...props }: LinkProps) {
  const goTo = useGoTo();
  return (
    <Link
      to={to}
      onClick={(e) => {
        // Let modified clicks (new tab, new window, middle-click) behave normally
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
          onClick?.(e);
          return;
        }
        e.preventDefault();
        onClick?.(e);
        goTo(typeof to === "string" ? to : `${to.pathname ?? ""}${to.search ?? ""}${to.hash ?? ""}`);
      }}
      {...props}
    />
  );
}
