import React from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import type { ProfileType } from "@/services/api/contracts";
import { Button } from "@/shared/ui";
import type { ActivateProfileState } from "./useActivateProfile";

/** Boutons du bas de la fenêtre, selon l'étape. */
export const ActivationFooter: React.FC<{
  a: ActivateProfileState;
  onSuccess?: (activatedProfile: ProfileType) => void;
}> = ({ a, onSuccess }) => {
  const { step, setStep, displayName, isProcessing, isFreeTrialMode, plan, handleActivate, onCloseRef, selectedType } =
    a;
  return step === 1 ? (
    <Button iconRight={<ArrowRight className="h-4 w-4" />} onClick={() => setStep(2)}>
      Continuer
    </Button>
  ) : step === 2 ? (
    <>
      <Button variant="ghost" icon={<ArrowLeft className="h-4 w-4" />} onClick={() => setStep(1)}>
        Retour
      </Button>
      <Button iconRight={<ArrowRight className="h-4 w-4" />} onClick={() => setStep(3)} disabled={!displayName.trim()}>
        Choisir la formule
      </Button>
    </>
  ) : step === 3 ? (
    <>
      <Button
        variant="ghost"
        icon={<ArrowLeft className="h-4 w-4" />}
        onClick={() => setStep(2)}
        disabled={isProcessing}
      >
        Retour
      </Button>
      <Button variant="secondary" loading={isProcessing} onClick={handleActivate} disabled={!plan}>
        {isFreeTrialMode ? `Demander l'essai de ${plan?.trialDays || 30} jours` : "Envoyer ma demande"}
      </Button>
    </>
  ) : (
    <Button
      onClick={() => {
        onCloseRef.current();
        onSuccess?.(selectedType);
      }}
    >
      Retour à mon espace
    </Button>
  );
};
