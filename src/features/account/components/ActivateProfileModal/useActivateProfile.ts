import { useCallback, useEffect, useRef, useState } from "react";
import { getSession, sessionActions } from "@/shared/shell";
import type { ProfileType } from "@/services/api/contracts";
import { PROFILES_METADATA } from "@/config/profilesConfig";
import { useSubscriptionPlans, type SubscriptionPaymentOption } from "@/shared/components/workspace/subscription";
import type { SubscriptionRowDTO } from "@/services/api/contract/domains/abonnements";
import { PROFESSIONS, SELECTABLE, type Step } from "./constants";

/** État du parcours d'activation : étapes, informations d'activité, formule et envoi de la demande. */
export function useActivateProfile(initialProfile: ProfileType | undefined, onClose: () => void) {
  const preset = initialProfile && SELECTABLE.includes(initialProfile) ? initialProfile : undefined;
  const [step, setStep] = useState<Step>(preset ? 2 : 1);
  const [selectedType, setSelectedType] = useState<ProfileType>(preset ?? "PROFESSIONAL");

  const [displayName, setDisplayName] = useState(getSession().user.fullName || "");
  const [companyOrBoutiqueName, setCompanyOrBoutiqueName] = useState("");
  const [academyName, setAcademyName] = useState("");
  const [professionOrCategory, setProfessionOrCategory] = useState(PROFESSIONS[0].value);
  const [bioOrDescription, setBioOrDescription] = useState("");
  const [region, setRegion] = useState(getSession().user.region || "Dakar");

  const [billingCycle, setBillingCycle] = useState<"MONTHLY" | "YEARLY">("MONTHLY");
  const [selectedPlanId, setSelectedPlanId] = useState("");
  const [isFreeTrialMode, setIsFreeTrialMode] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState<SubscriptionPaymentOption>("WAVE");
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState("");
  /** Abonnement créé par le serveur (référence du paiement SUBSCRIPTION à l'étape 4). */
  const [created, setCreated] = useState<SubscriptionRowDTO | null>(null);

  // onClose stable pour la Dialog (évite de réinitialiser le focus à chaque rendu du parent).
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const close = useCallback(() => {
    if (!isProcessing) onCloseRef.current();
  }, [isProcessing]);

  useEffect(() => {
    if (preset) {
      setSelectedType(preset);
      setStep(2);
    }
  }, [preset]);

  // Catalogue servi par le serveur (prix fixés par lui) : toutes les formules, chargées une fois.
  const { plans: allPlans, loading: plansLoading, error: plansError } = useSubscriptionPlans();
  const plans = allPlans.filter((p) => p.profileType === selectedType);

  useEffect(() => {
    const ofType = allPlans.filter((p) => p.profileType === selectedType);
    setSelectedPlanId((ofType.find((p) => p.popular) || ofType[0])?.id || "");
  }, [selectedType, allPlans]);

  const meta = PROFILES_METADATA[selectedType] || PROFILES_METADATA.PROFESSIONAL;
  const plan = plans.find((p) => p.id === selectedPlanId) || plans[0];
  const priceToPay =
    isFreeTrialMode || !plan ? 0 : billingCycle === "YEARLY" ? plan.priceYearlyFCFA : plan.priceMonthlyFCFA;

  const handleActivate = async () => {
    if (!plan) return setError(plansError || "Les formules ne sont pas encore chargées : réessayez dans un instant.");
    setIsProcessing(true);
    setError("");
    try {
      const subscription = await sessionActions.activateProfile(
        selectedType,
        {
          displayName,
          companyOrBoutiqueName:
            selectedType === "VENDEUR" ? companyOrBoutiqueName || `Boutique ${displayName}` : undefined,
          academyName: selectedType === "FORMATEUR" ? academyName || `Academy ${displayName}` : undefined,
          professionOrCategory: selectedType === "PROFESSIONAL" ? professionOrCategory : undefined,
          bioOrDescription,
          region,
        },
        {
          planId: plan.id,
          planName: plan.name,
          billingCycle: isFreeTrialMode ? "MONTHLY" : billingCycle,
          priceFCFA: billingCycle === "YEARLY" && !isFreeTrialMode ? plan.priceYearlyFCFA : plan.priceMonthlyFCFA,
          paymentMethod: isFreeTrialMode ? "FREE" : paymentMethod,
          isTrial: isFreeTrialMode,
        },
      );
      setCreated(subscription);
      setStep(4);
    } catch (e) {
      const { message, status } = (e ?? {}) as { message?: string; status?: number };
      setError(message || "La demande d'activation n'a pas pu être enregistrée.");
      // 422 : essai indisponible pour cette formule ou déjà utilisé → choisir une formule payante.
      if (status === 422) setIsFreeTrialMode(false);
    } finally {
      setIsProcessing(false);
    }
  };

  return {
    step,
    setStep,
    selectedType,
    setSelectedType,
    displayName,
    setDisplayName,
    companyOrBoutiqueName,
    setCompanyOrBoutiqueName,
    academyName,
    setAcademyName,
    professionOrCategory,
    setProfessionOrCategory,
    bioOrDescription,
    setBioOrDescription,
    region,
    setRegion,
    billingCycle,
    setBillingCycle,
    selectedPlanId,
    setSelectedPlanId,
    isFreeTrialMode,
    setIsFreeTrialMode,
    paymentMethod,
    setPaymentMethod,
    isProcessing,
    error,
    onCloseRef,
    close,
    meta,
    plan,
    plans,
    allPlans,
    plansLoading,
    plansError,
    priceToPay,
    created,
    handleActivate,
  };
}

export type ActivateProfileState = ReturnType<typeof useActivateProfile>;
