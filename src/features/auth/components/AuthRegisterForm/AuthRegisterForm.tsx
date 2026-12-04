import React, { useState } from "react";
import { Lock } from "lucide-react";
import { Button } from "@/shared/ui/Button";
import { Notice } from "@/shared/ui/Notice";
import { AuthErrorAlert } from "../AuthErrorAlert";
import { authLinkClass } from "../authShared";
import type { AuthRegisterFormProps } from "./types";
import { useAuthRegisterForm } from "./useAuthRegisterForm";
import { readAmbassadorReferrer } from "@/services/api/endpoints/referral";
import { IdentityFieldset } from "./IdentityFieldset";
import { SecurityFieldset } from "./SecurityFieldset";

export const AuthRegisterForm: React.FC<AuthRegisterFormProps> = ({
  onSuccess,
  onClose,
  setError,
  error,
  onShowProRegisteredModal,
  switchToLogin,
  prefill,
}) => {
  const f = useAuthRegisterForm({ onSuccess, onClose, setError, error, onShowProRegisteredModal, prefill });
  const { fieldErrors, isSubmitting, handleSubmit } = f;
  // Parrain vérifié mémorisé depuis un lien ?amb= : joint à l'inscription (ignoré sans erreur s'il n'est pas retenu)
  const [referrer] = useState(readAmbassadorReferrer);

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      autoComplete="off"
      className="flex flex-col gap-5"
      aria-label="Création de compte"
    >
      {prefill?.unknownPhone && !error && (
        <Notice tone="info" title="Ce numéro n'a pas encore de compte">
          {prefill.pin ? "Votre numéro et votre code PIN sont repris. " : "Votre numéro est repris. "}
          {prefill.fullName ? "Vérifiez vos informations" : "Ajoutez votre nom"}
          {prefill.pin ? ", puis confirmez simplement votre code PIN." : ", puis choisissez votre code PIN."}
        </Notice>
      )}
      <AuthErrorAlert error={error} fieldErrors={fieldErrors} />

      <IdentityFieldset f={f} />

      <SecurityFieldset f={f} />

      {referrer?.name && (
        <p className="-mb-2 text-center text-[12.5px] text-ink-500">
          Parrainé par <span className="font-semibold text-navy-900">{referrer.name}</span>
        </p>
      )}

      <Button id="btn-auth-submit" type="submit" variant="secondary" size="lg" fullWidth loading={isSubmitting}>
        {isSubmitting ? "Vérification en cours…" : "Créer mon compte"}
      </Button>

      {switchToLogin && (
        <p className="text-center text-[14px] text-ink-600">
          Déjà un compte ?{" "}
          <button type="button" onClick={switchToLogin} className={authLinkClass}>
            Se connecter
          </button>
        </p>
      )}

      <p className="text-balance text-center text-[12px] text-ink-500">
        <Lock className="mr-1.5 inline h-3.5 w-3.5 align-[-2px] text-gold-600" aria-hidden="true" />
        Accès protégé par votre code PIN personnel · jamais affiché ni partagé
      </p>
    </form>
  );
};
