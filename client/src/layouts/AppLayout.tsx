import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Award,
  BarChart3,
  Bell,
  BookOpen,
  BriefcaseBusiness,
  Building2,
  CircleHelp,
  Command,
  GraduationCap,
  Home,
  LogOut,
  Menu,
  Moon,
  Newspaper,
  Search,
  Settings,
  Sparkles,
  Sun,
  Users,
  X
} from "lucide-react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";
import { cn } from "@/utils/cn";

const navGroups = [
  {
    label: "Command",
    items: [
      { label: "Dashboard", to: "/app", icon: Home },
      { label: "Analytics", to: "/app/analytics", icon: BarChart3 },
      { label: "Notifications", to: "/app/notifications", icon: Bell }
    ]
  },
  {
    label: "Experience",
    items: [
      { label: "Employees", to: "/app/employees", icon: Users },
      { label: "News", to: "/app/news", icon: Newspaper },
      { label: "Recognition", to: "/app/recognition", icon: Award },
      { label: "Training", to: "/app/training", icon: GraduationCap },
      { label: "Career", to: "/app/career", icon: BriefcaseBusiness },
      { label: "Surveys", to: "/app/surveys", icon: BookOpen }
    ]
  },
  {
    label: "Admin",
    items: [
      { label: "Settings", to: "/app/settings", icon: Settings },
      { label: "Help", to: "/app/help", icon: CircleHelp }
    ]
  }
];

const mobilePrimaryItems = navGroups.flatMap((group) => group.items).slice(0, 5);

function currentPage(pathname: string) {
  const allItems = navGroups.flatMap((group) => group.items);
  const match = allItems
    .filter((item) => (item.to === "/app" ? pathname === "/app" : pathname.startsWith(item.to)))
    .sort((a, b) => b.to.length - a.to.length)[0];
  return match?.label ?? "Workspace";
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  let itemIndex = 0;

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="mb-5 rounded-[20px] border border-white/12 bg-white/[0.08] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,.08)]"
      >
        <div className="flex items-center gap-3">
          <motion.div
            whileHover={{ rotate: 8, scale: 1.06 }}
            transition={{ type: "spring", stiffness: 300, damping: 15 }}
            className="grid size-12 shrink-0 place-items-center rounded-2xl bg-gold text-white shadow-[0_16px_40px_rgba(201,168,76,.25)]"
          >
            <Sparkles className="size-5" />
          </motion.div>
          <div className="min-w-0">
            <p className="truncate text-base font-semibold text-gold">Story Connect</p>
            <p className="truncate text-xs font-medium" style={{ color: "rgba(255,255,255,0.8)" }}>Luxury hotel EX platform</p>
          </div>
        </div>
      </motion.div>

      <nav className="min-h-0 flex-1 space-y-5 overflow-y-auto pr-1 [scrollbar-width:thin] [scrollbar-color:rgba(201,168,76,.35)_transparent]">
        {navGroups.map((group) => (
          <div key={group.label}>
            <p className="mb-2 px-3 text-[11px] font-bold uppercase tracking-[0.18em]" style={{ color: "rgba(226,232,240,0.8)" }}>{group.label}</p>
            <div className="space-y-1">
              {group.items.map((item) => {
                const currentIndex = itemIndex++;
                return (
                  <motion.div
                    key={item.to}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.35, delay: currentIndex * 0.035, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <NavLink
                      to={item.to}
                      end={item.to === "/app"}
                      onClick={onNavigate}
                      className={({ isActive }) =>
                        cn(
                          "group relative flex h-12 items-center gap-3 overflow-hidden rounded-2xl px-3.5 text-sm font-semibold transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-gold/45",
                          isActive ? "text-navy" : ""
                        )
                      }
                      style={({ isActive }) => (isActive ? {} : { color: "rgba(255,255,255,0.85)" })}
                      onMouseEnter={(event) => {
                        const el = event.currentTarget as HTMLAnchorElement;
                        if (el.getAttribute("aria-current") !== "page") el.style.color = "#ffffff";
                      }}
                      onMouseLeave={(event) => {
                        const el = event.currentTarget as HTMLAnchorElement;
                        if (el.getAttribute("aria-current") !== "page") el.style.color = "rgba(255,255,255,0.85)";
                      }}
                    >
                      {({ isActive }) => (
                        <>
                          {/* animated hover wash — sits behind content, fades on hover only when not active */}
                          {!isActive && (
                            <span className="pointer-events-none absolute inset-0 -z-10 rounded-2xl bg-white/0 transition-colors duration-200 group-hover:bg-white/10" />
                          )}

                          {/* sliding active highlight — shared layoutId animates smoothly between items */}
                          {isActive && (
                            <motion.span
                              layoutId="active-nav-pill"
                              transition={{ type: "spring", stiffness: 380, damping: 32 }}
                              className="absolute inset-0 -z-10 rounded-2xl bg-gold shadow-[0_14px_36px_rgba(201,168,76,.28)] ring-1 ring-gold/40"
                            />
                          )}

                          <span
                            className={cn(
                              "grid size-8 shrink-0 place-items-center rounded-xl bg-white/10 transition-all duration-200 group-hover:bg-white/15 group-hover:scale-110",
                              isActive && "bg-white/15 text-navy ring-1 ring-gold/20 group-hover:bg-white/15 group-hover:text-navy"
                            )}
                            style={isActive ? undefined : { color: "rgba(255,255,255,0.8)" }}
                          >
                            <item.icon className="size-4" />
                          </span>

                          <span className="truncate" style={isActive ? undefined : { color: "rgba(255,255,255,0.85)" }}>
                            {item.label}
                          </span>
                        </>
                      )}
                    </NavLink>
                  </motion.div>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.15 }}
        className="mt-4 shrink-0 rounded-[20px] border border-white/12 bg-white/[0.08] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,.08)]"
      >
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-semibold text-white">Employee pulse</p>
          <span className="rounded-full bg-gold/18 px-2.5 py-1 text-xs font-bold text-gold">84%</span>
        </div>
        <p className="mt-1 text-xs font-medium leading-5" style={{ color: "rgba(203,213,225,0.8)" }}>Participation this month</p>
        <div className="mt-3 h-2 rounded-full bg-white/12">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: "84%" }}
            transition={{ duration: 0.9, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="h-2 rounded-full bg-gold shadow-[0_0_18px_rgba(201,168,76,.35)]"
          />
        </div>
      </motion.div>
    </>
  );
}

export function AppLayout() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState("");

  return (
    <div className="min-h-screen bg-[#f6f7f9] text-ink">
      <aside className="fixed left-4 top-4 z-30 hidden h-[calc(100vh-2rem)] w-[280px] flex-col rounded-[24px] border border-white/10 bg-[#101b31] p-4 shadow-[0_28px_90px_rgba(15,23,42,.28)] lg:flex">
        <SidebarContent />
      </aside>

      <AnimatePresence>
        {isMobileNavOpen ? (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.button
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="absolute inset-0 bg-navy/55 backdrop-blur-md"
              aria-label="Close navigation"
              onClick={() => setIsMobileNavOpen(false)}
            />
            <motion.aside
              initial={{ x: -24, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: -24, opacity: 0 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="absolute bottom-3 left-3 top-3 flex w-[min(22rem,calc(100vw-1.5rem))] flex-col rounded-[24px] border border-white/10 bg-[#101b31] p-4 shadow-[0_28px_90px_rgba(15,23,42,.38)]"
            >
              <button className="absolute right-4 top-4 grid size-9 place-items-center rounded-2xl border border-white/10 bg-white/10 text-white transition hover:bg-white/15" onClick={() => setIsMobileNavOpen(false)} aria-label="Close menu">
                <X className="size-4" />
              </button>
              <SidebarContent onNavigate={() => setIsMobileNavOpen(false)} />
            </motion.aside>
          </div>
        ) : null}
      </AnimatePresence>

      <div className="lg:pl-[312px]">
        <header className="sticky top-0 z-20 border-b border-black/[0.06] bg-[#f6f7f9]/85 px-4 py-4 backdrop-blur-3xl shadow-[0_10px_40px_rgba(15,23,42,.05)] sm:px-6 lg:px-8">
          <div className="mx-auto flex max-w-[1440px] items-center gap-3 lg:gap-4">
            <button className="grid size-11 place-items-center rounded-2xl border border-black/[0.06] bg-white text-slate-700 shadow-sm transition hover:-translate-y-0.5 lg:hidden" onClick={() => setIsMobileNavOpen(true)} aria-label="Open navigation">
              <Menu className="size-5" />
            </button>

            <div className="flex min-w-0 items-center gap-3 lg:min-w-[190px]">
              <div className="hidden size-10 place-items-center rounded-2xl border border-black/[0.06] bg-white text-gold shadow-sm sm:grid">
                <Building2 className="size-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <span className="hidden truncate sm:inline">The Azure Palace</span>
                  <span className="hidden sm:inline">/</span>
                  <AnimatePresence mode="wait">
                    <motion.span
                      key={currentPage(location.pathname)}
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 4 }}
                      transition={{ duration: 0.2 }}
                      className="font-medium text-ink"
                    >
                      {currentPage(location.pathname)}
                    </motion.span>
                  </AnimatePresence>
                </div>
                <p className="truncate text-sm font-semibold text-ink">{user?.title}</p>
              </div>
            </div>

            <label className="hidden h-11 flex-1 max-w-xl items-center gap-2 rounded-2xl border border-black/[0.06] bg-white px-4 shadow-[0_10px_30px_rgba(15,23,42,.06)] transition focus-within:shadow-[0_10px_30px_rgba(201,168,76,.18)] focus-within:ring-1 focus-within:ring-gold/40 md:flex">
              <Search className="size-4 text-slate-500" />
              <input className="w-full bg-transparent text-sm text-ink outline-none placeholder:text-slate-500" placeholder="Search employees, courses, news..." value={globalSearch} onChange={(event) => setGlobalSearch(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && globalSearch.trim()) navigate(`/app/employees?q=${encodeURIComponent(globalSearch.trim())}`); }} />
              <span className="inline-flex items-center gap-1 rounded-lg bg-[#f1f3f6] px-2 py-1 text-[11px] font-semibold text-slate-500">
                <Command className="size-3" />K
              </span>
            </label>

            <div className="ml-auto flex items-center gap-2">
              <motion.button
                whileTap={{ scale: 0.9, rotate: theme === "dark" ? -25 : 25 }}
                className="hidden size-11 place-items-center rounded-2xl border border-black/[0.06] bg-white text-slate-500 shadow-sm transition hover:-translate-y-0.5 hover:text-ink sm:grid"
                onClick={toggleTheme}
                aria-label="Toggle theme"
              >
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={theme}
                    initial={{ opacity: 0, rotate: -90, scale: 0.6 }}
                    animate={{ opacity: 1, rotate: 0, scale: 1 }}
                    exit={{ opacity: 0, rotate: 90, scale: 0.6 }}
                    transition={{ duration: 0.25 }}
                    className="grid place-items-center"
                  >
                    {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
                  </motion.span>
                </AnimatePresence>
              </motion.button>
              <button className="relative grid size-11 place-items-center rounded-2xl border border-black/[0.06] bg-white text-ink shadow-sm transition hover:-translate-y-0.5" aria-label="Open notifications" onClick={() => navigate("/app/notifications")}>
                <Bell className="size-4" />
                <span className="absolute right-2.5 top-2.5 grid size-2 place-items-center">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-gold opacity-75" />
                  <span className="relative size-2 rounded-full bg-gold ring-2 ring-white" />
                </span>
              </button>
              <button className="hidden h-11 items-center gap-3 rounded-2xl border border-black/[0.06] bg-white px-3 text-left shadow-sm transition hover:-translate-y-0.5 sm:flex" onClick={() => navigate("/app/profile")}>
                <img src={user?.avatar} alt="" className="size-8 rounded-full object-cover" />
                <span className="min-w-0 max-w-[118px]">
                  <span className="block truncate text-sm font-semibold text-ink">{user?.name}</span>
                  <span className="block truncate text-xs text-muted-foreground">{user?.department}</span>
                </span>
              </button>
              <Button
                variant="secondary"
                className="hidden h-11 whitespace-nowrap rounded-2xl bg-white transition hover:-translate-y-0.5 sm:inline-flex"
                onClick={() => {
                  logout();
                  navigate("/login");
                }}
              >
                <LogOut className="size-4" />
                <span className="hidden xl:inline">Sign out</span>
              </Button>
            </div>
          </div>
        </header>

        <motion.main
          key={location.pathname}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="px-4 pb-24 pt-6 sm:px-6 lg:px-8 lg:pb-6"
        >
          <Outlet />
        </motion.main>

        <nav className="fixed inset-x-3 bottom-3 z-40 grid grid-cols-5 rounded-[24px] border border-black/[0.06] bg-white/88 p-2 shadow-[0_18px_55px_rgba(15,23,42,.16)] backdrop-blur-3xl lg:hidden">
          {mobilePrimaryItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/app"}
              className={({ isActive }) =>
                cn(
                  "flex flex-col items-center justify-center gap-1 rounded-2xl px-2 py-2 text-[11px] font-semibold text-slate-500 transition-all duration-200 hover:text-slate-700 active:scale-95",
                  isActive && "bg-gold text-navy shadow-[0_10px_24px_rgba(201,168,76,.18)]"
                )
              }
            >
              <item.icon className="size-4" />
              <span className="max-w-full truncate">{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  );
}