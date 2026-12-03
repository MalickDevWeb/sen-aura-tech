/**
 * « Profil certifié & zones » de l'espace Prestataire Pro :
 * carte profil (note, certification — gérées par la plateforme), zones d'intervention, statistiques réelles,
 * formulaire de la fiche Marketplace et abonnement.
 * Chargement : GET /api/pro/profile. Enregistrement : POST /api/pro/profile (validé par proProfileSchema, revalidé
 * par le serveur) ; zones : PUT /api/pro/profile.
 */
import React, { useCallback, useEffect, useState } from "react";
import { Save } from "lucide-react";
import { store } from "@/shared/state/store";
import { BRAND_CONFIG } from "@/config/constants";
import { uploadToCloudinary } from "@/services/api/cloudinary";
import { providerApi } from "@/services/api/endpoints/provider";
import { PRO_CATEGORIES, proProfileSchema, type ProProfileDTO } from "@/services/api/contract/domains/workspace";
import { useValidatedForm } from "@/shared/validation";
import { Button, Card, CardHeader, Input, PhoneInput, Select, Textarea, Notice } from "@/shared/ui";
import { proErrorMessage, type Mission } from "../../hooks/useProDashboard";
import { ProfileSubscriptionCard } from "@/shared/components/workspace/ProfileSubscriptionCard";
import { ProfileSummaryCard } from "./ProfileSummaryCard";
import { ProStatsCard } from "./ProStatsCard";
import { SkillsField } from "./SkillsField";
import { ZonesCard } from "./ZonesCard";

const CATEGORIES = PRO_CATEGORIES.map((c) => ({ value: c, label: c }));

interface ProProfileEditorProps {
  /** Missions de ce prestataire, pour les statistiques */
  completedMissions: Mission[];
  activeCount: number;
  totalEarnedFCFA: number;
  onSaved?: (profile: ProProfileDTO) => void;
}

const localPhone = (p?: string) =>
  (p || "")
    .replace(/^\+?221\s*/, "")
    .replace(/\s+/g, " ")
    .trim();

export const ProProfileEditor: React.FC<ProProfileEditorProps> = ({
  completedMissions,
  activeCount,
  totalEarnedFCFA,
  onSaved,
}) => {
  const user = store.currentUser;

  const [profile, setProfile] = useState<ProProfileDTO | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [fullName, setFullName] = useState(user.fullName || "");
  const [category, setCategory] = useState<string>(CATEGORIES[0].value);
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
    setFullName(p.fullName || "");
    if (p.category) setCategory(p.category);
    if (p.region) setRegion(p.region);
    if (p.phone) setPhone(localPhone(p.phone));
    setHourlyRate(p.hourlyRateFCFA ? String(p.hourlyRateFCFA) : "");
    setBio(p.bio || "");
    setSkills(p.skills || []);
    setZones(p.coverageAreas || []);
    setAvailable(p.isOnline ?? p.available ?? true);
    setAvatar(p.avatar || "");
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
  const rating = Number(profile?.rating) || 0;
  const reviews = Number(profile?.reviewsCount) || 0;

  /** Garde la fiche publique de la session (Marketplace) alignée sur la réponse du serveur. */
  const syncLocalProvider = (p: ProProfileDTO) => {
    const idx = store.providers.findIndex((x: any) => x.id === p.id);
    if (idx >= 0) store.providers[idx] = { ...store.providers[idx], ...p };
    else if (p.id) store.providers.push(p);
  };

  const uploadAvatar = async (file?: File) => {
    if (!file) return;
    setUploading(true);
    setFeedback(null);
    try {
      const res = await uploadToCloudinary(file, "sen_aura_avatars", "image");
      if (!res?.secure_url) throw new Error();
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

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-[22px] font-extrabold leading-tight text-navy-900 sm:text-[26px]">
          Profil certifié & zones
        </h2>
        <p className="mt-1 text-[14px] text-ink-600">
          Votre fiche visible par les clients sur la Marketplace des pros.
        </p>
      </div>

      {feedback && <Notice tone={feedback.tone}>{feedback.text}</Notice>}

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-3">
        <ProfileSummaryCard
          fullName={fullName}
          avatar={avatar}
          category={category}
          region={region}
          certified={certified}
          available={available}
          rating={rating}
          reviews={reviews}
          uploading={uploading}
          avatarError={errors.avatar}
          showIncompleteHint={!loadingProfile && !!profile && !profile.exists}
          onUpload={uploadAvatar}
        />

        <ZonesCard zones={zones} onSave={saveZones} onRemove={removeZone} />

        <ProStatsCard
          completedMissions={completedMissions}
          activeCount={activeCount}
          totalEarnedFCFA={totalEarnedFCFA}
          rating={rating}
          reviews={reviews}
        />
      </div>

      {/* Fiche Marketplace */}
      <Card as="section" padding="lg">
        <CardHeader title="Ma fiche prestataire" />
        <form onSubmit={handleSave} noValidate className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Nom complet / raison sociale"
              name="fullName"
              required
              maxLength={120}
              value={fullName}
              error={errors.fullName}
              onChange={(e) => {
                setFullName(e.target.value);
                clearError("fullName");
              }}
            />
            <Select
              label="Spécialité principale"
              name="category"
              options={CATEGORIES}
              value={category}
              error={errors.category}
              onChange={(e) => {
                setCategory(e.target.value);
                clearError("category");
              }}
            />
            <Select
              label="Région principale"
              name="region"
              options={Array.from(new Set([...BRAND_CONFIG.regions, region].filter(Boolean))).map((r: string) => ({
                value: r,
                label: r,
              }))}
              value={region}
              error={errors.region}
              onChange={(e) => {
                setRegion(e.target.value);
                clearError("region");
              }}
            />
            <PhoneInput
              label="Téléphone / WhatsApp"
              name="phone"
              required
              value={phone}
              error={errors.phone}
              onChange={(e) => {
                setPhone(e.target.value);
                clearError("phone");
              }}
            />
            <Input
              label="Tarif horaire (FCFA)"
              name="hourlyRateFCFA"
              required
              type="number"
              inputMode="numeric"
              min={500}
              step={500}
              value={hourlyRate}
              error={errors.hourlyRateFCFA}
              onChange={(e) => {
                setHourlyRate(e.target.value);
                clearError("hourlyRateFCFA");
              }}
              placeholder="Ex : 15000"
            />
            <div>
              <p className="mb-1 text-[13px] font-semibold text-navy-900">Disponibilité</p>
              <label className="flex h-11 cursor-pointer items-center gap-3 rounded-xl border border-ink-200 px-4 text-[14px] text-navy-900">
                <input
                  type="checkbox"
                  checked={available}
                  onChange={(e) => setAvailable(e.target.checked)}
                  className="h-4 w-4 accent-navy-900"
                />
                Disponible pour de nouvelles missions
              </label>
            </div>
          </div>

          <SkillsField
            skills={skills}
            error={skillsError}
            onChange={(next) => {
              setSkills(next);
              clearError("skills");
            }}
          />

          <Textarea
            label="Présentation"
            name="bio"
            rows={4}
            value={bio}
            error={errors.bio}
            onChange={(e) => {
              setBio(e.target.value);
              clearError("bio");
            }}
            maxLength={5000}
            placeholder="Votre expérience, vos équipements maîtrisés, vos références…"
          />

          <Button
            type="submit"
            loading={saving}
            disabled={loadingProfile || uploading}
            icon={saving ? undefined : <Save className="h-4 w-4" />}
          >
            Enregistrer ma fiche
          </Button>
        </form>
      </Card>

      <ProfileSubscriptionCard profileType="PROFESSIONAL" />
    </div>
  );
};
