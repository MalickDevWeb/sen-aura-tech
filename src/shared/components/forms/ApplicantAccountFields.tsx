import React, { useEffect, useRef } from "react";
import { KeyRound, UserCheck } from "lucide-react";
import { Notice, PinInput } from "@/shared/ui";
import { ACCOUNT_EXISTS_MESSAGE, type ApplicantAccount } from "@/shared/hooks/useApplicantAccount";

/**
 * Bloc « compte » des formulaires de candidature (ambassadeur, partenaire) : code PIN pour créer le compte,
 * code PIN du compte existant, ou rappel que la candidature sera liée au compte connecté.
 * Les champs s'appellent `pin` et `confirmPin` : le formulaire peut y placer le curseur en cas d'erreur.
 */
export const ApplicantAccountFields: React.FC<{ account: ApplicantAccount }> = ({ account }) => {
  if (!account.needsAccount) {
    if (!account.isLoggedIn) return null;
    return (
      <p className="flex items-start gap-2.5 rounded-xl border border-navy-100 bg-navy-50 p-3.5 text-[13.5px] text-navy-900">
        <UserCheck className="mt-0.5 h-4 w-4 shrink-0 text-navy-700" aria-hidden="true" />
        <span>
          Connecté en tant que <strong>{account.user.fullName || account.user.phone}</strong> : votre candidature sera
          liée à votre compte.
        </span>
      </p>
    );
  }

  if (account.mode === "login") return <ExistingAccountPin account={account} />;

  return (
    <fieldset className="rounded-2xl border border-ink-200 bg-ink-50 p-4">
      <legend className="sr-only">Votre compte SEN AURA TECH</legend>
      <p className="flex items-center gap-2 text-[14px] font-bold text-navy-900" aria-hidden="true">
        <KeyRound className="h-4 w-4 text-gold-700" />
        Votre compte SEN AURA TECH
      </p>
      <p className="mt-1 text-[12.5px] leading-relaxed text-ink-600">
        Ce code vous servira à vous connecter pour suivre votre candidature.
      </p>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <PinInput
          key="create"
          name="pin"
          label="Code PIN (4 chiffres)"
          required
          maxLength={4}
          autoComplete="new-password"
          placeholder="••••"
          value={account.pin}
          error={account.errors.pin}
          onChange={(e) => account.setPin(e.target.value)}
        />
        <PinInput
          name="confirmPin"
          label="Confirmer le code PIN"
          required
          maxLength={4}
          autoComplete="new-password"
          placeholder="••••"
          value={account.confirmPin}
          error={account.errors.confirmPin}
          onChange={(e) => account.setConfirmPin(e.target.value)}
        />
      </div>
    </fieldset>
  );
};

/** Numéro déjà inscrit : code PIN du compte, curseur placé dessus dès l'affichage. */
const ExistingAccountPin: React.FC<{ account: ApplicantAccount }> = ({ account }) => {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    ref.current?.focus();
  }, []);
  return (
    <div className="space-y-3">
      <Notice tone="warning">{ACCOUNT_EXISTS_MESSAGE}</Notice>
      <PinInput
        ref={ref}
        name="pin"
        label="Votre code PIN"
        required
        maxLength={4}
        autoComplete="current-password"
        placeholder="••••"
        value={account.pin}
        error={account.errors.pin}
        onChange={(e) => account.setPin(e.target.value)}
      />
    </div>
  );
};
