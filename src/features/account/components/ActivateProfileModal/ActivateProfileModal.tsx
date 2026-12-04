/**
 * Activation d'un profil professionnel (Vendeur, Prestataire, Formateur) sur le compte unique :
 * 1. choix du profil, 2. informations d'activité, 3. formule (catalogue et prix servis par le serveur : GET /api/v1/abonnements/formules),
 * 4. confirmation. La demande est enregistrée via store.activateProfile (POST /api/profiles) au statut « en attente
 * de validation » ; une formule payante se règle aussitôt (étape de paiement partagée, objet SUBSCRIPTION), un essai
 * gratuit démarre quand l'admin valide le profil (422 si indisponible : la case essai est décochée).
 */
import React from "react";
import type { ProfileType } from "@/services/api/contracts";
import { Dialog, Notice } from "@/shared/ui";
import { STEP_TITLES } from "./constants";
import { useActivateProfile } from "./useActivateProfile";
import { ActivationFooter } from "./ActivationFooter";
import { StepActivity, StepChooseProfile, StepDone } from "./ProfileSteps";
import { StepPlan } from "./StepPlan";

interface ActivateProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialProfile?: ProfileType;
  /** Conservé pour compatibilité ; les prix suivent la devise de l'en-tête */
  currency?: string;
  onSuccess?: (activatedProfile: ProfileType) => void;
}

export const ActivateProfileModal: React.FC<ActivateProfileModalProps> = ({
  isOpen,
  onClose,
  initialProfile,
  onSuccess,
}) => {
  const a = useActivateProfile(initialProfile, onClose);
  const { step, close, error } = a;

  return (
    <Dialog
      open={isOpen}
      onClose={close}
      size={step === 3 ? "xl" : "lg"}
      title={STEP_TITLES[step]}
      description={step < 4 ? `Étape ${step} sur 3 · un seul compte pour toutes vos activités` : undefined}
      footer={<ActivationFooter a={a} onSuccess={onSuccess} />}
    >
      {error && (
        <Notice tone="error" className="mb-4">
          {error}
        </Notice>
      )}

      {step === 1 && <StepChooseProfile a={a} />}

      {step === 2 && <StepActivity a={a} />}

      {step === 3 && <StepPlan a={a} />}

      {step === 4 && <StepDone a={a} />}
    </Dialog>
  );
};
