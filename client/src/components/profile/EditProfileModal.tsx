import { useState } from "react";
import { createPortal } from "react-dom";
import { Camera, Lock, Shield, User, X, Check, Sparkles, Phone, MapPin, FileText } from "lucide-react";

type ProfileData = {
  name: string;
  phone: string;
  location: string;
  bio: string;
  avatar: string;
};

type EditProfileModalProps = {
  isOpen: boolean;
  onClose: () => void;
  initialData: ProfileData & {
    role: string;
    department: string;
    email: string;
  };
  onSave: (updated: ProfileData) => void;
};

export function EditProfileModal({ isOpen, onClose, initialData, onSave }: EditProfileModalProps) {
  const [formData, setFormData] = useState<ProfileData>({
    name: initialData.name || "",
    phone: initialData.phone || "+33 (0)6 12 34 56 78",
    location: initialData.location || "Hotel Story Le Carrousel",
    bio: initialData.bio || "Professionnel de l'hôtellerie de luxe engagé envers l'excellence du service.",
    avatar: initialData.avatar || "",
  });

  const [savedSuccess, setSavedSuccess] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
      onClose();
    }, 1200);
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/45 backdrop-blur-md p-4 animate-in fade-in duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-profile-modal-title"
    >
      <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-stone-200/90 overflow-hidden flex flex-col max-h-[90vh] transition-all">
        {/* Top Gold Accent Bar (matching GlobalSearchModal) */}
        <div className="h-1 bg-gradient-to-r from-[#C9A227] via-[#E5BE44] to-[#8B7319] shrink-0" />

        {/* Modal Header */}
        <div className="px-6 py-4 bg-[#FAF8F0] border-b border-stone-200/80 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-[#C9A227]/15 border border-[#C9A227]/30 flex items-center justify-center shrink-0">
              <User className="w-4 h-4 text-[#C9A227]" />
            </div>
            <div>
              <h2 id="edit-profile-modal-title" className="text-base sm:text-lg font-bold text-stone-900 leading-tight">
                Modifier le profil
              </h2>
              <p className="text-xs text-stone-500 mt-0.5 font-medium">
                Mettez à jour vos informations personnelles et coordonnées publiques.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-stone-400 hover:text-stone-800 hover:bg-stone-200/50 rounded-xl transition-all cursor-pointer"
            aria-label="Fermer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1 text-sm bg-white scrollbar-none">
          {savedSuccess ? (
            <div className="my-8 flex flex-col items-center justify-center gap-3 text-center">
              <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-600 shadow-2xs">
                <Check className="w-7 h-7" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-stone-900">Profil mis à jour avec succès!</h3>
                <p className="text-xs text-stone-500 mt-1 font-medium">
                  Vos modifications ont été enregistrées dans Story Connect.
                </p>
              </div>
            </div>
          ) : (
            <form id="edit-profile-form" onSubmit={handleSubmit} className="space-y-5">
              {/* Avatar Preview & URL */}
              <div className="flex flex-col sm:flex-row items-center gap-5 rounded-2xl border border-stone-200/80 bg-[#FAF8F0] p-4">
                <div className="relative shrink-0">
                  <img
                    src={formData.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&h=200&fit=crop&crop=faces"}
                    alt="Avatar preview"
                    className="w-20 h-20 rounded-2xl object-cover border-2 border-[#C9A227]/50 shadow-md"
                  />
                  <div className="absolute -bottom-1 -right-1 flex size-7 items-center justify-center rounded-full bg-[#C9A227] text-white shadow-md">
                    <Camera className="size-3.5" />
                  </div>
                </div>

                <div className="flex-1 w-full">
                  <label className="text-xs font-bold text-stone-800 block mb-1.5">
                    URL de la photo de profil (Avatar)
                  </label>
                  <input
                    type="url"
                    value={formData.avatar}
                    onChange={(e) => setFormData({ ...formData, avatar: e.target.value })}
                    placeholder="https://images.unsplash.com/..."
                    className="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-xs sm:text-sm text-stone-900 placeholder:text-stone-400 outline-none focus:border-[#C9A227] focus:ring-2 focus:ring-[#C9A227]/20 transition-all font-medium shadow-2xs"
                  />
                  <p className="text-[11px] text-stone-500 mt-1 font-medium">
                    Collez l'URL de votre photo ou image de profil professionnelle.
                  </p>
                </div>
              </div>

              {/* Editable Input Fields */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-bold text-stone-800 block mb-1.5 flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-[#C9A227]" /> Nom complet
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 outline-none focus:border-[#C9A227] focus:ring-2 focus:ring-[#C9A227]/20 transition-all font-semibold shadow-2xs"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-stone-800 block mb-1.5 flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-[#C9A227]" /> Téléphone
                  </label>
                  <input
                    type="text"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 outline-none focus:border-[#C9A227] focus:ring-2 focus:ring-[#C9A227]/20 transition-all font-semibold shadow-2xs"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="text-xs font-bold text-stone-800 block mb-1.5 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#C9A227]" /> Localisation / Établissement
                  </label>
                  <input
                    type="text"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    className="w-full rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 outline-none focus:border-[#C9A227] focus:ring-2 focus:ring-[#C9A227]/20 transition-all font-semibold shadow-2xs"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="text-xs font-bold text-stone-800 block mb-1.5 flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-[#C9A227]" /> Biographie professionnelle
                  </label>
                  <textarea
                    rows={3}
                    value={formData.bio}
                    onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                    className="w-full rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 outline-none focus:border-[#C9A227] focus:ring-2 focus:ring-[#C9A227]/20 transition-all font-medium shadow-2xs leading-relaxed"
                  />
                </div>
              </div>

              {/* Read-Only Protected RBAC Fields */}
              <div className="rounded-2xl border border-[#E8DAB5] bg-[#FAF5E6] p-4 shadow-2xs">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#8B7319] uppercase tracking-wider mb-2.5">
                  <Lock className="w-3.5 h-3.5 text-[#C9A227]" /> Champs protégés (Gérés par les règles RBAC / RH)
                </div>
                <div className="grid gap-3 sm:grid-cols-3 text-xs">
                  <div>
                    <span className="text-stone-500 block font-medium">Email</span>
                    <span className="font-bold text-stone-900 truncate block">{initialData.email}</span>
                  </div>
                  <div>
                    <span className="text-stone-500 block font-medium">Rôle</span>
                    <span className="font-bold text-stone-900 flex items-center gap-1">
                      <Shield className="w-3 h-3 text-[#C9A227]" /> {initialData.role}
                    </span>
                  </div>
                  <div>
                    <span className="text-stone-500 block font-medium">Département</span>
                    <span className="font-bold text-stone-900 truncate block">{initialData.department}</span>
                  </div>
                </div>
              </div>
            </form>
          )}
        </div>

        {/* Modal Footer */}
        {!savedSuccess && (
          <div className="px-6 py-4 bg-[#FAF8F0] border-t border-stone-200/80 flex items-center justify-end gap-3 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-stone-600 hover:bg-stone-200/60 font-semibold text-sm transition-all cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="submit"
              form="edit-profile-form"
              className="px-5 py-2.5 rounded-xl bg-[#C9A227] hover:bg-[#B8870E] text-white font-bold text-sm shadow-md shadow-[#C9A227]/20 hover:-translate-y-0.5 active:scale-95 transition-all cursor-pointer flex items-center gap-2"
            >
              <Sparkles className="w-4 h-4" /> Enregistrer les modifications
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
