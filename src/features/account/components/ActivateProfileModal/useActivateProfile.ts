import { useCallback, useEffect, useRef, useState } from "react";
import { getSession, sessionActions } from "@/shared/shell";
import type { ProfileType } from "@/services/api/contracts";
import { PROFILES_METADATA } from "@/config/profilesConfig";
import { PAYMENT_METHODS, PROFESSIONS, SELECTABLE, type Step } from "./constants";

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
  const [paymentMethod, setPaymentMethod] = useState<(typeof PAYMENT_METHODS)[number]["id"]>("WAVE");
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState("");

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

  useEffect(() => {
    const plans = PROFILES_METADATA[selectedType]?.subscriptionPlans || [];
    setSelectedPlanId((plans.find((p) => p.popular) || plans[0])?.id || "");
  }, [selectedType]);

  const meta = PROFILES_METADATA[selectedType] || PROFILES_METADATA.PROFESSIONAL;
  const plan = meta.subscriptionPlans.find((p) => p.id === selectedPlanId) || meta.subscriptionPlans[0];
  const priceToPay = isFreeTrialMode ? 0 : billingCycle === "YEARLY" ? plan.priceYearlyFCFA : plan.priceMonthlyFCFA;

  const handleActivate = async () => {
    setIsProcessing(true);
    setError("");
    try {
      await sessionActions.activateProfile(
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
      setStep(4);
    } catch (e: any) {
      setError(e?.message || "La demande d'activation n'a pas pu être enregistrée.");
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
    priceToPay,
    handleActivate,
  };
}

export type ActivateProfileState = ReturnType<typeof useActivateProfile>;
