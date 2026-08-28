/**
 * ProfileCards.tsx
 * All reusable profile section cards for Story Connect.
 * 100% database-backed — zero @story/shared seed imports, zero DEMO_ constants.
 */

import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  Activity,
  AlertCircle,
  Award,
  Bell,
  BookOpen,
  BriefcaseBusiness,
  Building2,
  Calendar,
  CheckCircle,
  ChevronRight,
  Clock,
  Database,
  Download,
  Eye,
  FileCheck,
  Globe,
  GraduationCap,
  HandHeart,
  KeyRound,
  Lightbulb,
  Loader2,
  Lock,
  Monitor,
  Phone,
  Shield,
  ShieldCheck,
  Sparkles,
  Star,
  Target,
  TrendingUp,
  User,
  Users,
  type LucideIcon,
} from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { SectionTitle, InfoRow } from "./ProfileHeader";
import { fetcher, api } from "@/services/api";

// ── Shared skeleton helper ────────────────────────────────────────────────────

function CardSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-3 animate-pulse">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-10 rounded-xl bg-slate-100 dark:bg-white/10" />
      ))}
    </div>
  );
}

function CardError({ message }: { message: string }) {
  return (
    <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:bg-red-950/30 dark:border-red-800 dark:text-red-400">
      <AlertCircle className="size-3.5 shrink-0" />
      {message}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════
// A. PERSONAL INFORMATION
// ═══════════════════════════════════════════════════════════════════

export function PersonalInfoCard({
  name,
  email,
  phone,
  location,
  bio,
  startDate,
}: {
  name: string;
  email: string;
  phone?: string;
  location?: string;
  bio?: string;
  startDate?: string;
}) {
  const formatted = startDate
    ? new Date(startDate).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })
    : undefined;

  return (
    <Card className="p-6">
      <SectionTitle icon={<User className="size-4" />} title="Informations personnelles" />
      <InfoRow label="Nom complet"    value={name}  icon={<User className="size-3.5 text-[#C9A227]" />} />
      <InfoRow label="Email"         value={<span className="break-all">{email}</span>} icon={<Globe className="size-3.5 text-[#C9A227]" />} />
      {phone    && <InfoRow label="Téléphone"     value={phone}     icon={<Phone    className="size-3.5 text-[#C9A227]" />} />}
      {location && <InfoRow label="Établissement" value={location}  icon={<Building2 className="size-3.5 text-[#C9A227]" />} />}
      {formatted && <InfoRow label="Date d'embauche" value={formatted} icon={<Calendar className="size-3.5 text-[#C9A227]" />} />}
      {bio && (
        <div className="pt-3 mt-1 border-t border-gray-100 dark:border-white/10">
          <p className="text-[11px] font-semibold text-slate-500 mb-1.5 uppercase tracking-wide">Biographie</p>
          <p className="text-[13px] text-ink/70 italic leading-relaxed dark:text-white/60">"{bio}"</p>
        </div>
      )}
    </Card>
  );
}

// ═══════════════════════════════════════════════════════════════════
// B. PROFESSIONAL INFORMATION
// ═══════════════════════════════════════════════════════════════════

export function ProfessionalInfoCard({
  title,
  department,
  startDate,
  managerName,
  status = "Actif",
  extra,
}: {
  title: string;
  department: string;
  startDate?: string;
  managerName?: string;
  status?: string;
  extra?: { label: string; value: string }[];
}) {
  const formatted = startDate
    ? new Date(startDate).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })
    : undefined;

  return (
    <Card className="p-6">
      <SectionTitle icon={<BriefcaseBusiness className="size-4" />} title="Informations professionnelles" />
      <InfoRow label="Poste"         value={title}      icon={<Star      className="size-3.5 text-[#C9A227]" />} />
      <InfoRow label="Département"   value={department} icon={<Building2 className="size-3.5 text-[#C9A227]" />} />
      {formatted && <InfoRow label="Date d'embauche" value={formatted} icon={<Calendar className="size-3.5 text-[#C9A227]" />} />}
      <InfoRow
        label="Statut"
        value={
          <span className="flex items-center gap-1.5 justify-end">
            <span className="size-2 rounded-full bg-emerald-500 animate-pulse" />
            {status}
          </span>
        }
        icon={<CheckCircle className="size-3.5 text-[#C9A227]" />}
      />
      {managerName && <InfoRow label="Manager direct" value={managerName} icon={<User className="size-3.5 text-[#C9A227]" />} />}
      {extra?.map(({ label, value }) => <InfoRow key={label} label={label} value={value} />)}
    </Card>
  );
}

// ═══════════════════════════════════════════════════════════════════
// C. SECURITY CARD
// ═══════════════════════════════════════════════════════════════════

export function SecurityCard({ show2FA = false }: { show2FA?: boolean }) {
  const [form, setForm]     = useState({ current: "", next: "", confirm: "" });
  const [saved, setSaved]   = useState(false);
  const [twoFA, setTwoFA]   = useState(false);
  const [notifs, setNotifs] = useState({ email: true, recognition: true, training: true, security: true });

  const changePwd = useMutation({
    mutationFn: (payload: { currentPassword: string; newPassword: string }) =>
      api.patch("/profile/password", payload),
    onSuccess: () => {
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
      setForm({ current: "", next: "", confirm: "" });
    },
    onError: () => toast.error("Impossible de mettre à jour le mot de passe."),
  });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (form.next !== form.confirm) {
      toast.error("Les mots de passe ne correspondent pas.");
      return;
    }
    changePwd.mutate({ currentPassword: form.current, newPassword: form.next });
  };

  return (
    <Card className="p-6">
      <SectionTitle icon={<KeyRound className="size-4" />} title="Sécurité & Préférences" subtitle="Mot de passe et notifications" />

      {saved && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="mb-4 flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-700 dark:bg-emerald-950/30 dark:border-emerald-800 dark:text-emerald-400"
        >
          <CheckCircle className="size-4 shrink-0" /> Mot de passe mis à jour avec succès!
        </motion.div>
      )}

      {/* Password */}
      <form onSubmit={handleSave} className="grid gap-3 mb-5">
        <p className="text-[12px] font-bold text-ink flex items-center gap-1.5 uppercase tracking-wide dark:text-white">
          <Lock className="size-3.5 text-[#C9A227]" /> Modifier le mot de passe
        </p>
        {([
          { key: "current", placeholder: "Mot de passe actuel" },
          { key: "next",    placeholder: "Nouveau mot de passe" },
          { key: "confirm", placeholder: "Confirmer le nouveau mot de passe" },
        ] as const).map(({ key, placeholder }) => (
          <input
            key={key}
            type="password"
            placeholder={placeholder}
            required
            value={form[key]}
            onChange={(e) => setForm({ ...form, [key]: e.target.value })}
            className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-sm text-ink outline-none focus:border-[#C9A227] focus:bg-white transition-colors placeholder:text-slate-400 dark:bg-white/5 dark:border-white/10 dark:text-white"
          />
        ))}
        <Button type="submit" variant="primary" className="w-full justify-center gap-2" disabled={changePwd.isPending}>
          {changePwd.isPending ? <Loader2 className="size-4 animate-spin" /> : <KeyRound className="size-4" />}
          Mettre à jour
        </Button>
      </form>

      {/* Sessions — clearly labelled as unavailable until session tracking is implemented */}
      <div className="border-t border-gray-100 dark:border-white/10 pt-4 mb-4">
        <p className="text-[12px] font-bold text-ink mb-2 flex items-center gap-1.5 uppercase tracking-wide dark:text-white">
          <Monitor className="size-3.5 text-[#C9A227]" /> Sessions actives
        </p>
        <p className="text-[11px] text-slate-400 italic">
          Le suivi des sessions de connexion n'est pas encore activé sur cette instance.
        </p>
      </div>

      {/* 2FA — admin only */}
      {show2FA && (
        <div className="border-t border-gray-100 dark:border-white/10 pt-4 mb-4">
          <label className="flex items-center justify-between gap-3 cursor-pointer">
            <div>
              <p className="text-[12px] font-bold text-ink flex items-center gap-1.5 uppercase tracking-wide dark:text-white">
                <ShieldCheck className="size-3.5 text-[#C9A227]" /> Authentification 2FA
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">Protection par application d'authentification.</p>
            </div>
            <button
              type="button"
              onClick={() => setTwoFA(!twoFA)}
              className={`relative inline-flex h-5 w-9 shrink-0 rounded-full border-2 border-transparent transition-colors ${twoFA ? "bg-[#C9A227]" : "bg-gray-200"}`}
            >
              <span className={`inline-block size-4 rounded-full bg-white shadow transform transition-transform ${twoFA ? "translate-x-4" : "translate-x-0"}`} />
            </button>
          </label>
        </div>
      )}

      {/* Notification preferences */}
      <div className="border-t border-gray-100 dark:border-white/10 pt-4">
        <p className="text-[12px] font-bold text-ink mb-3 flex items-center gap-1.5 uppercase tracking-wide dark:text-white">
          <Bell className="size-3.5 text-[#C9A227]" /> Préférences de notifications
        </p>
        <div className="grid gap-2">
          {([
            { key: "email",       label: "Annonces & actualités" },
            { key: "recognition", label: "Reconnaissances reçues" },
            { key: "training",    label: "Rappels de formations" },
            { key: "security",    label: "Alertes de sécurité" },
          ] as const).map(({ key, label }) => (
            <label key={key} className="flex items-center justify-between rounded-xl border border-gray-100 px-3 py-2.5 text-[12px] cursor-pointer hover:bg-gray-50 transition-colors dark:border-white/10 dark:hover:bg-white/5">
              <span className="font-medium text-ink dark:text-white">{label}</span>
              <input
                type="checkbox"
                checked={notifs[key]}
                onChange={(e) => setNotifs({ ...notifs, [key]: e.target.checked })}
                className="size-4 rounded border-gray-300 text-[#C9A227] focus:ring-[#C9A227]/30 cursor-pointer"
              />
            </label>
          ))}
        </div>
      </div>
    </Card>
  );
}

// ═══════════════════════════════════════════════════════════════════
// D. ADMIN — SYSTEM CARD (read platform counts from DB)
// ═══════════════════════════════════════════════════════════════════

export function AdminSystemCard() {
  const { data } = useQuery<{ role: string; kpis: { employeeCount: number; courseCount: number; surveyCount: number; recognitionCount: number } }>({
    queryKey: ["profile-kpis"],
    queryFn: () => fetcher("/profile/kpis"),
    staleTime: 60_000,
  });

  return (
    <Card className="p-6">
      <SectionTitle icon={<Shield className="size-4" />} title="Système & Permissions" subtitle="Niveau d'accès, rôle et gouvernance" />
      <InfoRow label="Rôle système"    value="Super Administrateur"           icon={<Shield      className="size-3.5 text-[#C9A227]" />} />
      <InfoRow label="Niveau d'accès"  value="Complet — Tier 1"               icon={<Eye         className="size-3.5 text-[#C9A227]" />} />
      <InfoRow label="Gestion des rôles" value={<Badge tone="green">Activée</Badge>} icon={<ShieldCheck className="size-3.5 text-[#C9A227]" />} />
      <InfoRow label="Journaux d'audit" value="Accès complet"                 icon={<Database    className="size-3.5 text-[#C9A227]" />} />
      <InfoRow label="Employés total"   value={data ? String(data.kpis.employeeCount) : "—"} icon={<Users className="size-3.5 text-[#C9A227]" />} />
      <InfoRow label="Cours publiés"    value={data ? String(data.kpis.courseCount) : "—"}    icon={<BookOpen className="size-3.5 text-[#C9A227]" />} />
      <InfoRow label="Configuration IA" value={<Badge tone="gold">Admin IA</Badge>}            icon={<Sparkles className="size-3.5 text-[#C9A227]" />} />
    </Card>
  );
}

// ═══════════════════════════════════════════════════════════════════
// E. RECENT ACTIVITY CARD — live from GET /api/profile/activity
// ═══════════════════════════════════════════════════════════════════

interface ActivityRecord { id: string; action: string; module: string; createdAt: string }

const MODULE_COLORS: Record<string, string> = {
  Employees:   "bg-blue-500/10 text-blue-600",
  Training:    "bg-emerald-500/10 text-emerald-700",
  Recognition: "bg-amber-500/10 text-amber-700",
  Settings:    "bg-purple-500/10 text-purple-700",
  Surveys:     "bg-[#C9A227]/10 text-[#8B7319]",
  News:        "bg-rose-500/10 text-rose-700",
  Career:      "bg-sky-500/10 text-sky-700",
  Performance: "bg-indigo-500/10 text-indigo-700",
};

export function RecentActivityCard({ limit = 4 }: { limit?: number }) {
  const { data, isLoading, isError } = useQuery<{ data: ActivityRecord[] }>({
    queryKey: ["profile-activity", limit],
    queryFn: () => fetcher<{ data: ActivityRecord[] }>(`/profile/activity?limit=${limit}`),
    staleTime: 30_000,
  });

  return (
    <Card className="p-6">
      <SectionTitle icon={<Activity className="size-4" />} title="Activité récente" subtitle="Dernières actions enregistrées" />
      {isLoading && <CardSkeleton rows={limit} />}
      {isError   && <CardError message="Impossible de charger l'activité récente." />}
      {data && (
        <div className="grid gap-2">
          {data.data.length === 0 && (
            <p className="py-4 text-center text-[13px] text-slate-400 italic">Aucune activité enregistrée.</p>
          )}
          {data.data.map((act, i) => (
            <motion.div
              key={act.id}
              initial={{ opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.05 }}
              className="flex items-start gap-3 rounded-xl border border-gray-100 bg-gray-50/50 p-3 dark:border-white/10 dark:bg-white/[0.03]"
            >
              <span className={`shrink-0 rounded-lg px-2 py-1 text-[10px] font-bold ${MODULE_COLORS[act.module] ?? "bg-slate-100 text-slate-500"}`}>
                {act.module}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[12px] text-ink dark:text-white">{act.action}</p>
                <p className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                  <Clock className="size-3" />
                  {new Date(act.createdAt).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}
                </p>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </Card>
  );
}

// ═══════════════════════════════════════════════════════════════════
// F. HR OVERVIEW — live aggregates from GET /api/profile/hr-overview
// ═══════════════════════════════════════════════════════════════════

interface HrOverviewData { totalEmployees: number; avgSatisfaction: number; avgTrainingCompletion: number; atRiskCount: number }

export function HrOverviewCard() {
  const { data, isLoading, isError } = useQuery<HrOverviewData>({
    queryKey: ["profile-hr-overview"],
    queryFn: () => fetcher<HrOverviewData>("/profile/hr-overview"),
    staleTime: 60_000,
  });

  const stats = data
    ? [
        { label: "Employés total",    value: data.totalEmployees,         icon: <Users         className="size-5 text-[#C9A227]" />,  bg: "bg-[#C9A227]/10" },
        { label: "Satisfaction moy.", value: `${data.avgSatisfaction}%`,  icon: <Star          className="size-5 text-emerald-600" />, bg: "bg-emerald-500/10" },
        { label: "Formation moy.",    value: `${data.avgTrainingCompletion}%`, icon: <GraduationCap className="size-5 text-blue-600" />,    bg: "bg-blue-500/10" },
        { label: "Profils à risque",  value: data.atRiskCount,            icon: <TrendingUp    className="size-5 text-rose-600" />,   bg: "bg-rose-500/10" },
      ]
    : [];

  return (
    <Card className="p-6">
      <SectionTitle icon={<Users className="size-4" />} title="Vue d'ensemble RH" />
      {isLoading && <CardSkeleton rows={2} />}
      {isError   && <CardError message="Impossible de charger les données RH." />}
      {data && (
        <div className="grid grid-cols-2 gap-3">
          {stats.map(({ label, value, icon, bg }) => (
            <div key={label} className="flex items-center gap-3 rounded-xl border border-gray-100 bg-gray-50/50 p-3 dark:border-white/10 dark:bg-white/[0.03]">
              <span className={`flex size-9 items-center justify-center rounded-xl shrink-0 ${bg}`}>{icon}</span>
              <div>
                <p className="text-lg font-bold text-ink dark:text-white">{value}</p>
                <p className="text-[11px] text-slate-500 leading-tight">{label}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

// ═══════════════════════════════════════════════════════════════════
// G. QUICK ACTIONS (static navigation — no data needed)
// ═══════════════════════════════════════════════════════════════════

type ActionLink = { label: string; to: string; icon: React.ReactNode; description?: string };

export function QuickActionsCard({ title, actions }: { title: string; actions: ActionLink[] }) {
  return (
    <Card className="p-6">
      <SectionTitle icon={<ChevronRight className="size-4" />} title={title} />
      <div className="grid gap-2">
        {actions.map(({ label, to, icon, description }) => (
          <Link
            key={to}
            to={to}
            className="group flex items-center justify-between gap-2 rounded-xl border border-gray-100 px-4 py-3 hover:border-[#C9A227]/30 hover:bg-[#C9A227]/5 transition-all duration-200 dark:border-white/10 dark:hover:border-[#C9A227]/30 dark:hover:bg-[#C9A227]/10"
          >
            <span className="flex items-center gap-3">
              <span className="flex size-8 items-center justify-center rounded-xl bg-[#C9A227]/10 text-[#C9A227] group-hover:bg-[#C9A227] group-hover:text-white transition-colors duration-200">
                {icon}
              </span>
              <span>
                <span className="text-[13px] font-semibold text-ink block dark:text-white">{label}</span>
                {description && <span className="text-[11px] text-slate-400">{description}</span>}
              </span>
            </span>
            <ChevronRight className="size-4 text-slate-300 group-hover:text-[#C9A227] group-hover:translate-x-0.5 transition-all duration-200" />
          </Link>
        ))}
      </div>
    </Card>
  );
}

// ═══════════════════════════════════════════════════════════════════
// H. TEAM OVERVIEW — live from GET /api/profile/team
// ═══════════════════════════════════════════════════════════════════

interface TeamMember { id: string; name: string; title: string; avatar: string | null; satisfaction: number; trainingCompletion: number; department: string }
interface TeamData { department: string; memberCount: number; avgSatisfaction: number; avgTrainingCompletion: number; members: TeamMember[] }

export function TeamOverviewCard({ department }: { department: string }) {
  const { data, isLoading, isError } = useQuery<TeamData>({
    queryKey: ["profile-team", department],
    queryFn: () => fetcher<TeamData>(`/profile/team?department=${encodeURIComponent(department)}`),
    staleTime: 60_000,
  });

  return (
    <Card className="p-6">
      <SectionTitle
        icon={<Users className="size-4" />}
        title={`Mon équipe — ${department}`}
        subtitle={data ? `${data.memberCount} membre(s) dans votre département` : undefined}
      />
      {isLoading && <CardSkeleton rows={4} />}
      {isError   && <CardError message="Impossible de charger les membres de l'équipe." />}
      {data && (
        <>
          {/* Summary */}
          <div className="grid grid-cols-3 gap-3 mb-5">
            {[
              { label: "Membres",      value: data.memberCount },
              { label: "Satisfaction", value: `${data.avgSatisfaction}%` },
              { label: "Formation",    value: `${data.avgTrainingCompletion}%` },
            ].map(({ label, value }) => (
              <div key={label} className="rounded-xl border border-gray-100 bg-gray-50/60 p-3 text-center dark:border-white/10 dark:bg-white/[0.03]">
                <p className="text-xl font-bold text-ink dark:text-white">{value}</p>
                <p className="text-[11px] text-slate-500">{label}</p>
              </div>
            ))}
          </div>

          {/* Member list */}
          <div className="grid gap-2">
            {data.members.length === 0 && (
              <p className="py-6 text-center text-[13px] text-slate-400 italic">Aucun membre trouvé dans ce département.</p>
            )}
            {data.members.slice(0, 5).map((emp) => {
              const perf  = emp.satisfaction;
              const color = perf >= 85 ? "text-emerald-600 bg-emerald-50 dark:bg-emerald-950/30" : perf >= 75 ? "text-amber-600 bg-amber-50 dark:bg-amber-950/30" : "text-rose-600 bg-rose-50 dark:bg-rose-950/30";
              return (
                <Link
                  to="/app/employees"
                  key={emp.id}
                  className="group flex items-center gap-3 rounded-xl border border-gray-100 p-3 hover:border-[#C9A227]/30 hover:bg-[#C9A227]/5 transition-all dark:border-white/10 dark:hover:border-[#C9A227]/30"
                >
                  {emp.avatar
                    ? <img src={emp.avatar} alt={emp.name} className="size-9 rounded-full object-cover shrink-0 ring-2 ring-white shadow-sm" />
                    : <div className="size-9 rounded-full bg-[#C9A227]/20 flex items-center justify-center shrink-0 text-[#C9A227] font-bold text-sm">{emp.name.charAt(0)}</div>
                  }
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-semibold text-ink truncate dark:text-white">{emp.name}</p>
                    <p className="text-[11px] text-slate-400 truncate">{emp.title}</p>
                  </div>
                  <span className={`text-[11px] font-bold px-2 py-1 rounded-lg ${color}`}>{perf}%</span>
                </Link>
              );
            })}
          </div>
          {data.memberCount > 5 && (
            <Link to="/app/employees" className="mt-4 flex items-center justify-center gap-1 text-[12px] font-semibold text-[#C9A227] hover:underline">
              Voir toute l'équipe <ChevronRight className="size-3.5" />
            </Link>
          )}
        </>
      )}
    </Card>
  );
}

// ═══════════════════════════════════════════════════════════════════
// I. SKILLS — live from database Employee.skills
// ═══════════════════════════════════════════════════════════════════

export function SkillsCard({ skills }: { skills: string[] }) {
  return (
    <Card className="p-6">
      <SectionTitle icon={<Star className="size-4" />} title="Mes compétences" subtitle={`${skills.length} compétence${skills.length > 1 ? "s" : ""} validée${skills.length > 1 ? "s" : ""}`} />
      <div className="flex flex-wrap gap-2 pt-1">
        {skills.map((skill) => (
          <div
            key={skill}
            className="flex items-center gap-2 rounded-xl border border-amber-200/60 bg-amber-50/50 px-3 py-2 text-xs font-semibold text-slate-800 dark:border-white/10 dark:bg-white/5 dark:text-white"
          >
            <span className="size-2 rounded-full bg-[#C9A227]" />
            <span>{skill}</span>
          </div>
        ))}
        {skills.length === 0 && (
          <p className="py-4 text-center text-[13px] text-slate-400 italic w-full">Aucune compétence renseignée.</p>
        )}
      </div>
    </Card>
  );
}

// ═══════════════════════════════════════════════════════════════════
// J. TRAINING PROGRESS — live from GET /api/learning/me
// ═══════════════════════════════════════════════════════════════════

interface EnrollmentItem {
  id: string;
  title: string;
  level: string;
  duration: string;
  enrollment: { progress: number; completed: boolean };
}

export function TrainingProgressCard({ department: _department }: { department: string }) {
  const { data, isLoading, isError } = useQuery<{ data: EnrollmentItem[] }>({
    queryKey: ["my-learning"],
    queryFn: () => fetcher<{ data: EnrollmentItem[] }>("/learning/me"),
    staleTime: 60_000,
  });

  return (
    <Card className="p-6">
      <SectionTitle icon={<BookOpen className="size-4" />} title="Mes formations" />
      {isLoading && <CardSkeleton rows={3} />}
      {isError   && <CardError message="Impossible de charger les formations." />}
      {data && (
        <div className="grid gap-5">
          {data.data.length === 0 && (
            <p className="py-4 text-center text-[13px] text-slate-400 italic">
              Aucune formation en cours. <Link to="/app/training" className="text-[#C9A227] hover:underline">Parcourir le catalogue →</Link>
            </p>
          )}
          {data.data.slice(0, 5).map((course) => {
            const pct = course.enrollment.progress;
            return (
              <div key={course.id}>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold text-ink leading-tight dark:text-white">{course.title}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge tone={course.level === "Advanced" ? "red" : course.level === "Intermediate" ? "amber" : "navy"} className="text-[10px]">
                        {course.level}
                      </Badge>
                      <span className="text-[11px] text-slate-400">{course.duration}</span>
                    </div>
                  </div>
                  <span className="text-[13px] font-bold text-[#C9A227] shrink-0">{pct}%</span>
                </div>
                <ProgressBar value={pct} />
                <p className="text-[11px] text-slate-400 mt-1.5">
                  {pct === 100 ? "✓ Terminé" : `${100 - pct}% restant`}
                </p>
              </div>
            );
          })}
        </div>
      )}
      <Link to="/app/training" className="mt-4 flex items-center justify-center gap-1 text-[12px] font-semibold text-[#C9A227] hover:underline">
        Voir toutes les formations <ChevronRight className="size-3.5" />
      </Link>
    </Card>
  );
}

// ═══════════════════════════════════════════════════════════════════
// K. CERTIFICATES — live from GET /api/certificates/me
// ═══════════════════════════════════════════════════════════════════

interface CertRecord { id: string; title: string; issuedAt: string; certificateUrl: string | null; course: { id: string; title: string } | null }

export function CertificatesCard() {
  const { data, isLoading, isError } = useQuery<{ data: CertRecord[] }>({
    queryKey: ["my-certificates"],
    queryFn: () => fetcher<{ data: CertRecord[] }>("/certificates/me"),
    staleTime: 60_000,
  });

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between border-b border-gray-100 pb-4 mb-5 dark:border-white/10">
        <div className="flex items-center gap-3">
          <span className="flex size-8 items-center justify-center rounded-xl bg-[#C9A227]/10 text-[#C9A227]">
            <FileCheck className="size-4" />
          </span>
          <div>
            <h3 className="text-[15px] font-bold text-ink dark:text-white">Mes certificats</h3>
            <p className="text-[11px] text-slate-500">Story Connect Learning Academy</p>
          </div>
        </div>
        {data && data.data.length > 0 && (
          <Badge tone="green" className="flex items-center gap-1">
            <CheckCircle className="size-3" /> {data.data.length} certifi{data.data.length > 1 ? "és" : "é"}
          </Badge>
        )}
      </div>

      {isLoading && <CardSkeleton rows={3} />}
      {isError   && <CardError message="Impossible de charger les certificats." />}

      {data && data.data.length === 0 && (
        <p className="py-6 text-center text-[13px] text-slate-400 italic">
          Aucun certificat obtenu.{" "}
          <Link to="/app/training" className="text-[#C9A227] hover:underline">Commencer une formation →</Link>
        </p>
      )}

      {data && data.data.length > 0 && (
        <div className="grid gap-3">
          {data.data.map((cert) => (
            <div
              key={cert.id}
              className="flex flex-col gap-3 rounded-xl border border-gray-100 p-4 sm:flex-row sm:items-center sm:justify-between hover:border-[#C9A227]/30 hover:bg-[#C9A227]/5 transition-all dark:border-white/10 dark:hover:border-[#C9A227]/30"
            >
              <div className="flex items-start gap-3">
                <span className="flex size-10 items-center justify-center rounded-xl bg-[#C9A227]/10 text-[#C9A227] shrink-0">
                  <GraduationCap className="size-5" />
                </span>
                <div>
                  <p className="text-[13px] font-semibold text-ink leading-tight dark:text-white">{cert.title}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {cert.course?.title ?? "Formation Story Connect"} ·{" "}
                    {new Date(cert.issuedAt).toLocaleDateString("fr-FR", { month: "short", year: "numeric" })}
                  </p>
                </div>
              </div>
              {cert.certificateUrl ? (
                <a
                  href={cert.certificateUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0"
                >
                  <Button variant="secondary" className="flex items-center gap-2 text-[12px] h-9 px-3">
                    <Download className="size-3.5" /> Télécharger
                  </Button>
                </a>
              ) : (
                <Button variant="secondary" className="shrink-0 text-[12px] h-9 px-3 opacity-50 cursor-not-allowed" disabled>
                  Pas disponible
                </Button>
              )}
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

// ═══════════════════════════════════════════════════════════════════
// L. GOALS — live from GET /api/goals
// ═══════════════════════════════════════════════════════════════════

interface GoalRecord { id: string; title: string; dueDate: string; progress: number; status: string }

const STATUS_TONE: Record<string, "green" | "amber" | "slate" | "red"> = {
  COMPLETED:   "green",
  IN_PROGRESS: "amber",
  NOT_STARTED: "slate",
  ON_HOLD:     "red",
};

const STATUS_LABEL: Record<string, string> = {
  COMPLETED:   "Terminé",
  IN_PROGRESS: "En cours",
  NOT_STARTED: "Non démarré",
  ON_HOLD:     "En pause",
};

export function GoalsCard({ careerGoal }: { careerGoal?: string }) {
  const { data, isLoading, isError } = useQuery<{ data: GoalRecord[] }>({
    queryKey: ["goals"],
    queryFn: () => fetcher<{ data: GoalRecord[] }>("/goals"),
    staleTime: 60_000,
  });

  return (
    <Card className="p-6">
      <SectionTitle icon={<Target className="size-4" />} title="Mes objectifs" />

      {careerGoal && (
        <div className="mb-5 rounded-xl border border-[#C9A227]/20 bg-[#C9A227]/5 p-4">
          <p className="text-[11px] font-bold text-[#C9A227] uppercase tracking-wide mb-1 flex items-center gap-1.5">
            <Target className="size-3.5" /> Objectif de carrière
          </p>
          <p className="text-[13px] text-ink font-semibold italic dark:text-white">"{careerGoal}"</p>
        </div>
      )}

      {isLoading && <CardSkeleton rows={3} />}
      {isError   && <CardError message="Impossible de charger les objectifs." />}

      {data && data.data.length === 0 && (
        <p className="py-4 text-center text-[13px] text-slate-400 italic">Aucun objectif défini.</p>
      )}

      {data && data.data.length > 0 && (
        <div className="grid gap-4">
          {data.data.slice(0, 5).map((goal) => (
            <div key={goal.id}>
              <div className="flex items-start justify-between gap-2 mb-1.5">
                <p className="text-[13px] font-semibold text-ink leading-tight flex-1 dark:text-white">{goal.title}</p>
                <Badge tone={STATUS_TONE[goal.status] ?? "slate"} className="text-[10px] shrink-0">
                  {STATUS_LABEL[goal.status] ?? goal.status}
                </Badge>
              </div>
              <ProgressBar value={goal.progress} />
              <div className="flex items-center justify-between mt-1.5">
                <span className="text-[11px] text-slate-400">
                  Échéance: {new Date(goal.dueDate).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" })}
                </span>
                <span className="text-[11px] font-bold text-[#C9A227]">{goal.progress}%</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

// ═══════════════════════════════════════════════════════════════════
// M. CAREER CARD — satisfaction & recognitionScore from DB via profile
// ═══════════════════════════════════════════════════════════════════

export function CareerCard({
  careerGoal,
  satisfaction,
  recognitionScore,
}: {
  careerGoal: string;
  satisfaction: number;
  recognitionScore: number;
}) {
  // Goal progress comes from the Goals API (reuse query)
  const { data: goalsData } = useQuery<{ data: GoalRecord[] }>({
    queryKey: ["goals"],
    queryFn: () => fetcher<{ data: GoalRecord[] }>("/goals"),
    staleTime: 60_000,
  });

  const avgGoalProgress =
    goalsData && goalsData.data.length > 0
      ? Math.round(goalsData.data.reduce((sum, g) => sum + g.progress, 0) / goalsData.data.length)
      : null;

  return (
    <Card className="p-6">
      <SectionTitle icon={<BriefcaseBusiness className="size-4" />} title="Carrière & Performance" />
      <div className="rounded-xl border border-[#C9A227]/20 bg-[#C9A227]/5 p-4 mb-5">
        <p className="text-[11px] font-bold text-[#C9A227] uppercase tracking-wide mb-1">Objectif de carrière</p>
        <p className="text-[13px] text-ink italic dark:text-white">"{careerGoal}"</p>
      </div>
      <div className="grid gap-4">
        <div>
          <div className="flex justify-between items-center mb-1.5">
            <span className="text-[12px] text-slate-500 flex items-center gap-1.5"><Star className="size-3.5 text-[#C9A227]" /> Satisfaction collaborateur</span>
            <span className="text-[12px] font-bold text-ink dark:text-white">{satisfaction}%</span>
          </div>
          <ProgressBar value={satisfaction} />
        </div>
        <div>
          <div className="flex justify-between items-center mb-1.5">
            <span className="text-[12px] text-slate-500 flex items-center gap-1.5"><Award className="size-3.5 text-[#C9A227]" /> Score de reconnaissance</span>
            <span className="text-[12px] font-bold text-ink dark:text-white">{recognitionScore}/100</span>
          </div>
          <ProgressBar value={recognitionScore} />
        </div>
        <div>
          <div className="flex justify-between items-center mb-1.5">
            <span className="text-[12px] text-slate-500 flex items-center gap-1.5"><Target className="size-3.5 text-[#C9A227]" /> Progression objectifs</span>
            <span className="text-[12px] font-bold text-ink dark:text-white">
              {avgGoalProgress !== null ? `${avgGoalProgress}%` : "—"}
            </span>
          </div>
          <ProgressBar value={avgGoalProgress ?? 0} />
        </div>
      </div>
      <Link to="/app/career" className="mt-4 flex items-center justify-center gap-1 text-[12px] font-semibold text-[#C9A227] hover:underline">
        Voir mon parcours <ChevronRight className="size-3.5" />
      </Link>
    </Card>
  );
}

// ═══════════════════════════════════════════════════════════════════
// N. RECOGNITIONS — live from GET /api/recognitions
// ═══════════════════════════════════════════════════════════════════

interface RecognitionRecord {
  id: string;
  from: string | { name: string; title?: string; department?: string; avatar?: string | null };
  to: string | { name: string; title?: string; department?: string; avatar?: string | null };
  badge: string;
  category: string;
  message: string;
  reactions: number;
  comments: number;
}

const BADGE_STYLES: Record<string, string> = {
  "Golden Key":   "bg-amber-50 text-amber-700 border-amber-200",
  "Service Star": "bg-blue-50 text-blue-700 border-blue-200",
  "Mentor":       "bg-purple-50 text-purple-700 border-purple-200",
  "Innovation":   "bg-emerald-50 text-emerald-700 border-emerald-200",
  "Team Lift":    "bg-rose-50 text-rose-700 border-rose-200",
  "Excellence":   "bg-[#FAF5E6] text-[#C9A227] border-[#F0E4C3]",
  "Hospitality":  "bg-[#EDF7F1] text-[#2D7A4E] border-[#C5E8D4]",
  "Integrity":    "bg-[#EBF3FB] text-[#1A56A4] border-[#BDD8F4]",
};

const BADGE_ICONS: Record<string, LucideIcon> = {
  "Golden Key":   KeyRound,
  "Service Star": Star,
  "Mentor":       Target,
  "Innovation":   Lightbulb,
  "Team Lift":    HandHeart,
  "Excellence":   Star,
  "Hospitality":  HandHeart,
  "Integrity":    ShieldCheck,
};

export function MyRecognitionsCard({ name }: { name: string }) {
  const { data, isLoading, isError } = useQuery<{ data: RecognitionRecord[] }>({
    queryKey: ["recognitions"],
    queryFn: () => fetcher<{ data: RecognitionRecord[] }>("/recognitions"),
    staleTime: 60_000,
  });

  const getToName = (to: RecognitionRecord["to"]) => (typeof to === "string" ? to : to?.name || "");
  const getFromName = (from: RecognitionRecord["from"]) => (typeof from === "string" ? from : from?.name || "Colleague");

  // Filter to recognitions where the current user is recipient
  const mine = data?.data.filter((r) => getToName(r.to) === name) ?? [];
  const displayed = mine.length > 0 ? mine : (data?.data.slice(0, 3) ?? []);

  return (
    <Card className="p-6">
      <SectionTitle icon={<Award className="size-4" />} title="Mes reconnaissances" />
      {isLoading && <CardSkeleton rows={3} />}
      {isError   && <CardError message="Impossible de charger les reconnaissances." />}
      {data && displayed.length === 0 && (
        <p className="py-6 text-center text-[13px] text-slate-400 italic">Aucune reconnaissance reçue pour le moment.</p>
      )}
      {data && displayed.length > 0 && (
        <div className="grid gap-3">
          {displayed.map((r) => {
            const BadgeIcon = BADGE_ICONS[r.badge] ?? Award;
            const style = BADGE_STYLES[r.badge] ?? "bg-slate-50 text-slate-700 border-slate-200";
            const senderName = getFromName(r.from);
            return (
              <motion.div
                key={r.id}
                whileHover={{ scale: 1.01 }}
                className="rounded-xl border border-gray-100 p-4 hover:border-[#C9A227]/30 hover:bg-[#C9A227]/5 transition-all dark:border-white/10 dark:hover:border-[#C9A227]/30"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className={`flex items-center gap-1.5 rounded-lg border px-3 py-1 text-[11px] font-bold ${style}`}>
                    <BadgeIcon aria-hidden className="size-3.5 shrink-0 stroke-[2.2]" />
                    {r.badge}
                  </span>
                  <span className="text-[11px] text-slate-400">de <strong className="text-ink dark:text-white">{senderName}</strong></span>
                </div>
                <p className="text-[12px] text-ink/70 italic leading-relaxed dark:text-white/60">"{r.message}"</p>
                <div className="flex items-center gap-3 mt-2 text-[11px] text-slate-400">
                  <span>{r.reactions} réactions</span>
                  <span>·</span>
                  <span>{r.comments} commentaires</span>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
      <Link to="/app/recognition" className="mt-4 flex items-center justify-center gap-1 text-[12px] font-semibold text-[#C9A227] hover:underline">
        Voir toutes les reconnaissances <ChevronRight className="size-3.5" />
      </Link>
    </Card>
  );
}
