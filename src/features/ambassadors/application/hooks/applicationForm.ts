/** Formulaire de candidature ambassadeur : valeurs de départ, schémas par étape, corps envoyé à l'API. */
import type { UserDTO } from "@/services/api/contracts";
import {
  APPLICATION_STEP_FIELDS,
  ambassadorApplicationFormSchema,
} from "@/services/api/contract/domains/ambassadors.schemas";

export const APPLICATION_STEPS = ["Identité", "Expérience", "Réseau", "Motivation"] as const;

export const INITIAL_FORM = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  country: "Sénégal",
  city: "Dakar",
  termsAccepted: false,
  profession: "",
  experience: "",
  skills: [] as string[],
  cvUrl: "",
  linkedinUrl: "",
  portfolioUrl: "",
  githubUrl: "",
  avatarUrl: "",
  contactDomains: [] as string[],
  tiktok: "",
  instagram: "",
  facebook: "",
  linkedin: "",
  youtube: "",
  whatsapp: "",
  motivation: "",
};

export type ApplicationForm = typeof INITIAL_FORM;
export type ApplicationErrors = Partial<Record<keyof ApplicationForm, string>>;

/** Schéma de chaque étape : sous-ensemble du schéma du formulaire (mêmes briques que l'API). */
export const STEP_SCHEMAS = APPLICATION_STEP_FIELDS.map((fields) =>
  ambassadorApplicationFormSchema.pick(
    Object.fromEntries(fields.map((f) => [f, true])) as Record<(typeof fields)[number], true>,
  ),
);

/** Erreur de l'API (champ du corps) → champ du formulaire. */
export function toFormField(key: string): keyof ApplicationForm {
  if (key === "fullName") return "firstName";
  if (key.startsWith("socialNetworks")) return "whatsapp";
  if (key.startsWith("skills")) return "skills";
  return (key in INITIAL_FORM ? key : "motivation") as keyof ApplicationForm;
}

export function stepOf(field: keyof ApplicationForm): number {
  const i = APPLICATION_STEP_FIELDS.findIndex((fields) => (fields as readonly string[]).includes(field));
  if (i >= 0) return i + 1;
  return field === "skills" ? 2 : 4;
}

/** Focus sur le champ en erreur, dans la fenêtre de candidature (le pied de page a aussi un champ « email »). */
export function focusField(name: string) {
  setTimeout(() => {
    const sel = `[name="${CSS.escape(name)}"]`;
    (
      document.querySelector<HTMLElement>(`[role="dialog"] ${sel}`) ?? document.querySelector<HTMLElement>(sel)
    )?.focus();
  }, 0);
}

/** Personne connectée : nom, téléphone et e-mail repris du compte (seulement dans les champs encore vides). */
export function withAccountContact(form: ApplicationForm, user: UserDTO): ApplicationForm {
  const [first = "", ...rest] = (user.fullName || "").trim().split(/\s+/);
  return {
    ...form,
    firstName: form.firstName || first,
    lastName: form.lastName || rest.join(" "),
    phone: form.phone || user.phone || "",
    email: form.email || user.email || "",
  };
}

/** Corps de POST /api/ambassadors/apply (validé ensuite par ambassadorApplySchema). */
export function toApplyPayload(formData: ApplicationForm) {
  const phone = formData.phone.trim();
  const social = {
    tiktok: formData.tiktok,
    instagram: formData.instagram,
    facebook: formData.facebook,
    linkedin: formData.linkedin,
    youtube: formData.youtube,
    whatsapp: formData.whatsapp || phone,
  };
  return {
    fullName: `${formData.firstName.trim()} ${formData.lastName.trim()}`,
    email: formData.email,
    phone: phone.startsWith("+") || formData.country !== "Sénégal" ? phone : `+221 ${phone}`,
    country: formData.country,
    city: formData.city,
    profession: formData.profession,
    experience: formData.experience,
    skills: formData.skills,
    contactDomains: formData.contactDomains,
    socialNetworks: Object.fromEntries(Object.entries(social).filter(([, v]) => v.trim())),
    motivation: formData.motivation,
    cvUrl: formData.cvUrl,
    linkedinUrl: formData.linkedinUrl,
    portfolioUrl: formData.portfolioUrl,
    githubUrl: formData.githubUrl,
    avatarUrl: formData.avatarUrl,
  };
}
