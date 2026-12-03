import { useState } from "react";
import type { AmbassadorApplicationDTO } from "@/services/api/contracts";
import { ambassadorsApi } from "@/services/api/endpoints/ambassadors";
import {
  APPLICATION_STEP_FIELDS,
  ambassadorApplicationFormSchema,
  ambassadorApplySchema,
} from "@/services/api/contract/domains/ambassadors.schemas";
import { validate } from "@/shared/validation";

export const APPLICATION_STEPS = ["Identité", "Expérience", "Réseau", "Motivation"] as const;

const INITIAL_FORM = {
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
const STEP_SCHEMAS = APPLICATION_STEP_FIELDS.map((fields) =>
  ambassadorApplicationFormSchema.pick(
    Object.fromEntries(fields.map((f) => [f, true])) as Record<(typeof fields)[number], true>,
  ),
);

/** Erreur de l'API (champ du corps) → champ du formulaire. */
function toFormField(key: string): keyof ApplicationForm {
  if (key === "fullName") return "firstName";
  if (key.startsWith("socialNetworks")) return "whatsapp";
  if (key.startsWith("skills")) return "skills";
  return (key in INITIAL_FORM ? key : "motivation") as keyof ApplicationForm;
}

function stepOf(field: keyof ApplicationForm): number {
  const i = APPLICATION_STEP_FIELDS.findIndex((fields) => (fields as readonly string[]).includes(field));
  if (i >= 0) return i + 1;
  return field === "skills" ? 2 : 4;
}

/** Focus sur le champ en erreur, dans la fenêtre de candidature (le pied de page a aussi un champ « email »). */
function focusField(name: string) {
  setTimeout(() => {
    const sel = `[name="${CSS.escape(name)}"]`;
    (
      document.querySelector<HTMLElement>(`[role="dialog"] ${sel}`) ?? document.querySelector<HTMLElement>(sel)
    )?.focus();
  }, 0);
}

export const useAmbassadorApplication = (onSuccess?: (app: AmbassadorApplicationDTO) => void) => {
  const [step, setStep] = useState<number>(1);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submittedApp, setSubmittedApp] = useState<AmbassadorApplicationDTO | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [formData, setFormData] = useState<ApplicationForm>(INITIAL_FORM);
  const [errors, setErrors] = useState<ApplicationErrors>({});
  const [skillInput, setSkillInput] = useState<string>("");

  const update = <K extends keyof ApplicationForm>(field: K, value: ApplicationForm[K]) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev));
  };

  const checkStep = (s: number) => {
    const res = validate(STEP_SCHEMAS[s - 1]!, formData);
    setErrors(res.errors as ApplicationErrors);
    if (!res.ok) focusField(Object.keys(res.errors)[0]!);
    return res.ok;
  };

  const goNext = () => {
    if (checkStep(step)) setStep((s) => Math.min(s + 1, APPLICATION_STEPS.length));
  };
  const goBack = () => {
    setErrors({});
    setStep((s) => Math.max(s - 1, 1));
  };

  const handleDomainToggle = (domainId: string) => {
    const exists = formData.contactDomains.includes(domainId);
    update(
      "contactDomains",
      exists ? formData.contactDomains.filter((d) => d !== domainId) : [...formData.contactDomains, domainId],
    );
  };

  const handleAddSkill = () => {
    const skill = skillInput.trim();
    if (skill && !formData.skills.includes(skill) && formData.skills.length < 15)
      update("skills", [...formData.skills, skill]);
    setSkillInput("");
  };

  const handleRemoveSkill = (skill: string) =>
    update(
      "skills",
      formData.skills.filter((s) => s !== skill),
    );

  const reset = () => {
    setStep(1);
    setSubmittedApp(null);
    setSubmitError(null);
    setErrors({});
    setSkillInput("");
    setFormData(INITIAL_FORM);
  };

  /** Affiche des erreurs par champ (locales ou renvoyées par le serveur) et revient à la première étape concernée. */
  const showFieldErrors = (fieldErrors: Record<string, string>) => {
    const mapped: ApplicationErrors = {};
    for (const [k, msg] of Object.entries(fieldErrors)) {
      const f = toFormField(k);
      if (!mapped[f]) mapped[f] = msg;
    }
    const fields = Object.keys(mapped) as (keyof ApplicationForm)[];
    const firstStep = Math.min(...fields.map(stepOf));
    setErrors(mapped);
    setStep(firstStep);
    const first = fields.find((f) => stepOf(f) === firstStep);
    if (first) focusField(first);
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    // Revalide toutes les étapes ; renvoie sur la première étape incomplète
    for (let s = 1; s <= APPLICATION_STEPS.length; s++) {
      if (!validate(STEP_SCHEMAS[s - 1]!, formData).ok) {
        setStep(s);
        checkStep(s);
        return;
      }
    }

    const phone = formData.phone.trim();
    const social = {
      tiktok: formData.tiktok,
      instagram: formData.instagram,
      facebook: formData.facebook,
      linkedin: formData.linkedin,
      youtube: formData.youtube,
      whatsapp: formData.whatsapp || phone,
    };
    const payload = {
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
    // Même schéma que le serveur : aucun envoi si invalide.
    const checked = validate(ambassadorApplySchema, payload);
    if (!checked.ok) return showFieldErrors(checked.errors);

    setIsSubmitting(true);
    setSubmitError(null);
    const res = await ambassadorsApi.apply(checked.data);
    setIsSubmitting(false);
    if (res.ok && res.data?.application) {
      setSubmittedApp(res.data.application);
      onSuccess?.(res.data.application);
      return;
    }
    if (res.status === 400 && res.data?.fieldErrors) return showFieldErrors(res.data.fieldErrors);
    setSubmitError(
      res.status === 0
        ? "Connexion au serveur impossible. Veuillez réessayer dans un instant."
        : res.error || "Votre candidature n'a pas pu être enregistrée. Vérifiez vos informations et réessayez.",
    );
  };

  return {
    step,
    goNext,
    goBack,
    isSubmitting,
    submittedApp,
    submitError,
    formData,
    update,
    errors,
    skillInput,
    setSkillInput,
    handleDomainToggle,
    handleAddSkill,
    handleRemoveSkill,
    handleSubmit,
    reset,
  };
};
