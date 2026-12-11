import type React from "react";
import { getSession, quoteDraft } from "@/shared/shell";
import { useEffect, useState } from "react";
import { categoryOptions, useSystemConfig } from "@/config/system-config";
import type { PoleType } from "@/services/api/contract/types";
import { quoteContactSchema, quoteDetailsSchema, quoteProjectSchema } from "@/services/api/contract/domains/quotes";
import { validate, type FieldErrors } from "@/shared/validation";
import { formatSenegalPhone } from "@/shared/utils/phoneValidator";
import { useStableHandler } from "@/shared/hooks/useStableHandler";
import { sendQuoteRequest } from "../../services/quoteSubmission";
import {
  DEFAULT_TIMEFRAME,
  POLE_OPTIONS_MAP,
  STEPS,
  STEP_FIELDS,
  STEP_SCHEMAS,
  isAuthenticated,
} from "./constants";

/** État de la demande de devis : saisie, brouillon, validation par étape et envoi. */
export function useQuoteForm({
  isOpen,
  onClose,
  defaultPole,
  defaultServiceTitle,
  onOpenAuthModal,
}: {
  isOpen: boolean;
  onClose: () => void;
  defaultPole: PoleType;
  defaultServiceTitle: string;
  onOpenAuthModal?: () => void;
}) {
  const config = useSystemConfig();
  const configuredProjectTypes = config.categories.quoteTypes;
  const [step, setStep] = useState(0);
  const [pole, setPole] = useState<PoleType>(defaultPole);
  const [serviceTitle, setServiceTitle] = useState(defaultServiceTitle);
  const [projectType, setProjectType] = useState(configuredProjectTypes[0]?.label ?? "");
  const [timeframe, setTimeframe] = useState(DEFAULT_TIMEFRAME);
  const [selectedOptions, setSelectedOptions] = useState<string[]>([]);
  const [budget, setBudget] = useState("");
  const [description, setDescription] = useState("");
  const [region, setRegion] = useState("Dakar");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [quoteCreated, setQuoteCreated] = useState<string | null>(null);

  const handleClose = useStableHandler(onClose);

  // Ouverture : reprise du brouillon éventuel, sinon valeurs reçues ; coordonnées du compte.
  useEffect(() => {
    if (!isOpen) return;
    const user = getSession().user;
    const draft = quoteDraft.get();
    const hasDraft = Boolean(draft && draft.serviceTitle);
    setPole((hasDraft && draft?.pole) || defaultPole);
    setServiceTitle((hasDraft && draft?.serviceTitle) || defaultServiceTitle);
    setProjectType((hasDraft && draft?.projectType) || configuredProjectTypes[0]?.label || "");
    setDescription((hasDraft && draft?.description) || "");
    setBudget(hasDraft && draft?.budgetFCFA ? String(draft.budgetFCFA) : "");
    setRegion((hasDraft && draft?.region) || (isAuthenticated() && user.region) || "Dakar");
    setTimeframe((hasDraft && draft?.timeframe) || DEFAULT_TIMEFRAME);
    setSelectedOptions((hasDraft && draft?.options) || []);
    setFullName((hasDraft && draft?.userName) || (isAuthenticated() ? user.fullName || "" : ""));
    setPhone(formatSenegalPhone((hasDraft && draft?.userPhone) || (isAuthenticated() ? user.phone || "" : "")));
    setEmail((hasDraft && draft?.userEmail) || (isAuthenticated() ? user.email || "" : ""));
    setStep(0);
    setErrors({});
    setSubmitError(null);
    setQuoteCreated(null);
  }, [isOpen, defaultPole, defaultServiceTitle, configuredProjectTypes]);

  const loggedIn = isAuthenticated();
  const projectTypeOptions = categoryOptions(configuredProjectTypes, projectType).map(({ value, label }) => ({
    value,
    label,
  }));
  const availableOptions = POLE_OPTIONS_MAP[pole] || POLE_OPTIONS_MAP.SOLUTIONS_NUMERIQUES;
  const budgetFCFA = budget && Number.isFinite(Number(budget)) ? Number(budget) : undefined;
  const values = {
    pole,
    serviceTitle,
    projectType,
    description,
    options: selectedOptions,
    budgetFCFA: budget,
    timeframe,
    region,
    userName: fullName,
    userPhone: phone,
    userEmail: email,
  };

  const toggleOption = (opt: string) =>
    setSelectedOptions((cur) => (cur.includes(opt) ? cur.filter((o) => o !== opt) : [...cur, opt]));

  /** Valide une étape avec le schéma du contrat ; focus sur le premier champ en erreur. */
  const validateStep = (s: number): boolean => {
    const res = validate(STEP_SCHEMAS[s], values);
    setErrors(res.errors);
    if (!res.ok) {
      const first = Object.keys(res.errors)[0];
      requestAnimationFrame(() => document.querySelector<HTMLElement>(`[name="${CSS.escape(first)}"]`)?.focus());
    }
    return res.ok;
  };

  const validateAll = () => {
    for (let s = 0; s < STEP_SCHEMAS.length; s++) {
      if (!validateStep(s)) {
        setStep(s);
        return null;
      }
    }
    return {
      ...validate(quoteProjectSchema, values).data!,
      ...validate(quoteDetailsSchema, values).data!,
      ...validate(quoteContactSchema, values).data!,
    };
  };

  const goNext = () => {
    if (validateStep(step)) setStep((s) => Math.min(s + 1, STEPS.length - 1));
  };

  const submit = async () => {
    setSubmitError(null);
    const data = validateAll();
    if (!data) return;

    // Visiteur : on garde la saisie (validée), la connexion finalisera l'envoi.
    if (!isAuthenticated()) {
      quoteDraft.save({ ...data, projectType: data.projectType } as Parameters<typeof quoteDraft.save>[0]);
      handleClose();
      onOpenAuthModal?.();
      return;
    }

    setIsSubmitting(true);
    try {
      const outcome = await sendQuoteRequest(data);
      if (!outcome.ok) {
        if (outcome.fieldErrors && Object.keys(outcome.fieldErrors).length) {
          setErrors(outcome.fieldErrors);
          const firstField = Object.keys(outcome.fieldErrors)[0];
          const target = STEP_FIELDS.findIndex((fields) => fields.includes(firstField));
          if (target >= 0) setStep(target);
        }
        setSubmitError(outcome.error || "La demande n'a pas pu être enregistrée. Réessayez.");
        return;
      }
      setQuoteCreated(outcome.quote?.id ?? null);
    } finally {
      setIsSubmitting(false);
    }
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (step < STEPS.length - 1) goNext();
    else void submit();
  };

  return {
    step,
    setStep,
    pole,
    setPole,
    serviceTitle,
    setServiceTitle,
    projectType,
    setProjectType,
    projectTypeOptions,
    timeframe,
    setTimeframe,
    selectedOptions,
    setSelectedOptions,
    budget,
    setBudget,
    description,
    setDescription,
    region,
    setRegion,
    fullName,
    setFullName,
    phone,
    setPhone,
    email,
    setEmail,
    errors,
    isSubmitting,
    submitError,
    quoteCreated,
    handleClose,
    loggedIn,
    availableOptions,
    budgetFCFA,
    toggleOption,
    onSubmit,
  };
}

export type QuoteFormState = ReturnType<typeof useQuoteForm>;
