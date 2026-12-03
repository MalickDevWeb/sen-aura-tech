/**
 * État et enregistrement du profil formateur.
 * Lecture : GET /api/trainer/profile ; écriture : PUT /api/trainer/profile (via `trainerApi`).
 * Validation : `trainerProfileSchema` (erreurs 400 `fieldErrors` affichées sous les champs).
 */
import React, { useEffect, useState } from "react";
import { store } from "@/shared/state/store";
import { useValidatedForm } from "@/shared/validation";
import { trainerProfileSchema } from "@/services/api/contract/domains/academy.schemas";
import { trainerApi } from "@/services/api/endpoints/trainer";

export const ACADEMY_DOMAINS = [
  "Énergie Solaire & Photovoltaïque",
  "Fibre Optique FTTH & Télécoms",
  "Vidéosurveillance & Sécurité IP",
  "Réseaux Informatiques & Baies",
  "Développement Web & IA",
  "Électricité Bâtiment & Industrielle",
  "Domotique & Objets Connectés",
];

const nationalPhone = (p?: string) => (p || "").replace(/^\s*\+?221\s*/, "");

export function useFormateurProfileForm(onSaved?: () => void) {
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

  return {
    fullName,
    setFullName,
    academyName,
    setAcademyName,
    domain,
    setDomain,
    region,
    setRegion,
    phone,
    setPhone,
    hourlyRate,
    setHourlyRate,
    bio,
    setBio,
    certifications,
    setCertifications,
    available,
    setAvailable,
    avatar,
    setAvatar,
    status,
    loaded,
    saving,
    message,
    setMessage,
    errors,
    clearError,
    rate,
    domains,
    change,
    onSubmit,
  };
}
