/**
 * ProfilePage — RBAC-driven full-stack profile for Story Connect.
 * Connects to backend `/api/profile` endpoints with complete RBAC security.
 */

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertCircle,
  Award,
  BookOpen,
  BriefcaseBusiness,
  ChartBar,
  CheckCircle,
  Loader2,
  Newspaper,
  RefreshCw,
  Users,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { PageShell } from "@/components/ui/PageShell";
import { api } from "@/services/api";

import { ProfileHeader } from "@/components/profile/ProfileHeader";
import type { ProfileLocalData } from "@/components/profile/ProfileHeader";
import { ProfileKpiCards } from "@/components/profile/ProfileKpiCards";
import { EditProfileModal } from "@/components/profile/EditProfileModal";
import {
  AdminSystemCard,
  CareerCard,
  CertificatesCard,
  GoalsCard,
  HrOverviewCard,
  MyRecognitionsCard,
  PersonalInfoCard,
  ProfessionalInfoCard,
  QuickActionsCard,
  RecentActivityCard,
  SecurityCard,
  SkillsCard,
  TeamOverviewCard,
  TrainingProgressCard,
} from "@/components/profile/ProfileCards";

const ROLE_META: Record<string, { eyebrow: string; description: string }> = {
  ADMINISTRATOR: {
    eyebrow: "Administration Système",
    description: "Gérez votre accès système, permissions, sécurité du compte et activité plateforme.",
  },
  HR_MANAGER: {
    eyebrow: "Responsable Ressources Humaines",
    description: "Votre profil RH — informations personnelles, vue d'ensemble équipe et accès rapide aux modules de gestion.",
  },
  DEPARTMENT_MANAGER: {
    eyebrow: "Chef de Département",
    description: "Gérez votre profil, suivez les performances de votre équipe et pilotez les objectifs département.",
  },
  EMPLOYEE: {
    eyebrow: "Espace Employé",
    description: "Votre espace personnel Story Connect — formations, compétences, reconnaissances et parcours de carrière.",
  },
};

const HR_ACTIONS = [
  { label: "Gérer les employés", to: "/app/employees", icon: <Users className="size-4" />, description: "Annuaire complet" },
  { label: "Formations", to: "/app/training", icon: <BookOpen className="size-4" />, description: "Modules & académie" },
  { label: "Sondages", to: "/app/surveys", icon: <CheckCircle className="size-4" />, description: "Participation & scores" },
  { label: "Reconnaissances", to: "/app/recognition", icon: <Award className="size-4" />, description: "Badges & kudos" },
  { label: "Analytics RH", to: "/app/analytics", icon: <ChartBar className="size-4" />, description: "Tableaux de bord" },
];

const MANAGER_ACTIONS = [
  { label: "Mon équipe", to: "/app/employees", icon: <Users className="size-4" />, description: "Annuaire département" },
  { label: "Reconnaissances", to: "/app/recognition", icon: <Award className="size-4" />, description: "Kudos & badges" },
  { label: "Formations", to: "/app/training", icon: <BookOpen className="size-4" />, description: "Modules en cours" },
  { label: "Actualités", to: "/app/news", icon: <Newspaper className="size-4" />, description: "Fil d'informations" },
  { label: "Carrières", to: "/app/career", icon: <BriefcaseBusiness className="size-4" />, description: "Parcours & mobilité" },
];

const EMPLOYEE_ACTIONS = [
  { label: "Mes formations", to: "/app/training", icon: <BookOpen className="size-4" />, description: "Modules & certificats" },
  { label: "Ma carrière", to: "/app/career", icon: <BriefcaseBusiness className="size-4" />, description: "Progression & objectifs" },
  { label: "Reconnaissances", to: "/app/recognition", icon: <Award className="size-4" />, description: "Mes badges" },
  { label: "Sondages", to: "/app/surveys", icon: <CheckCircle className="size-4" />, description: "Votre avis compte" },
  { label: "Actualités", to: "/app/news", icon: <Newspaper className="size-4" />, description: "Fil d'informations" },
];

export default function ProfilePage() {
  const { user } = useAuth();
  const [editOpen, setEditOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [profileData, setProfileData] = useState<ProfileLocalData>({
    name: user?.name ?? "",
    phone: "",
    location: "",
    bio: "",
    avatar: user?.avatar ?? "",
  });
  const [profile, setProfile] = useState<Profile | null>(null);

  // Fetch backend profile data from API
  const fetchProfile = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get("/profile");
      const emp = res.data?.profile as Profile | undefined;
      if (emp) {
        setProfile(emp);
        setProfileData({
          name: emp.name || user?.name || "",
          phone: emp.phone || "",
          location: emp.location || "",
          bio: emp.biography || "",
          avatar: emp.avatar || user?.avatar || "",
        });
      }
    } catch {
      setError("Impossible de charger votre profil. Réessayez.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, [user?.id]);

  // Handle saving profile changes to Backend API
  const handleSaveProfile = async (updated: ProfileLocalData) => {
    setProfileData((prev) => ({ ...prev, ...updated }));
    try {
      await api.patch("/profile", {
        name: updated.name,
        phone: updated.phone,
        location: updated.location,
        biography: updated.bio,
        avatar: updated.avatar,
      });
    } catch {
      setError("Impossible d’enregistrer les modifications du profil.");
    }
  };

  if (!user) return null;

  const role = user.role;
  const meta = ROLE_META[role] ?? { eyebrow: "Mon Profil", description: "" };
  const personalCard = (
    <PersonalInfoCard
      name={profileData.name}
      email={user.email}
      phone={profileData.phone}
      location={profileData.location}
      bio={profileData.bio}
      startDate={profile?.startDate}
    />
  );

  const professionalCard = (
    <ProfessionalInfoCard
      title={user.title}
      department={user.department}
      startDate={profile?.startDate}
      status={profile?.status}
    />
  );

  const securityCard = <SecurityCard />;

  return (
    <PageShell eyebrow={meta.eyebrow} title="Mon Profil" description={meta.description}>
      {/* Edit modal */}
      <EditProfileModal
        isOpen={editOpen}
        onClose={() => setEditOpen(false)}
        initialData={{
          ...profileData,
          email: user.email,
          role: meta.eyebrow,
          department: user.department,
        }}
        onSave={handleSaveProfile}
      />

      {/* Loading state indicator */}
      {loading && (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-hairline bg-white p-4 text-xs font-semibold text-gold shadow-sm">
          <Loader2 className="size-4 animate-spin text-gold" /> Syncing authenticated profile with API...
        </div>
      )}

      {/* Error state indicator */}
      {error && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-xs font-medium text-red-700">
          <div className="flex items-center gap-2">
            <AlertCircle className="size-4 shrink-0 text-red-600" />
            <span>{error}</span>
          </div>
          <button
            onClick={fetchProfile}
            className="flex items-center gap-1 font-bold text-red-800 hover:underline"
          >
            <RefreshCw className="size-3" /> Réessayer
          </button>
        </div>
      )}

      {/* Profile header */}
      <ProfileHeader
        user={{ ...user, avatar: profileData.avatar || user.avatar }}
        localData={profileData}
        onEdit={() => setEditOpen(true)}
      />

      {/* KPI cards */}
      <ProfileKpiCards user={user} />

      {/* ADMINISTRATOR */}
      {role === "ADMINISTRATOR" && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }} className="grid gap-6 lg:grid-cols-2">
          {personalCard}
          <AdminSystemCard />
          {professionalCard}
          <RecentActivityCard limit={4} />
          <div className="lg:col-span-2">{securityCard}</div>
        </motion.div>
      )}

      {/* HR MANAGER */}
      {role === "HR_MANAGER" && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }} className="grid gap-6 lg:grid-cols-2">
          {personalCard}
          {professionalCard}
          <HrOverviewCard />
          <QuickActionsCard title="Accès rapide RH" actions={HR_ACTIONS} />
          <RecentActivityCard limit={4} />
          <div className="lg:col-span-2">{securityCard}</div>
        </motion.div>
      )}

      {/* DEPARTMENT MANAGER */}
      {role === "DEPARTMENT_MANAGER" && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }} className="grid gap-6 lg:grid-cols-2">
          {personalCard}
          {professionalCard}
          <div className="lg:col-span-2">
            <TeamOverviewCard department={user.department} />
          </div>
          {profile && (
            <CareerCard
              careerGoal={profile.careerGoal ?? ""}
              satisfaction={profile.satisfaction}
              recognitionScore={profile.recognitionScore}
            />
          )}
          <QuickActionsCard title="Actions rapides" actions={MANAGER_ACTIONS} />
          <RecentActivityCard limit={3} />
          <div className="lg:col-span-2">{securityCard}</div>
        </motion.div>
      )}

      {/* EMPLOYEE */}
      {role === "EMPLOYEE" && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }} className="grid gap-6 lg:grid-cols-2">
          {personalCard}
          {professionalCard}

          {profile && (
            <>
              <SkillsCard skills={profile.skills} />
              <CareerCard
                careerGoal={profile.careerGoal ?? ""}
                satisfaction={profile.satisfaction}
                recognitionScore={profile.recognitionScore}
              />
              <TrainingProgressCard department={user.department} />
              <GoalsCard careerGoal={profile.careerGoal ?? undefined} />
              <div className="lg:col-span-2">
                <CertificatesCard />
              </div>
              <MyRecognitionsCard name={user.name} />
            </>
          )}

          <QuickActionsCard title="Mes sections" actions={EMPLOYEE_ACTIONS} />
          <div className="lg:col-span-2">{securityCard}</div>
        </motion.div>
      )}
    </PageShell>
  );
}

type Profile = {
  name: string;
  phone: string | null;
  location: string | null;
  biography: string | null;
  avatar: string | null;
  careerGoal: string | null;
  satisfaction: number;
  recognitionScore: number;
  skills: string[];
  startDate: string;
  status: string;
};
