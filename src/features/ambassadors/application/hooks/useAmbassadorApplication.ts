import { useEffect, useState } from "react";
import type { AmbassadorApplicationDTO } from "@/services/api/contracts";
import { ambassadorsApi } from "@/services/api/endpoints/ambassadors";
import { ambassadorApplySchema } from "@/services/api/contract/domains/ambassadors.schemas";
import { useApplicantAccount } from "@/shared/hooks/useApplicantAccount";
import { validate } from "@/shared/validation";
import {
  APPLICATION_STEPS,
  INITIAL_FORM,
  STEP_SCHEMAS,
  focusField,
  stepOf,
  toApplyPayload,
  toFormField,
  withAccountContact,
  type ApplicationErrors,
  type ApplicationForm,
} from "./applicationForm";

export { APPLICATION_STEPS, type ApplicationErrors, type ApplicationForm } from "./applicationForm";

export const useAmbassadorApplication = (onSuccess?: (app: AmbassadorApplicationDTO) => void) => {
  const [step, setStep] = useState<number>(1);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submittedApp, setSubmittedApp] = useState<AmbassadorApplicationDTO | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [formData, setFormData] = useState<ApplicationForm>(INITIAL_FORM);
  const [errors, setErrors] = useState<ApplicationErrors>({});
  const [skillInput, setSkillInput] = useState<string>("");
  // Compte à finir (numéro déjà inscrit…) : l'étape 1 envoie directement, les autres étapes sont déjà remplies.
  const [resume, setResume] = useState(false);
  const account = useApplicantAccount();
  // Compte en ligne : numéros sénégalais (règle de l'inscription). Hors Sénégal, la candidature part sans compte.
  const withAccount = formData.country === "Sénégal";

  const { isLoggedIn, user } = account;
  useEffect(() => {
    if (isLoggedIn) setFormData((prev) => withAccountContact(prev, user));
  }, [isLoggedIn, user]);

  const update = <K extends keyof ApplicationForm>(field: K, value: ApplicationForm[K]) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev));
    if (field === "phone") account.phoneChanged();
  };

  const checkStep = (s: number) => {
    const res = validate(STEP_SCHEMAS[s - 1]!, formData);
    const acc = s === 1 && withAccount ? account.check(formData.phone) : {};
    const found = { ...res.errors, ...(acc.phone ? { phone: acc.phone } : {}) } as ApplicationErrors;
    setErrors(found);
    const first = Object.keys(found)[0] ?? Object.keys(acc)[0];
    if (first) focusField(first);
    return !first;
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
    setResume(false);
    setFormData(account.isLoggedIn ? withAccountContact(INITIAL_FORM, account.user) : INITIAL_FORM);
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

  /** Compte du candidat (création ou connexion) ; en cas d'échec, retour à l'étape 1 où sont ses champs. */
  const prepareAccount = async (fullName: string) => {
    if (!withAccount) return true;
    const acc = await account.ensure({ fullName, phone: formData.phone, email: formData.email, region: formData.city });
    if (acc.ok) return true;
    setStep(1);
    setResume(true);
    const { phone, email } = acc.errors;
    setErrors({ ...(phone ? { phone } : {}), ...(email ? { email } : {}) });
    setSubmitError(acc.message ?? null);
    focusField(email ? "email" : phone ? "phone" : acc.errors.confirmPin ? "confirmPin" : "pin");
    return false;
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    // Revalide toutes les étapes ; renvoie sur la première étape incomplète
    for (let s = 1; s <= APPLICATION_STEPS.length; s++) {
      const accountOk = s !== 1 || !withAccount || !Object.keys(account.check(formData.phone)).length;
      if (!validate(STEP_SCHEMAS[s - 1]!, formData).ok || !accountOk) {
        setStep(s);
        checkStep(s);
        return;
      }
    }
    // Même schéma que le serveur : aucun envoi si invalide.
    const checked = validate(ambassadorApplySchema, toApplyPayload(formData));
    if (!checked.ok) return showFieldErrors(checked.errors);

    setIsSubmitting(true);
    setSubmitError(null);
    // Compte d'abord (la session ouverte rattache la candidature au compte), puis la candidature
    if (!(await prepareAccount(checked.data.fullName))) return setIsSubmitting(false);
    const res = await ambassadorsApi.apply(checked.data);
    setIsSubmitting(false);
    if (res.ok && res.data?.application) {
      setResume(false);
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
    account,
    withAccount,
    /** Vrai quand l'étape 1 peut envoyer tout de suite (compte à finir, le reste est déjà rempli). */
    resume,
  };
};
