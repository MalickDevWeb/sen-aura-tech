/** État et actions du profil Pro : chargement, avatar, zones, enregistrement de la fiche Marketplace. */
import type React from "react";
import { getSession, sessionData } from "@/shared/shell";
import { useCallback, useEffect, useState } from "react";
import { uploadToCloudinary } from "@/services/api/cloudinary";
import { providerApi } from "@/services/api/endpoints/provider";
import { proProfileSchema, type ProProfileDTO } from "@/services/api/contract/domains/workspace";
import { useValidatedForm } from "@/shared/validation";
import { categoryOptions, useSystemConfig } from "@/config/system-config";
import { proErrorMessage } from "../../hooks/useProDashboard";

const localPhone = (p?: string) =>
  (p || "")
    .replace(/^\+?221\s*/, "")
    .replace(/\s+/g, " ")
    .trim();

export function useProProfileEditor(onSaved?: (profile: ProProfileDTO) => void) {
  const config = useSystemConfig();
  const user = getSession().user;

  const [profile, setProfile] = useState<ProProfileDTO | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [fullName, setFullName] = useState(user.fullName || "");
  const [category, setCategory] = useState<string>(config.categories.providers[0]?.label || "");
  const [region, setRegion] = useState(user.region || "Dakar");
  const [phone, setPhone] = useState(localPhone(user.phone));
  const [hourlyRate, setHourlyRate] = useState("");
  const [bio, setBio] = useState("");
  const [skills, setSkills] = useState<string[]>([]);
  const [zones, setZones] = useState<string[]>([]);
  const [available, setAvailable] = useState<boolean>(true);
  const [avatar, setAvatar] = useState(user.avatar || "");

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const form = useValidatedForm(proProfileSchema);
  const { errors, clearError } = form;

  /** Reprend dans le formulaire la fiche renvoyée par le serveur. */
  const applyProfile = useCallback((p: ProProfileDTO) => {
    setProfile(p);
    setFullName(p.fullName);
    if (p.category) setCategory(p.category);
    if (p.region) setRegion(p.region);
    if (p.phone) setPhone(localPhone(p.phone));
    setHourlyRate(p.hourlyRateFCFA ? String(p.hourlyRateFCFA) : "");
    setBio(p.bio);
    setSkills(p.skills);
    setZones(p.coverageAreas);
    setAvailable(p.isOnline);
    setAvatar(p.avatar);
  }, []);

  useEffect(() => {
    let cancelled = false;
    void providerApi.profile().then((res) => {
      if (cancelled) return;
      if (res.ok && res.data?.profile) applyProfile(res.data.profile);
      else setFeedback({ tone: "error", text: proErrorMessage(res, "Votre fiche n'a pas pu être chargée.") });
      setLoadingProfile(false);
    });
    return () => {
      cancelled = true;
    };
  }, [applyProfile]);

  // Note, avis et certification : gérés par la plateforme (jamais modifiables depuis ce formulaire).
  const certified = !!profile?.verified;
  const rating = profile?.rating ?? 0;
  const reviews = profile?.reviewsCount ?? 0;

  /** Garde la fiche publique de la session (Marketplace) alignée sur la réponse du serveur. */
  const syncLocalProvider = (p: ProProfileDTO) => {
    const idx = sessionData.providers.findIndex((x: any) => x.id === p.id);
    if (idx >= 0) sessionData.providers[idx] = { ...sessionData.providers[idx], ...p };
    else if (p.id) sessionData.providers.push(p);
  };

  const uploadAvatar = async (file?: File) => {
    if (!file) return;
    setUploading(true);
    setFeedback(null);
    try {
      const res = await uploadToCloudinary(file, "sen_aura_avatars", "image");
      if (!res?.secure_url) throw new Error(res?.message);
      setAvatar(res.secure_url);
      clearError("avatar");
    } catch (e: any) {
      setFeedback({ tone: "error", text: e?.message || "La photo n'a pas pu être envoyée." });
    } finally {
      setUploading(false);
    }
  };

  /** Zones : enregistrées immédiatement si la fiche existe, sinon avec la fiche. */
  const saveZones = async (next: string[]): Promise<string | null> => {
    if (!profile?.exists) {
      setZones(next);
      return null;
    }
    const res = await providerApi.updateProfile({ coverageAreas: next });
    if (!res.ok || !res.data?.profile)
      return (
        (res.data as any)?.fieldErrors?.coverageAreas ||
        proErrorMessage(res, "Les zones n'ont pas pu être enregistrées.")
      );
    setProfile(res.data.profile);
    setZones(res.data.profile.coverageAreas);
    syncLocalProvider(res.data.profile);
    return null;
  };

  const removeZone = async (zone: string) => {
    setFeedback(null);
    const err = await saveZones(zones.filter((z) => z !== zone));
    if (err) setFeedback({ tone: "error", text: err });
  };

  const handleSave = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const root = e.currentTarget;
    setFeedback(null);
    void form.submit(
      {
        fullName,
        category,
        region,
        phone,
        avatar,
        hourlyRateFCFA: hourlyRate,
        skills,
        bio,
        coverageAreas: zones,
        isOnline: available,
      },
      async (input) => {
        setSaving(true);
        const res = await providerApi.saveProfile(input);
        setSaving(false);
        if (!res.ok || !res.data?.profile) {
          form.setServerErrors((res.data as any)?.fieldErrors);
          setFeedback({ tone: "error", text: proErrorMessage(res, "Le profil n'a pas pu être enregistré.") });
          return;
        }
        applyProfile(res.data.profile);
        syncLocalProvider(res.data.profile);
        setFeedback({ tone: "success", text: "Profil enregistré : votre fiche Marketplace est à jour." });
        onSaved?.(res.data.profile);
      },
      root,
    );
  };

  /** Erreur de la liste de compétences (première erreur sur « skills » ou un de ses éléments). */
  const skillsError = Object.entries(errors).find(([k, v]) => (k === "skills" || k.startsWith("skills.")) && v)?.[1];

  return {
    profile,
    loadingProfile,
    fullName,
    setFullName,
    category,
    categoryOptions: categoryOptions(config.categories.providers, category),
    setCategory,
    region,
    setRegion,
    phone,
    setPhone,
    hourlyRate,
    setHourlyRate,
    bio,
    setBio,
    skills,
    setSkills,
    zones,
    available,
    setAvailable,
    avatar,
    uploading,
    saving,
    feedback,
    errors,
    clearError,
    certified,
    rating,
    reviews,
    uploadAvatar,
    saveZones,
    removeZone,
    handleSave,
    skillsError,
  };
}

export type ProProfileEditorState = ReturnType<typeof useProProfileEditor>;
