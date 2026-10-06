import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowDownRight, ArrowRight, Award, BarChart3, BookOpen, BriefcaseBusiness,
  Check, ChevronRight, CircleUserRound, Database, GraduationCap,
  HeartHandshake, LockKeyhole, Menu, MessageSquareText, Network, PanelTop,
  SearchCheck, ShieldCheck, Sparkles, Users, X,
} from "lucide-react";
import "./landing.css";

const features = [
  { icon: MessageSquareText, number: "01", title: "Communication", text: "Share company news, announcements and updates that keep hotel teams in the loop.", href: "/app/news", tag: "News & announcements" },
  { icon: Award, number: "02", title: "Recognition", text: "Celebrate colleagues, share appreciation and make great work visible across the team.", href: "/app/recognition", tag: "Recognition & points" },
  { icon: GraduationCap, number: "03", title: "Learning", text: "Bring courses, lessons, quizzes, progress and certificates into one learning space.", href: "/app/training", tag: "Training academy" },
  { icon: BriefcaseBusiness, number: "04", title: "Career development", text: "Connect goals, career paths, internal opportunities and performance conversations.", href: "/app/career", tag: "Career & performance" },
  { icon: HeartHandshake, number: "05", title: "Engagement", text: "Gather employee feedback with surveys and follow engagement through HR analytics.", href: "/app/surveys", tag: "Pulse & surveys" },
  { icon: Sparkles, number: "06", title: "Story AI", text: "Ask questions against indexed organizational knowledge, with answers informed by retrieved sources.", href: "/app/ai-assistant", tag: "AI knowledge assistant" },
];

const roles = [
  { icon: ShieldCheck, title: "Administrator", text: "Manage users, roles, departments, platform settings and audit activity.", view: "System oversight" },
  { icon: BarChart3, title: "HR Manager", text: "Work across employee experience, learning, surveys and people analytics.", view: "People & engagement" },
  { icon: Users, title: "Department Manager", text: "Support a department team with scoped information, goals and reviews.", view: "Department workspace" },
  { icon: CircleUserRound, title: "Employee", text: "Find team updates, recognition, learning, career tools and personal information.", view: "Personal workspace" },
];

const needs = ["Stay informed across shifts", "Recognize excellent service", "Find relevant training", "See a path to grow", "Share feedback safely", "Get help with company knowledge"];

function useReveal() {
  useEffect(() => {
    const nodes = document.querySelectorAll<HTMLElement>(".sc-reveal");
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
      nodes.forEach((node) => node.classList.add("is-visible"));
      return;
    }
    const observer = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    }), { threshold: 0.12 });
    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, []);
}

function Brand({ light = false }: { light?: boolean }) {
  return <Link to="/" className={`sc-brand${light ? " sc-brand-light" : ""}`} aria-label="Story Connect home"><span className="sc-brand-mark">S</span><span>story<span className="sc-brand-connect">connect</span><small>HOSPITALITY EXPERIENCE</small></span></Link>;
}

function Navbar() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    document.body.classList.toggle("sc-menu-open", open);
    return () => document.body.classList.remove("sc-menu-open");
  }, [open]);
  const items = [["Platform", "#platform"], ["Features", "#features"], ["Story AI", "#ai"], ["Security", "#security"], ["Technology", "#technology"]];
  return <header className="sc-header"><nav className="sc-nav sc-container" aria-label="Main navigation"><Brand /><div className="sc-nav-links">{items.map(([label, href]) => <a key={label} href={href}>{label}</a>)}</div><div className="sc-nav-actions"><Link className="sc-nav-signin" to="/login">Sign in</Link><Link className="sc-button sc-button-small" to="/app">Explore platform <ArrowRight size={15} /></Link></div><button className="sc-menu-toggle" onClick={() => setOpen(!open)} aria-label={open ? "Close navigation menu" : "Open navigation menu"} aria-expanded={open}>{open ? <X /> : <Menu />}</button></nav>{open && <div className="sc-mobile-nav">{items.map(([label, href]) => <a key={label} href={href} onClick={() => setOpen(false)}>{label}<ChevronRight size={16} /></a>)}<Link to="/login" onClick={() => setOpen(false)}>Sign in <ArrowRight size={16} /></Link><Link className="sc-button" to="/app" onClick={() => setOpen(false)}>Explore platform <ArrowRight size={16} /></Link></div>}</header>;
}

function ProductPreview() {
  return <div className="sc-product-window" aria-label="Illustrative Story Connect employee workspace preview">
    <div className="sc-window-bar"><div className="sc-window-dots"><i /><i /><i /></div><span>STORY CONNECT <b>·</b> EMPLOYEE EXPERIENCE</span><span className="sc-window-avatar">AM</span></div>
    <div className="sc-window-body"><aside className="sc-preview-sidebar"><div className="sc-preview-brand"><span className="sc-brand-mark">S</span><span>story connect<small>HOSPITALITY OS</small></span></div><div className="sc-preview-nav active"><PanelTop /> Overview</div><div className="sc-preview-nav"><MessageSquareText /> News</div><div className="sc-preview-nav"><Award /> Recognition</div><div className="sc-preview-nav"><BookOpen /> Training</div><div className="sc-preview-nav"><BriefcaseBusiness /> Career</div><div className="sc-preview-nav"><Sparkles /> Story AI</div><div className="sc-preview-sidebar-note">A workspace for the people behind every stay.</div></aside>
      <div className="sc-preview-main"><div className="sc-preview-top"><span>My workspace <span className="sc-preview-slash">/</span> Overview</span><span className="sc-preview-chip"><span /> Employee workspace</span></div><div className="sc-preview-welcome"><div><span className="sc-overline">YOUR HOTEL, ONE CONNECTED SPACE</span><h3>Good morning, Alex</h3><p>Here’s what’s happening across your employee experience.</p></div><span className="sc-preview-date">TUESDAY · MAY 21</span></div><div className="sc-preview-grid">
        <div className="sc-preview-card sc-preview-news"><div className="sc-preview-card-head"><span className="sc-mini-icon gold"><MessageSquareText /></span><span className="sc-preview-label">LATEST NEWS</span><ArrowRight /></div><b>A note from the team</b><p>Company news and announcements, together in one place.</p><div className="sc-preview-rule" /><span className="sc-preview-foot">News & announcements <ChevronRight /></span></div>
        <div className="sc-preview-card sc-preview-rec"><div className="sc-preview-card-head"><span className="sc-mini-icon rose"><Award /></span><span className="sc-preview-label">RECOGNITION</span></div><div className="sc-rec-quote">“Thank you for making every arrival feel personal.”</div><div className="sc-rec-by"><span className="sc-avatar-small">JL</span><span>Shared with the team<small>Recognition</small></span><HeartHandshake /></div></div>
        <div className="sc-preview-card sc-preview-learning"><div className="sc-preview-card-head"><span className="sc-mini-icon blue"><GraduationCap /></span><span className="sc-preview-label">LEARNING</span><ArrowRight /></div><b>Continue your development</b><p>Courses, lessons and progress in your learning space.</p><div className="sc-preview-progress"><span /></div><span className="sc-preview-foot">Open Learning Academy <ChevronRight /></span></div>
        <div className="sc-preview-card sc-preview-ai"><div className="sc-ai-mark"><Sparkles /></div><div><span className="sc-preview-label">STORY AI</span><b>Company knowledge, within reach.</b><span className="sc-ai-link">Ask a question <ArrowRight /></span></div></div>
      </div><div className="sc-preview-bottom"><span><span className="sc-status-dot" /> Your workspace is ready</span><span>Communication <i /> Recognition <i /> Learning <i /> Career</span></div></div>
    </div><div className="sc-preview-caption"><span className="sc-preview-caption-dot" /> Product preview <span>Illustrative interface</span></div>
  </div>;
}

function Hero() {
  return <section className="sc-hero"><div className="sc-hero-grid sc-container"><div className="sc-hero-copy"><div className="sc-eyebrow"><span /> EMPLOYEE EXPERIENCE · LUXURY HOSPITALITY</div><h1>The digital employee experience platform <em>for luxury hospitality.</em></h1><p className="sc-hero-lede">Story Connect brings communication, recognition, learning, career development and employee engagement together in one secure platform built for modern hotel teams.</p><div className="sc-hero-actions"><Link className="sc-button" to="/app">Explore the platform <ArrowRight size={17} /></Link><Link className="sc-button sc-button-outline" to="/login">Sign in <ArrowRight size={17} /></Link></div><div className="sc-hero-proof"><span><Check /> Four role-aware workspaces</span><span><Check /> Built for hotel teams</span></div></div><div className="sc-hero-visual"><div className="sc-visual-orbit sc-orbit-one" /><div className="sc-visual-orbit sc-orbit-two" /><ProductPreview /></div></div><a className="sc-scroll-cue" href="#platform">Discover the platform <ArrowDownRight size={15} /></a></section>;
}

function Challenge() {
  return <section className="sc-section sc-challenge" id="platform"><div className="sc-container sc-challenge-layout"><div className="sc-section-intro sc-reveal"><span className="sc-kicker">THE PEOPLE BEHIND THE EXPERIENCE</span><h2>A better employee experience starts with <em>connection.</em></h2><p>Hotel teams deliver exceptional guest experiences across roles, departments and shifts. The tools that support them should feel just as connected.</p><Link className="sc-text-link" to="/app">See the employee workspace <ArrowRight size={16} /></Link></div><div className="sc-needs-grid">{needs.map((need, i) => <div className="sc-need sc-reveal" key={need}><span>0{i + 1}</span><Check size={15} /><b>{need}</b></div>)}</div></div></section>;
}

function Features() {
  return <section className="sc-section sc-features" id="features"><div className="sc-container"><div className="sc-section-heading sc-reveal"><div><span className="sc-kicker">ONE CONNECTED PLATFORM</span><h2>Everything your hotel team needs, <em>in one place.</em></h2></div><p>Purpose-built modules work together across the employee journey, from the first update to the next career step.</p></div><div className="sc-feature-grid">{features.map(({ icon: Icon, number, title, text, href, tag }) => <Link className="sc-feature-card sc-reveal" to={href} key={number}><span className="sc-feature-number">{number}</span><span className="sc-feature-icon"><Icon /></span><h3>{title}</h3><p>{text}</p><span className="sc-feature-foot"><span>{tag}</span><ArrowRight size={16} /></span></Link>)}</div></div></section>;
}

function RoleShowcase() {
  return <section className="sc-section sc-roles" id="roles"><div className="sc-container"><div className="sc-roles-heading sc-reveal"><div><span className="sc-kicker sc-kicker-light">A WORKSPACE FOR EVERY ROLE</span><h2>One platform.<br /><em>Different perspectives.</em></h2></div><p>Each person arrives at a workspace shaped around their role, with access governed by the application’s existing permissions.</p></div><div className="sc-role-tabs">{roles.map(({ icon: Icon, title, text, view }, i) => <article className="sc-role-card sc-reveal" key={title}><div className="sc-role-head"><span className="sc-role-index">0{i + 1}</span><Icon /></div><span className="sc-role-view">{view}</span><h3>{title}</h3><p>{text}</p></article>)}</div><div className="sc-role-note"><LockKeyhole size={15} /> Dashboard and module access follows each role’s permissions.</div></div></section>;
}

function AiSection() {
  return <section className="sc-section sc-ai-section" id="ai"><div className="sc-container sc-ai-layout"><div className="sc-ai-copy sc-reveal"><span className="sc-kicker">A MORE USEFUL WAY TO FIND ANSWERS</span><h2>Meet <em>Story AI.</em></h2><h3>Role-aware assistance grounded in organizational knowledge.</h3><p>Story AI combines a language model with retrieval from indexed company knowledge. Its service applies user and role context, so answers can draw on information available to that person.</p><div className="sc-ai-pills"><span><Network /> Retrieval augmented</span><span><SearchCheck /> Indexed knowledge</span><span><ShieldCheck /> Role-aware access</span></div><Link className="sc-text-link" to="/app/ai-assistant">Explore Story AI <ArrowRight size={16} /></Link></div><div className="sc-chat-demo sc-reveal"><div className="sc-chat-top"><span className="sc-ai-mark"><Sparkles /></span><div><b>Story AI</b><small>Knowledge assistant · Product demonstration</small></div><span className="sc-chat-demo-label">DEMO</span></div><div className="sc-chat-content"><div className="sc-chat-question"><span>YOU</span><p>Where can I find the hotel's recognition policy?</p></div><div className="sc-chat-answer"><span><Sparkles size={14} /> STORY AI</span><p>I can help search the company knowledge available to you. Ask a question to see an answer grounded in indexed documents.</p><small>This is demonstration copy, not a hotel policy or a live response.</small></div></div><div className="sc-chat-input"><span>Ask about company knowledge…</span><span className="sc-chat-send"><ArrowRight size={16} /></span></div><div className="sc-chat-foot"><span><LockKeyhole /> Access follows role permissions</span><span>Illustrative example</span></div></div></div></section>;
}

function Journey() {
  const steps = [{ n: "01", icon: Users, title: "Connect", text: "Bring hotel teams into one employee experience platform." }, { n: "02", icon: MessageSquareText, title: "Engage", text: "Share communication, recognition and feedback." }, { n: "03", icon: GraduationCap, title: "Develop", text: "Support learning, goals and career development." }, { n: "04", icon: BarChart3, title: "Understand", text: "Use surveys and analytics to follow employee experience." }];
  return <section className="sc-section sc-journey"><div className="sc-container"><div className="sc-section-heading sc-reveal"><div><span className="sc-kicker">THE EMPLOYEE EXPERIENCE, CONNECTED</span><h2>From connection <em>to engagement.</em></h2></div><p>Bring everyday employee moments together, with tools for teams and the people who support them.</p></div><div className="sc-journey-grid">{steps.map(({ n, icon: Icon, title, text }) => <article className="sc-step sc-reveal" key={n}><div className="sc-step-top"><span>{n}</span><Icon /></div><h3>{title}</h3><p>{text}</p></article>)}</div></div></section>;
}

function SecurityTechnology() {
  const security = ["JWT-based authenticated access", "Role-based permissions", "Department-scoped manager access", "Audit log records for platform activity"];
  return <section className="sc-section sc-trust" id="security"><div className="sc-container sc-trust-grid"><div className="sc-trust-copy sc-reveal"><span className="sc-kicker sc-kicker-light">SECURITY & ARCHITECTURE</span><h2>Built with access control <em>at its core.</em></h2><p>Story Connect’s security capabilities are implemented in the application and backend authorization layer.</p><div className="sc-security-list">{security.map((item) => <div key={item}><Check size={16} />{item}</div>)}</div><span className="sc-security-caveat">Capabilities shown reflect the current project implementation.</span></div><div className="sc-stack-card sc-reveal" id="technology"><div className="sc-stack-heading"><span className="sc-kicker">CURRENT TECHNOLOGY</span><h3>Designed as a connected system.</h3><p>The stack below reflects technologies present in this project.</p></div><div className="sc-stack-flow"><div className="sc-stack-node"><span className="sc-stack-icon"><PanelTop /></span><span><b>Web application</b><small>React · TypeScript · Vite</small></span></div><ChevronRight className="sc-stack-arrow" /><div className="sc-stack-node"><span className="sc-stack-icon"><Network /></span><span><b>Application API</b><small>Node.js · Express · Prisma</small></span></div><ChevronRight className="sc-stack-arrow" /><div className="sc-stack-node"><span className="sc-stack-icon"><Database /></span><span><b>Data layer</b><small>PostgreSQL</small></span></div></div><div className="sc-stack-ai"><div className="sc-stack-ai-head"><span className="sc-ai-mark"><Sparkles /></span><span><b>AI knowledge service</b><small>FastAPI · Ollama · Mistral · ChromaDB</small></span></div><div className="sc-stack-ai-flow"><span>Question</span><i /><span>Knowledge retrieval</span><i /><span>Grounded response</span></div></div></div></div></section>;
}

function ClosingCta() {
  return <section className="sc-section sc-closing"><div className="sc-container sc-closing-inner sc-reveal"><div><span className="sc-kicker">STORY CONNECT</span><h2>Bring your hotel team <em>closer together.</em></h2><p>Explore the connected experience for communication, recognition, learning, career development and employee engagement.</p></div><div className="sc-closing-actions"><Link className="sc-button" to="/app">Explore Story Connect <ArrowRight size={16} /></Link><Link className="sc-closing-signin" to="/login">Sign in to your workspace <ArrowRight size={15} /></Link></div></div></section>;
}

function Footer() {
  const groups: { title: string; links: [string, string][] }[] = [
    { title: "Platform", links: [["Communication", "/app/news"], ["Recognition", "/app/recognition"], ["Learning", "/app/training"], ["Career", "/app/career"], ["Engagement", "/app/surveys"], ["Story AI", "/app/ai-assistant"]] },
    { title: "Product", links: [["Platform", "#platform"], ["Security", "#security"], ["Technology", "#technology"]] },
    { title: "Access", links: [["Sign in", "/login"], ["Explore platform", "/app"]] },
  ];
  return <footer className="sc-footer"><div className="sc-container"><div className="sc-footer-main"><div className="sc-footer-brand"><Brand light /><p>A connected employee experience for modern hotel teams.</p></div>{groups.map(({ title, links }) => <div className="sc-footer-group" key={title}><b>{title}</b>{links.map(([label, href]) => href.startsWith("#") ? <a key={label} href={href}>{label}</a> : <Link key={label} to={href}>{label}</Link>)}</div>)}</div><div className="sc-footer-bottom"><span>© {new Date().getFullYear()} Story Connect</span><span>Made for the people behind hospitality.</span></div></div></footer>;
}

export default function LandingPage() {
  useReveal();
  return <div className="sc-landing"><Navbar /><main><Hero /><Challenge /><Features /><RoleShowcase /><AiSection /><Journey /><SecurityTechnology /><ClosingCta /></main><Footer /></div>;
}
