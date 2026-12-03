/**
 * Profil formateur affiché sur l'Academy.
 * Lecture : GET /api/trainer/profile ; écriture : PUT /api/trainer/profile (via `trainerApi`).
 * Validation : `trainerProfileSchema` (même schéma que le faux serveur ; erreurs 400 `fieldErrors` affichées sous les champs).
 * Le nom affiché est repris côté serveur sur les fiches de SES formations.
 */
import React, { useEffect, useState } from "react";
import { Award, MapPin, Save, User } from "lucide-react";
import { store } from "@/shared/state/store";
import { BRAND_CONFIG, formatCurrency } from "@/config/constants";
import CloudinaryDropzone from "@/shared/components/CloudinaryDropzone";
import { Badge, Button, Card, Input, PhoneInput, Select, Textarea, Notice } from "@/shared/ui";
import { useValidatedForm } from "@/shared/validation";
import { trainerProfileSchema } from "@/services/api/contract/domains/academy.schemas";
import { trainerApi } from "@/services/api/endpoints/trainer";
import { FormSection, TagListInput, ToggleField } from "@/shared/components/workspace/SpaceKit";
import { TabHeader } from "@/shared/components/workspace";

const ACADEMY_DOMAINS = [
  "Énergie Solaire & Photovoltaïque",
  "Fibre Optique FTTH & Télécoms",
  "Vidéosurveillance & Sécurité IP",
  "Réseaux Informatiques & Baies",
  "Développement Web & IA",
  "Électricité Bâtiment & Industrielle",
  "Domotique & Objets Connectés",
];

interface FormateurProfileEditorProps {
  currency: "FCFA" | "EUR";
  onSaved?: () => void;
}

const nationalPhone = (p?: string) => (p || "").replace(/^\s*\+?221\s*/, "");

export const FormateurProfileEditor: React.FC<FormateurProfileEditorProps> = ({ currency, onSaved }) => {
  const user = store.currentUser;
  const [fullName, setFullName] = useState(user.fullName || "");
  const [academyName, setAcademyName] = useState("");
  const [domain, setDomain] = useState(ACADEMY_DOMAINS[0]);
  const [region, setRegion] = useState(user.region || "Dakar");
  const [phone, setPhone] = useState(nationalPhone(user.phone));
  const [hourlyRate, setHourlyRate] = useState("");
  const [bio, setBio] = useState("");
  const [certifications, setCertifications] = useState<string[]>([]);
  const [available, setAvailable] = useState(true);
  const [avatar, setAvatar] = useState(user.avatar || "");
  const [status, setStatus] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const { errors, submit, clearError, setServerErrors } = useValidatedForm(trainerProfileSchema);

  useEffect(() => {
    let alive = true;
    trainerApi.getProfile().then((r) => {
      if (!alive) return;
      setLoaded(true);
      if (!r.ok || !r.data?.profile) {
        setMessage({ tone: "error", text: r.error || "Profil formateur indisponible." });
        return;
      }
      const p = r.data.profile;
      setFullName(p.displayName);
      setAcademyName(p.academyName);
      setDomain(p.domain);
      setRegion(p.region);
      setPhone(nationalPhone(p.whatsapp));
      setHourlyRate(p.hourlyRateFCFA ? String(p.hourlyRateFCFA) : "");
      setBio(p.bio);
      setCertifications(p.certifications);
      setAvailable(p.available);
      setAvatar(p.avatar);
      setStatus(p.status);
    });
    return () => {
      alive = false;
    };
  }, []);

  const rate = Number(hourlyRate) || 0;
  const domains = (ACADEMY_DOMAINS.includes(domain) ? ACADEMY_DOMAINS : [domain, ...ACADEMY_DOMAINS]).map((d) => ({
    value: d,
    label: d,
  }));
  const change =
    (name: string, set: (v: string) => void) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
      set(e.target.value);
      clearError(name);
    };

  const onSubmit = (ev: React.FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    setMessage(null);
    void submit(
      {
        displayName: fullName,
        academyName,
        domain,
        bio,
        region,
        whatsapp: phone.trim() ? phone : "",
        hourlyRateFCFA: hourlyRate === "" ? undefined : hourlyRate,
        certifications,
        available,
        avatar,
      },
      async (data) => {
        setSaving(true);
        const r = await trainerApi.updateProfile(data);
        setSaving(false);
        if (!r.ok || !r.data?.profile) {
          if (r.data?.fieldErrors) setServerErrors(r.data.fieldErrors);
          setMessage({ tone: "error", text: r.error || "Profil non enregistré." });
          return;
        }
        setMessage({ tone: "success", text: "Profil enregistré : il est visible par les apprenants sur l'Academy." });
        onSaved?.();
      },
      ev.currentTarget,
    );
  };

  return (
    <form className="space-y-5" onSubmit={onSubmit} noValidate>
      <TabHeader
        title="Profil formateur"
        subtitle="Votre fiche telle que la voient les apprenants sur SEN AURA Academy."
        actions={
          status ? (
            <Badge tone={status === "ACTIVE" ? "success" : "warning"}>
              {status === "ACTIVE" ? "Profil actif" : "En attente de validation"}
            </Badge>
          ) : undefined
        }
      />

      {message && (
        <Notice tone={message.tone} onClose={() => setMessage(null)}>
          {message.text}
        </Notice>
      )}

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-3">
        <div className="min-w-0 space-y-5 xl:col-span-2">
          <FormSection step={1} title="Identité">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-[112px_1fr]">
              <div>
                <p className="mb-1 text-[13px] font-semibold text-navy-900">Photo</p>
                <CloudinaryDropzone
                  compact
                  value={avatar}
                  onChange={(url) => {
                    setAvatar(url);
                    clearError("avatar");
                  }}
                  folder="sen_aura_formateur_avatars"
                  acceptedTypes="image"
                  maxSizeMB={5}
                  label="Photo"
                />
                {errors.avatar && <p className="mt-1.5 text-[12.5px] text-danger-500">{errors.avatar}</p>}
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Nom affiché"
                  name="displayName"
                  required
                  maxLength={80}
                  value={fullName}
                  onChange={change("displayName", setFullName)}
                  error={errors.displayName}
                />
                <Input
                  label="Nom de l'académie"
                  name="academyName"
                  maxLength={120}
                  value={academyName}
                  onChange={change("academyName", setAcademyName)}
                  error={errors.academyName}
                  placeholder="Ex. Aminata Sy Academy"
                />
                <Select
                  label="Domaine d'enseignement"
                  name="domain"
                  value={domain}
                  onChange={change("domain", setDomain)}
                  options={domains}
                  error={errors.domain}
                />
                <ToggleField
                  label="Disponibilité"
                  checked={available}
                  onChange={setAvailable}
                  onText="Accepte de nouveaux apprenants"
                  offText="Sessions complètes"
                />
              </div>
            </div>
          </FormSection>

          <FormSection step={2} title="Coordonnées & tarif">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Select
                label="Région"
                name="region"
                value={region}
                onChange={change("region", setRegion)}
                options={(BRAND_CONFIG.regions as string[]).map((r) => ({ value: r, label: r }))}
                error={errors.region}
              />
              <PhoneInput
                label="WhatsApp apprenants"
                name="whatsapp"
                value={phone}
                onChange={change("whatsapp", setPhone)}
                error={errors.whatsapp}
              />
              <Input
                label="Tarif horaire coaching (FCFA)"
                name="hourlyRateFCFA"
                type="number"
                inputMode="numeric"
                min={0}
                value={hourlyRate}
                onChange={change("hourlyRateFCFA", setHourlyRate)}
                placeholder="Ex. 20000"
                error={errors.hourlyRateFCFA}
              />
            </div>
          </FormSection>

          <FormSection step={3} title="Parcours & certifications">
            <div className="space-y-4">
              <Textarea
                label="Présentation"
                name="bio"
                rows={4}
                maxLength={2000}
                value={bio}
                onChange={change("bio", setBio)}
                placeholder="Parcours, diplômes, méthode pédagogique…"
                error={errors.bio}
              />
              <div>
                <TagListInput
                  label="Certifications & habilitations"
                  values={certifications}
                  onChange={(v) => {
                    setCertifications(v);
                    clearError("certifications");
                  }}
                  placeholder="Ex. Cisco CCNA, Habilitation BR"
                  icon={<Award className="h-3.5 w-3.5" aria-hidden="true" />}
                />
                {errors.certifications && (
                  <p className="mt-1.5 text-[12.5px] text-danger-500">{errors.certifications}</p>
                )}
              </div>
            </div>
          </FormSection>
        </div>

        <aside className="min-w-0 space-y-3 xl:sticky xl:top-24">
          <p className="text-[13px] font-semibold text-ink-600">Aperçu vu par les apprenants</p>
          <Card>
            <div className="flex items-start gap-3">
              {avatar ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={avatar}
                  alt={fullName}
                  className="h-14 w-14 shrink-0 rounded-2xl object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-navy-50 text-navy-700">
                  <User className="h-6 w-6" />
                </span>
              )}
              <div className="min-w-0">
                <p className="truncate text-[16px] font-bold text-navy-900">{fullName || "Votre nom"}</p>
                <p className="truncate text-[12.5px] font-semibold text-gold-700">{domain}</p>
                <p className="mt-0.5 flex items-center gap-1 text-[12.5px] text-ink-600">
                  <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  {region}, Sénégal
                </p>
              </div>
            </div>
            {bio && <p className="mt-3 line-clamp-3 text-[13.5px] text-ink-700">{bio}</p>}
            {certifications.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {certifications.map((c) => (
                  <Badge key={c} tone="gold">
                    {c}
                  </Badge>
                ))}
              </div>
            )}
            <div className="mt-4 flex items-center justify-between border-t border-ink-100 pt-3">
              <Badge tone={available ? "success" : "neutral"}>{available ? "Disponible" : "Complet"}</Badge>
              {rate > 0 && (
                <span className="text-[13.5px] font-bold text-navy-900">{formatCurrency(rate, currency)} / h</span>
              )}
            </div>
          </Card>
        </aside>
      </div>

      <div className="flex flex-col-reverse gap-2 border-t border-ink-100 pt-5 sm:flex-row sm:justify-end">
        <Button type="submit" loading={saving} disabled={!loaded} icon={<Save className="h-4 w-4" />}>
          Enregistrer le profil
        </Button>
      </div>
    </form>
  );
};
