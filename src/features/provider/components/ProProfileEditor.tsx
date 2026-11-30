/**
 * « Profil certifié & zones » de l'espace Prestataire Pro :
 * carte profil (note, certification — gérées par la plateforme), zones d'intervention, statistiques réelles,
 * formulaire de la fiche Marketplace et abonnement.
 * Chargement : GET /api/pro/profile. Enregistrement : POST /api/pro/profile (validé par proProfileSchema, revalidé
 * par le serveur) ; zones : PUT /api/pro/profile.
 */
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { MapPin, Plus, X, Camera, Save, CheckCircle2, Wrench, Wallet, Star, Briefcase } from "lucide-react";
import { store } from "@/shared/state/store";
import { BRAND_CONFIG } from "@/config/constants";
import { uploadToCloudinary } from "@/services/api/cloudinary";
import { providerApi } from "@/services/api/endpoints/provider";
import { PRO_CATEGORIES, proProfileSchema, type ProProfileDTO } from "@/services/api/contract/domains/workspace";
import { useValidatedForm } from "@/shared/validation";
import { Badge, Button, Card, CardHeader, Dialog, Input, PhoneInput, PriceDisplay, Rating, Select, Textarea, UserAvatar, Notice, Chart, type ChartPoint } from "@/shared/ui";
import { AVAILABLE_REGIONS, proErrorMessage, type Mission } from "../hooks/useProDashboard";
import { ProfileSubscriptionCard } from "@/shared/components/workspace/ProfileSubscriptionCard";

const CATEGORIES = PRO_CATEGORIES.map((c) => ({ value: c, label: c }));

interface ProProfileEditorProps {
  /** Missions de ce prestataire, pour les statistiques */
  completedMissions: Mission[];
  activeCount: number;
  totalEarnedFCFA: number;
  onSaved?: (profile: ProProfileDTO) => void;
}

const localPhone = (p?: string) => (p || "").replace(/^\+?221\s*/, "").replace(/\s+/g, " ").trim();

/** Missions terminées par mois sur les 6 derniers mois (données réelles uniquement). */
function monthlyCompleted(missions: Mission[]): ChartPoint[] {
  const now = new Date();
  const months = Array.from({ length: 6 }, (_, i) => new Date(now.getFullYear(), now.getMonth() - 5 + i, 1));
  const counts = months.map(() => 0);
  missions.forEach((m) => {
    const d = new Date(m.completedAt || "");
    if (Number.isNaN(d.getTime())) return;
    const i = months.findIndex((x) => x.getFullYear() === d.getFullYear() && x.getMonth() === d.getMonth());
    if (i >= 0) counts[i] += 1;
  });
  return months.map((d, i) => ({
    label: d.toLocaleDateString("fr-FR", { month: "long", year: "numeric" }),
    short: d.toLocaleDateString("fr-FR", { month: "short" }).replace(".", ""),
    value: counts[i],
  }));
}

export const ProProfileEditor: React.FC<ProProfileEditorProps> = ({ completedMissions, activeCount, totalEarnedFCFA, onSaved }) => {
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
  const [newSkill, setNewSkill] = useState("");
  const [zones, setZones] = useState<string[]>([]);
  const [available, setAvailable] = useState<boolean>(true);
  const [avatar, setAvatar] = useState(user.avatar || "");

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [zoneOpen, setZoneOpen] = useState(false);
  const [zoneChoice, setZoneChoice] = useState("");
  const [zoneSaving, setZoneSaving] = useState(false);
  const [zoneError, setZoneError] = useState("");
  const closeZone = useCallback(() => setZoneOpen(false), []);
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
  const months = useMemo(() => monthlyCompleted(completedMissions), [completedMissions]);
  const hasChart = months.some((m) => m.value > 0);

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
    if (!res.ok || !res.data?.profile) return (res.data as any)?.fieldErrors?.coverageAreas || proErrorMessage(res, "Les zones n'ont pas pu être enregistrées.");
    setProfile(res.data.profile);
    setZones(res.data.profile.coverageAreas);
    syncLocalProvider(res.data.profile);
    return null;
  };

  const addZone = async () => {
    if (!zoneChoice) return;
    setZoneSaving(true);
    setZoneError("");
    const err = await saveZones(Array.from(new Set([...zones, zoneChoice])));
    setZoneSaving(false);
    if (err) return setZoneError(err);
    setZoneChoice("");
    setZoneOpen(false);
  };

  const removeZone = async (zone: string) => {
    setFeedback(null);
    const err = await saveZones(zones.filter((z) => z !== zone));
    if (err) setFeedback({ tone: "error", text: err });
  };

  const addSkill = () => {
    const s = newSkill.trim();
    if (s && !skills.includes(s)) setSkills([...skills, s]);
    setNewSkill("");
    clearError("skills");
  };

  const handleSave = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const root = e.currentTarget;
    setFeedback(null);
    void form.submit(
      { fullName, category, region, phone, avatar, hourlyRateFCFA: hourlyRate, skills, bio, coverageAreas: zones, isOnline: available },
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
      root
    );
  };

  /** Erreur de la liste de compétences (première erreur sur « skills » ou un de ses éléments). */
  const skillsError = Object.entries(errors).find(([k, v]) => (k === "skills" || k.startsWith("skills.")) && v)?.[1];

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-[22px] font-extrabold leading-tight text-navy-900 sm:text-[26px]">Profil certifié & zones</h2>
        <p className="mt-1 text-[14px] text-ink-600">Votre fiche visible par les clients sur la Marketplace des pros.</p>
      </div>

      {feedback && <Notice tone={feedback.tone}>{feedback.text}</Notice>}

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-3">
        {/* Carte profil */}
        <Card className="text-center">
          <div className="relative mx-auto w-fit">
            <UserAvatar name={fullName} src={avatar || null} size={88} />
            <label className="absolute -bottom-1 -right-1 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border-2 border-white bg-gold-500 text-navy-950 shadow-card hover:bg-gold-400">
              <Camera className="h-4 w-4" aria-hidden="true" />
              <span className="sr-only">{uploading ? "Envoi de la photo…" : "Changer la photo de profil"}</span>
              <input type="file" name="avatar" accept="image/*" className="sr-only" disabled={uploading} onChange={(e) => uploadAvatar(e.target.files?.[0])} />
            </label>
          </div>
          <h3 className="mt-3 text-[18px] font-extrabold text-navy-900">{fullName || "Votre nom"}</h3>
          <p className="text-[13.5px] text-ink-600">
            {category} · {region}
          </p>
          <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
            {certified ? <Badge tone="success">Certifié</Badge> : <Badge tone="warning">En attente d'agrément</Badge>}
            {available ? <Badge tone="info">Disponible</Badge> : <Badge tone="neutral">Indisponible</Badge>}
          </div>
          <div className="mt-3">{reviews > 0 ? <Rating value={rating} count={reviews} /> : <span className="text-[13px] text-ink-500">Pas encore d'avis client</span>}</div>
          {uploading && <p className="mt-2 text-[12.5px] text-ink-500">Envoi de la photo…</p>}
          {errors.avatar && <p className="mt-2 text-[12.5px] font-medium text-danger-500">{errors.avatar}</p>}
          {!loadingProfile && profile && !profile.exists && (
            <p className="mt-2 text-[12.5px] text-ink-600">Complétez et enregistrez votre fiche pour apparaître sur la Marketplace.</p>
          )}
        </Card>

        {/* Zones d'intervention */}
        <Card>
          <CardHeader
            title="Mes zones d'intervention"
            action={
              <Button size="sm" variant="soft" icon={<Plus className="h-4 w-4" />} onClick={() => { setZoneError(""); setZoneOpen(true); }}>
                Ajouter une zone
              </Button>
            }
          />
          {zones.length === 0 ? (
            <p className="text-[13.5px] text-ink-600">Ajoutez les villes et quartiers où vous intervenez pour recevoir les demandes proches.</p>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {zones.map((z) => (
                <li key={z} className="inline-flex items-center gap-1.5 rounded-full border border-ink-200 bg-white py-1 pl-3 pr-1 text-[13px] font-semibold text-navy-900">
                  <MapPin className="h-3.5 w-3.5 text-gold-600" aria-hidden="true" />
                  {z}
                  <button type="button" onClick={() => removeZone(z)} aria-label={`Retirer ${z}`} className="flex h-6 w-6 items-center justify-center rounded-full text-ink-500 hover:bg-ink-100 hover:text-danger-500">
                    <X className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>

        {/* Statistiques réelles */}
        <Card>
          <CardHeader title="Mes statistiques" />
          <dl className="grid grid-cols-2 gap-3">
            {[
              { icon: <Briefcase className="h-4 w-4" />, label: "Terminées", value: completedMissions.length },
              { icon: <Wrench className="h-4 w-4" />, label: "En cours", value: activeCount },
              { icon: <Wallet className="h-4 w-4" />, label: "Gains", value: <PriceDisplay amountFcfa={totalEarnedFCFA} /> },
              { icon: <Star className="h-4 w-4" />, label: "Note", value: reviews > 0 ? `${rating.toFixed(1)} / 5` : "—" },
            ].map((s) => (
              <div key={s.label} className="rounded-xl bg-ink-50 p-3">
                <dt className="flex items-center gap-1.5 text-[12px] text-ink-600">
                  <span className="text-gold-700">{s.icon}</span>
                  {s.label}
                </dt>
                <dd className="mt-1 text-[17px] font-extrabold text-navy-900">{s.value}</dd>
              </div>
            ))}
          </dl>
          {hasChart && (
            <figure className="mt-4">
              <figcaption className="text-[12.5px] font-semibold text-ink-600">Missions terminées — 6 derniers mois</figcaption>
              <div className="mt-2">
                <Chart
                  variant="bar"
                  height={128}
                  yAxis={false}
                  points={months}
                  periodHeader="Mois"
                  label="Missions terminées par mois"
                  formatValue={(n) => `${n} mission${n > 1 ? "s" : ""} terminée${n > 1 ? "s" : ""}`}
                />
              </div>
            </figure>
          )}
        </Card>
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
              options={Array.from(new Set([...BRAND_CONFIG.regions, region].filter(Boolean))).map((r: string) => ({ value: r, label: r }))}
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
                <input type="checkbox" checked={available} onChange={(e) => setAvailable(e.target.checked)} className="h-4 w-4 accent-navy-900" />
                Disponible pour de nouvelles missions
              </label>
            </div>
          </div>

          <div>
            <p className="mb-1 text-[13px] font-semibold text-navy-900">Compétences</p>
            {skills.length > 0 && (
              <ul className="mb-2 flex flex-wrap gap-1.5">
                {skills.map((s) => (
                  <li key={s} className="inline-flex items-center gap-1 rounded-full bg-navy-50 py-1 pl-3 pr-1 text-[12.5px] font-semibold text-navy-800">
                    {s}
                    <button type="button" onClick={() => setSkills(skills.filter((x) => x !== s))} aria-label={`Retirer ${s}`} className="flex h-5 w-5 items-center justify-center rounded-full hover:bg-navy-100">
                      <X className="h-3 w-3" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <div className="flex gap-2">
              <input
                value={newSkill}
                onChange={(e) => setNewSkill(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addSkill();
                  }
                }}
                aria-label="Nouvelle compétence"
                name="skills"
                maxLength={60}
                aria-invalid={!!skillsError || undefined}
                placeholder="Ex : Fibre FTTH, onduleur hybride…"
                className="h-11 min-w-0 flex-1 rounded-xl border border-ink-200 bg-white px-4 text-[14px] text-navy-900 placeholder:text-ink-400 focus:border-navy-900 focus:outline-none"
              />
              <Button variant="outline" onClick={addSkill} icon={<Plus className="h-4 w-4" />}>
                Ajouter
              </Button>
            </div>
            {skillsError && <p className="mt-1.5 text-[12.5px] font-medium text-danger-500" role="alert">{skillsError}</p>}
          </div>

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

          <Button type="submit" loading={saving} disabled={loadingProfile || uploading} icon={saving ? undefined : <Save className="h-4 w-4" />}>
            Enregistrer ma fiche
          </Button>
        </form>
      </Card>

      <ProfileSubscriptionCard profileType="PROFESSIONAL" />

      <Dialog
        open={zoneOpen}
        onClose={closeZone}
        size="sm"
        title="Ajouter une zone"
        description="Choisissez une ville ou un quartier où vous intervenez."
        footer={
          <>
            <Button variant="ghost" onClick={closeZone}>
              Annuler
            </Button>
            <Button onClick={addZone} loading={zoneSaving} disabled={!zoneChoice} icon={<CheckCircle2 className="h-4 w-4" />}>
              Ajouter
            </Button>
          </>
        }
      >
        {zoneError && <Notice tone="error" className="mb-3">{zoneError}</Notice>}
        <Select
          label="Zone"
          placeholder="Sélectionner…"
          options={AVAILABLE_REGIONS.filter((r) => !zones.includes(r)).map((r) => ({ value: r, label: r }))}
          value={zoneChoice}
          onChange={(e) => setZoneChoice(e.target.value)}
        />
      </Dialog>
    </div>
  );
};
