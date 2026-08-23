import { useState, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Award,
  Bell,
  BookOpen,
  Bot,
  BriefcaseBusiness,
  ChartBar,
  GraduationCap,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  Newspaper,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sun,
  Moon,
  Users,
  Crown,
  CheckCircle2,
  Building2,
  User,
  Shield,
  TrendingUp,
  Library,
} from "lucide-react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";
import { cn } from "@/utils/cn";
import { AiAssistantModal } from "@/components/ai/AiAssistantModal";
import { GlobalSearchModal } from "@/components/search/GlobalSearchModal";
import { AiModalProvider, useAiModal } from "@/contexts/AiModalContext";

/* ─── Nav structure ────────────────────────────────────────────── */
const navItems = [
  { label: "Dashboard",    to: "/app",              icon: LayoutDashboard,  exact: true },
  { label: "Directory",    to: "/app/employees",    icon: Users },
  { label: "News",         to: "/app/news",         icon: Newspaper },
  { label: "Recognition",  to: "/app/recognition",  icon: Award },
  { label: "Training",     to: "/app/training",     icon: GraduationCap },
  { label: "Career",        to: "/app/career",        icon: BriefcaseBusiness },
  { label: "Performance",   to: "/app/performance",   icon: TrendingUp },
  { label: "AI Assistant",  to: "/app/ai-assistant",  icon: Bot },
  { label: "Knowledge",     to: "/app/knowledge",     icon: Library },
  { label: "Surveys",       to: "/app/surveys",       icon: BookOpen },
  { label: "Analytics",     to: "/app/analytics",     icon: ChartBar },
];

/* ─── Page search placeholders ─────────────────────────────────── */
function getSearchPlaceholder(pathname: string) {
  if (pathname.includes("/app/settings")) return "Search settings...";
  if (pathname.includes("/app/employees")) return "Search directory...";
  if (pathname.includes("/app/news")) return "Search feed...";
  if (pathname.includes("/app/analytics")) return "Search analytics...";
  if (pathname.includes("/app/career")) return "Search roles, mentors...";
  if (pathname.includes("/app/training")) return "Search courses...";
  return "Search...";
}

/* ─── Sidebar logo ─────────────────────────────────────────────── */
function SidebarLogo() {
  return (
    <div className="flex items-center gap-3 px-5 py-5 border-b border-black/[0.07] dark:border-white/[0.10]">
      <div className="w-8 h-8 rounded-full bg-[#C9A227] flex items-center justify-center shrink-0 shadow-[0_8px_20px_rgba(201,162,39,.28)]">
        <span className="text-[#201c10] font-semibold text-sm leading-none">S</span>
      </div>
      <div className="min-w-0">
        <p className="story-brand-name text-sm font-semibold tracking-[-0.03em] leading-tight">Story Connect</p>
        <p className="text-[10px] text-gray-400 dark:text-gray-500 leading-tight tracking-[0.12em] uppercase font-medium">Hospitality OS</p>
      </div>
    </div>
  );
}

/* ─── Nav link ─────────────────────────────────────────────────── */
function SideNavLink({ item, onClick }: { item: typeof navItems[0]; onClick?: () => void }) {
  const Icon = item.icon;
  return (
    <NavLink
      to={item.to}
      end={item.exact}
      onClick={onClick}
      className={({ isActive }) =>
        cn(
          "flex items-center gap-3 mx-3 px-3 py-2.5 rounded-xl text-sm transition-all duration-200 relative",
          "border-l-[3px]",
          isActive
            ? "border-l-0 bg-[rgba(201,162,39,0.10)] text-[#C9A227] font-semibold dark:text-[#e5be44]"
            : "border-l-0 text-gray-500 dark:text-gray-400 hover:bg-black/[0.045] dark:hover:bg-white/[0.08] hover:text-gray-800 dark:hover:text-white font-medium"
        )
      }
    >
      <Icon className="w-[18px] h-[18px] shrink-0" />
      <span>{item.label}</span>
    </NavLink>
  );
}

/* ─── User footer card ─────────────────────────────────────────── */
function SidebarUserCard({ user }: { user: { name: string; title?: string; avatar?: string; role: string } }) {
  const navigate = useNavigate();
  const { logout } = useAuth();
  return (
    <div className="border-t border-gray-100 p-3">
      <div className="w-full flex items-center gap-2.5 rounded-lg p-2 hover:bg-gray-50 transition-colors text-left">
        <div
          className="flex items-center gap-2.5 flex-1 min-w-0 cursor-pointer"
          onClick={() => navigate("/app/profile")}
        >
          <img
            src={user.avatar ?? `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=C9A227&color=fff`}
            alt={user.name}
            className="w-8 h-8 rounded-full object-cover shrink-0"
          />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-gray-900 truncate">{user.name}</p>
            <p className="text-[10px] text-gray-400 truncate">
              {user.role === "ADMINISTRATOR" ? "Super Admin" : user.role === "HR_MANAGER" ? "HR Manager" : user.role === "DEPARTMENT_MANAGER" ? "General Manager" : "Employee"}
            </p>
          </div>
        </div>
        <button
          className="p-1 text-gray-400 hover:text-gray-600 transition-colors"
          onClick={() => { logout(); navigate("/login"); }}
          aria-label="Sign out"
        >
          <LogOut className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

/* ─── Role-based Nav Item Filtering ────────────────────────────── */
function getRoleNavItems(role?: string) {
  switch (role) {
    case "ADMINISTRATOR":
      return [
        { label: "Dashboard",       to: "/app",              icon: LayoutDashboard, exact: true },
        { label: "Employees",       to: "/app/employees",    icon: Users },
        { label: "Departments",     to: "/app/departments",  icon: Layers },
        { label: "Users",           to: "/app/roles",        icon: ShieldCheck },
        { label: "Training",        to: "/app/training",     icon: GraduationCap },
        { label: "Surveys",         to: "/app/surveys",      icon: BookOpen },
        { label: "Recognition",     to: "/app/recognition",  icon: Award },
        { label: "AI Assistant",    to: "/app/ai-assistant", icon: Bot },
        { label: "Analytics",       to: "/app/analytics",    icon: ChartBar },
        { label: "Audit Logs",      to: "/app/audit-logs",   icon: ShieldAlert },
        { label: "Settings",        to: "/app/settings",     icon: Settings },
        { label: "Notifications",   to: "/app/notifications",icon: Bell },
      ];
    case "HR_MANAGER":
      return [
        { label: "Dashboard",       to: "/app",              icon: LayoutDashboard, exact: true },
        { label: "Employees",       to: "/app/employees",    icon: Users },
        { label: "Training",        to: "/app/training",     icon: GraduationCap },
        { label: "Recognition",     to: "/app/recognition",  icon: Award },
        { label: "Career",          to: "/app/career",       icon: BriefcaseBusiness },
        { label: "News",            to: "/app/news",         icon: Newspaper },
        { label: "Surveys",          to: "/app/surveys",       icon: BookOpen },
        { label: "Analytics",        to: "/app/analytics",    icon: ChartBar },
        { label: "AI Assistant",     to: "/app/ai-assistant", icon: Bot },
        { label: "Settings",        to: "/app/settings",     icon: Settings },
        { label: "Notifications",   to: "/app/notifications",icon: Bell },
      ];
    case "DEPARTMENT_MANAGER":
      return [
        { label: "Dashboard",       to: "/app",              icon: LayoutDashboard, exact: true },
        { label: "My Team",         to: "/app/employees",    icon: Users },
        { label: "Goals",           to: "/app/goals",        icon: CheckCircle2 },
        { label: "Training",        to: "/app/training",     icon: GraduationCap },
        { label: "Recognition",     to: "/app/recognition",  icon: Award },
        { label: "Career",          to: "/app/career",       icon: BriefcaseBusiness },
        { label: "News",            to: "/app/news",         icon: Newspaper },
        { label: "AI Assistant",     to: "/app/ai-assistant", icon: Bot },
        { label: "Notifications",   to: "/app/notifications",icon: Bell },
      ];
    case "EMPLOYEE":
    default:
      return [
        { label: "Dashboard",       to: "/app",              icon: LayoutDashboard, exact: true },
        { label: "My Profile",      to: "/app/profile",      icon: Users },
        { label: "My Trainings",    to: "/app/training",     icon: GraduationCap },
        { label: "Career",           to: "/app/career",       icon: BriefcaseBusiness },
        { label: "My Goals",        to: "/app/goals",        icon: CheckCircle2 },
        { label: "News",            to: "/app/news",         icon: Newspaper },
        { label: "Recognition",     to: "/app/recognition",  icon: Award },
        { label: "Surveys",          to: "/app/surveys",      icon: BookOpen },
        { label: "AI Assistant",     to: "/app/ai-assistant", icon: Bot },
        { label: "Notifications",   to: "/app/notifications",icon: Bell },
      ];
  }
}

/* ─── Sidebar content ──────────────────────────────────────────── */
function SidebarContent({ user, onNavigate }: { user: any; onNavigate?: () => void }) {
  const items = getRoleNavItems(user?.role);
  const showAdminSection = user?.role === "ADMINISTRATOR" || user?.role === "HR_MANAGER";

  return (
    <div className="flex flex-col h-full">
      <SidebarLogo />
      <nav className="flex-1 py-3 overflow-y-auto space-y-0.5">
        {items.map((item) => (
          <SideNavLink key={item.to + item.label} item={item} onClick={onNavigate} />
        ))}
      </nav>
      {user && <SidebarUserCard user={user} />}
    </div>
  );
}

/* ─── Top Header (Matching screenshot exactly) ─────────────────── */
function TopHeader({ onMenuClick, onSearchOpen, onAiOpen, user }: {
  onMenuClick: () => void;
  onSearchOpen: () => void;
  onAiOpen: () => void;
  user: any;
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const placeholder = getSearchPlaceholder(location.pathname);
  const { theme, toggleTheme } = useTheme();

  return (
    <header className="app-topbar sticky top-0 z-20 h-[72px] flex items-center px-6 md:px-10 justify-between gap-4 border-b">
      {/* Mobile menu trigger */}
      <button
        className="lg:hidden p-2 rounded-lg text-muted-foreground hover:bg-muted transition-colors"
        onClick={onMenuClick}
        aria-label="Open menu"
      >
        <Menu className="w-5 h-5" />
      </button>

      {/* Fully rounded luxury search pill */}
      <button
        onClick={onSearchOpen}
        className="flex items-center gap-3 w-full max-w-md h-10 bg-white/70 dark:bg-white/[0.06] hover:bg-white rounded-full px-5 text-sm text-stone-600 dark:text-stone-300 transition-all text-left border border-black/[0.08] dark:border-white/[0.10] hover:border-[#C9A227]/40 shadow-[0_5px_16px_rgba(33,30,24,.04)] group focus:outline-none focus:ring-2 focus:ring-[#C9A227]/20"
      >
        <Search className="w-4 h-4 shrink-0 text-[#C9A227] stroke-[1.75] group-hover:scale-105 transition-transform" />
        <span className="truncate text-stone-500 font-medium text-sm">{placeholder}</span>
      </button>

      {/* Right side controls */}
      <div className="flex items-center gap-4 ml-auto">
        {/* Dark Mode Toggle */}
        <button
          className="p-2 text-muted-foreground hover:text-foreground hover:bg-muted rounded-full transition-colors"
          onClick={toggleTheme}
          aria-label="Toggle dark mode"
          title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
        >
          {theme === "dark" ? <Sun className="w-4 h-4 text-gold" /> : <Moon className="w-4 h-4 text-slate-600" />}
        </button>

        {/* Notifications Bell */}
        <button
          className="p-2 text-muted-foreground hover:text-foreground hover:bg-muted rounded-full transition-colors relative"
          onClick={() => navigate("/app/notifications")}
          aria-label="Notifications"
        >
          <Bell className="w-4 h-4 stroke-[1.6]" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-gold animate-pulse" />
        </button>

        {/* Bot AI Icon */}
        <button
          className="p-1.5 text-slate-600 hover:text-slate-900 transition-colors rounded-lg"
          onClick={onAiOpen}
          aria-label="AI Assistant"
        >
          <Bot className="w-5 h-5 stroke-[1.6]" />
        </button>

        {/* Vertical Divider */}
        <div className="h-6 w-[1px] bg-[#d1c5af]/60" />

        {/* Instant Role Switcher Dropdown */}
        <div className="relative group">
          <button
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FAF5E6] border border-[#F0E4C3] text-xs font-bold text-[#8B7319] hover:bg-[#F5ECCF] transition-all shadow-2xs"
            title="Switch Dashboard Role"
          >
            <span className="flex items-center gap-1.5">
              {user?.role === "HR_MANAGER" ? (
                <><Crown className="w-3.5 h-3.5" /> HR Manager</>
              ) : user?.role === "DEPARTMENT_MANAGER" ? (
                <><Building2 className="w-3.5 h-3.5" /> Dept Manager</>
              ) : user?.role === "ADMINISTRATOR" ? (
                <><Shield className="w-3.5 h-3.5" /> Super Admin</>
              ) : (
                <><User className="w-3.5 h-3.5" /> Employee</>
              )}
            </span>
          </button>

          {/* Quick Dropdown Menu */}
          <div className="absolute right-0 top-full mt-1 hidden group-hover:flex flex-col w-48 bg-white border border-gray-200 rounded-xl shadow-lg p-1.5 z-50">
            <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 px-2.5 py-1">Switch Dashboard Role</p>
            <button
              onClick={() => {
                const hrUser = {
                  id: "emp-hr-01",
                  name: "Sophia Laurent",
                  email: "sophia.laurent@hotels-story.com",
                  role: "HR_MANAGER",
                  department: "People & Culture",
                  title: "Director of People & Culture",
                  avatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=256&q=80"
                };
                window.localStorage.setItem("story-user", JSON.stringify(hrUser));
                window.location.reload();
              }}
              className={cn(
                "flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-semibold text-left transition-colors",
                user?.role === "HR_MANAGER" ? "bg-[#FAF5E6] text-[#8B7319]" : "text-gray-700 hover:bg-gray-50"
              )}
            >
              <span className="flex items-center gap-1.5"><Crown className="w-3.5 h-3.5 text-[#C9A227]" /> HR Manager</span>
              {user?.role === "HR_MANAGER" && <span className="text-[10px] text-[#8B7319]">Active</span>}
            </button>

            <button
              onClick={() => {
                const deptManager = {
                  id: "emp-001",
                  name: "Redoine El Fakir",
                  email: "redoine.elfakir@hotels-story.com",
                  role: "DEPARTMENT_MANAGER",
                  department: "Rooms",
                  title: "Manager Room Service",
                  avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=256&q=80"
                };
                window.localStorage.setItem("story-user", JSON.stringify(deptManager));
                window.location.reload();
              }}
              className={cn(
                "flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-semibold text-left transition-colors",
                user?.role === "DEPARTMENT_MANAGER" ? "bg-[#FAF5E6] text-[#8B7319]" : "text-gray-700 hover:bg-gray-50"
              )}
            >
              <span className="flex items-center gap-1.5"><Building2 className="w-3.5 h-3.5 text-[#C9A227]" /> Dept Manager</span>
              {user?.role === "DEPARTMENT_MANAGER" && <span className="text-[10px] text-[#8B7319]">Active</span>}
            </button>

            <button
              onClick={() => {
                const empUser = {
                  id: "emp-003",
                  name: "Rehab Waaziz",
                  email: "rehab.waaziz@hotels-story.com",
                  role: "EMPLOYEE",
                  department: "Guest Relations",
                  title: "Front Desk Agent",
                  avatar: "https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=256&q=80"
                };
                window.localStorage.setItem("story-user", JSON.stringify(empUser));
                window.location.reload();
              }}
              className={cn(
                "flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-semibold text-left transition-colors",
                user?.role === "EMPLOYEE" ? "bg-[#FAF5E6] text-[#8B7319]" : "text-gray-700 hover:bg-gray-50"
              )}
            >
              <span className="flex items-center gap-1.5"><User className="w-3.5 h-3.5 text-[#C9A227]" /> Employee</span>
              {user?.role === "EMPLOYEE" && <span className="text-[10px] text-[#8B7319]">Active</span>}
            </button>

            <button
              onClick={() => {
                const adminUser = {
                  id: "emp-admin-01",
                  name: "Arthur Pendelton",
                  email: "arthur.pendelton@hotels-story.com",
                  role: "ADMINISTRATOR",
                  department: "Engineering",
                  title: "System Super Admin",
                  avatar: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=256&q=80"
                };
                window.localStorage.setItem("story-user", JSON.stringify(adminUser));
                window.location.reload();
              }}
              className={cn(
                "flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-semibold text-left transition-colors",
                user?.role === "ADMINISTRATOR" ? "bg-[#FAF5E6] text-[#8B7319]" : "text-gray-700 hover:bg-gray-50"
              )}
            >
              <span className="flex items-center gap-1.5"><Shield className="w-3.5 h-3.5 text-[#C9A227]" /> Super Admin</span>
              {user?.role === "ADMINISTRATOR" && <span className="text-[10px] text-[#8B7319]">Active</span>}
            </button>
          </div>
        </div>

        {/* Profile Avatar */}
        <div className="flex items-center gap-3">
          <button
            className="cursor-pointer transition-transform hover:scale-105"
            onClick={() => navigate("/app/profile")}
            aria-label="Profile"
          >
            <img
              src={
                user?.avatar ??
                "https://lh3.googleusercontent.com/aida-public/AB6AXuDHFO63igm7KcY_DRols7mHYIREeY0brYeYeAoaDyQ_1gHscIg_619mJXGhyiSrK8VlizlfzL791hA8e9SwF61OasMUSndK-w6br2kK1-TXGCKlkoYJhNF8YD-RJlj1O8OInqBjvwm0PkIVyjMKJvjQ1r4dSRSnWuQLayq5Neg_ZE7g0Vax7cmMR_9_rxTDeb0tFiwd_H5tFZwGiTkkjD7ps-KTOvdBDTq5cBNKcRiR54Szr2Mj89PAIjcClf1lt_oylc8Z4egh31gE"
              }
              alt={user?.name ?? "User Avatar"}
              className="w-9 h-9 rounded-full object-cover ring-2 ring-white border border-slate-200 shadow-2xs"
            />
          </button>
        </div>
      </div>
    </header>
  );
}

/* ─── Inner layout (needs context) ───────────────────────────── */
function AppLayoutInner() {
  const { user } = useAuth();
  const location = useLocation();
  const { isAiOpen, aiPrompt, openAi, closeAi } = useAiModal();
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  // Close mobile nav on route change
  useEffect(() => { setIsMobileOpen(false); }, [location.pathname]);

  // Cmd+K search shortcut
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setIsSearchOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  return (
    <div className="app-shell flex">
      {/* ── Desktop sidebar ── */}
      <aside className="app-sidebar hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 lg:w-[220px] border-r z-30">
        <SidebarContent user={user} />
      </aside>

      {/* ── Mobile sidebar overlay ── */}
      <AnimatePresence>
        {isMobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/40 backdrop-blur-xs"
              onClick={() => setIsMobileOpen(false)}
            />
            <motion.aside
              initial={{ x: -240 }}
              animate={{ x: 0 }}
              exit={{ x: -240 }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="app-sidebar absolute inset-y-0 left-0 w-[260px] border-r z-10 flex flex-col shadow-xl"
            >
              <SidebarContent user={user} onNavigate={() => setIsMobileOpen(false)} />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* ── Main content area ── */}
      <div className="flex-1 lg:pl-[220px] flex flex-col min-w-0">
        <TopHeader
          onMenuClick={() => setIsMobileOpen(true)}
          onSearchOpen={() => setIsSearchOpen(true)}
          onAiOpen={() => openAi()}
          user={user}
        />

        <main className="app-content flex-1 p-5 md:p-8 max-w-[1480px] w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Modals */}
      <AiAssistantModal
        isOpen={isAiOpen}
        onClose={closeAi}
        initialPrompt={aiPrompt}
      />
      <GlobalSearchModal isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />
    </div>
  );
}

/* ─── Root layout ──────────────────────────────────────────────── */
export function AppLayout() {
  return (
    <AiModalProvider>
      <AppLayoutInner />
    </AiModalProvider>
  );
}
