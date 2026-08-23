import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { Camera, CheckCircle, Edit3, Mail, MapPin, Phone, Shield } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { cn } from "@/utils/cn";

const ROLE_META: Record<string, { label: string; tone: "gold" | "green" | "navy" | "amber" | "red" | "slate"; banner: string }> = {
  ADMINISTRATOR:      { label: "Administrateur",      tone: "red",   banner: "from-slate-900 via-slate-800 to-slate-900" },
  HR_MANAGER:         { label: "Responsable RH",      tone: "green", banner: "from-emerald-900 via-emerald-800 to-teal-900" },
  DEPARTMENT_MANAGER: { label: "Chef de Département", tone: "amber", banner: "from-amber-900 via-amber-800 to-orange-900" },
  EMPLOYEE:           { label: "Employé",             tone: "navy",  banner: "from-blue-900 via-blue-800 to-indigo-900" },
};

export type ProfileLocalData = {
  name: string;
  phone: string;
  location: string;
  bio: string;
  avatar: string;
};

type ProfileHeaderProps = {
  user: {
    name: string;
    avatar?: string | null;
    role: "ADMINISTRATOR" | "HR_MANAGER" | "DEPARTMENT_MANAGER" | "EMPLOYEE";
    title: string;
    department: string;
    email: string;
  };
  localData: ProfileLocalData;
  onEdit: () => void;
};

export function ProfileHeader({ user, localData, onEdit }: ProfileHeaderProps) {
  const meta = ROLE_META[user.role] ?? { label: user.role, tone: "slate" as const, banner: "from-slate-800 to-slate-900" };
  const avatarSrc = localData.avatar || user.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=C9A227&color=fff&size=256`;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      className="relative overflow-hidden rounded-[28px] border border-black/[0.06] bg-white shadow-[0_20px_60px_rgba(15,23,42,.09)]"
    >
      {/* Banner */}
      <div className={cn("h-28 w-full bg-gradient-to-r", meta.banner)}>
        <div className="absolute inset-0 h-28 bg-[url('https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1400&q=40')] bg-cover bg-center opacity-[0.08] mix-blend-overlay" />
        <div className="absolute right-0 top-0 h-28 w-64 bg-[radial-gradient(circle,rgba(201,162,39,.25),transparent_70%)]" />
      </div>

      {/* Content */}
      <div className="relative px-6 pb-6 md:px-8 md:pb-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between -mt-14">
          {/* Left: Avatar + Identity */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
            {/* Avatar */}
            <div className="relative w-fit shrink-0">
              <img
                src={avatarSrc}
                alt={user.name}
                className="size-[88px] rounded-2xl object-cover ring-4 ring-white shadow-xl"
              />
              <button
                onClick={onEdit}
                className="absolute -bottom-1.5 -right-1.5 flex size-7 items-center justify-center rounded-full bg-[#C9A227] text-white shadow-md hover:bg-[#b8870e] transition-colors"
                aria-label="Changer la photo"
                title="Changer la photo"
              >
                <Camera className="size-3.5" strokeWidth={2} />
              </button>
            </div>

            {/* Name / Title / Dept / Status */}
            <div className="pb-0.5">
              <div className="flex flex-wrap items-center gap-2 mb-1.5">
                <Badge tone={meta.tone} className="text-[11px] gap-1">
                  <Shield className="size-3" strokeWidth={2} />
                  {meta.label}
                </Badge>
              </div>
              <h1 className="text-xl font-bold text-ink leading-tight">{localData.name || user.name}</h1>
              <p className="text-sm text-slate-500 mt-0.5 font-medium">{user.title}</p>
              <p className="text-xs text-[#C9A227] font-semibold mt-0.5 uppercase tracking-wider">{user.department}</p>
            </div>
          </div>

          {/* Right: Edit button */}
          <Button
            variant="secondary"
            onClick={onEdit}
            className="flex items-center gap-2 self-start sm:self-auto sm:mb-0.5 shrink-0"
          >
            <Edit3 className="size-4" strokeWidth={2} /> Modifier le profil
          </Button>
        </div>

        {/* Quick contact strip */}
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1.5 border-t border-gray-100 pt-4">
          <InfoChip icon={<Mail className="size-3.5 text-[#C9A227]" />} label={user.email} />
          {localData.phone && <InfoChip icon={<Phone className="size-3.5 text-[#C9A227]" />} label={localData.phone} />}
          {localData.location && <InfoChip icon={<MapPin className="size-3.5 text-[#C9A227]" />} label={localData.location} />}
          {localData.bio && (
            <p className="w-full text-[13px] text-slate-500 italic leading-relaxed border-t border-gray-100 pt-3 mt-1">
              "{localData.bio}"
            </p>
          )}
        </div>
      </div>
    </motion.div>
  );
}

function InfoChip({ icon, label }: { icon: ReactNode; label: string }) {
  return (
    <span className="flex items-center gap-1.5 text-[13px] text-slate-500 font-medium">
      {icon} {label}
    </span>
  );
}

// Re-export for ProfilePage convenience
export function SectionTitle({
  icon,
  title,
  subtitle,
}: {
  icon: ReactNode;
  title: string;
  subtitle?: string;
}) {
  return (
    <div className="flex items-center gap-3 border-b border-gray-100 pb-4 mb-5">
      <span className="flex size-8 items-center justify-center rounded-xl bg-[#C9A227]/10 text-[#C9A227] shrink-0">
        {icon}
      </span>
      <div>
        <h3 className="text-[15px] font-bold text-ink">{title}</h3>
        {subtitle && <p className="text-[11px] text-slate-500 mt-0.5">{subtitle}</p>}
      </div>
    </div>
  );
}

export function InfoRow({
  label,
  value,
  icon,
}: {
  label: string;
  value: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-3 py-2.5 border-b border-gray-50 last:border-0">
      <span className="text-[12px] text-slate-500 flex items-center gap-1.5 shrink-0 min-w-[140px] font-medium">
        {icon} {label}
      </span>
      <span className="text-[13px] font-semibold text-ink text-right leading-snug">{value}</span>
    </div>
  );
}
