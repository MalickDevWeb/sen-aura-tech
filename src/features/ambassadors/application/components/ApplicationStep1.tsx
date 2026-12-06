import React from "react";
import { Input, Select } from "@/shared/ui";
import { ApplicantAccountFields } from "@/shared/components/forms/ApplicantAccountFields";
import type { ApplicantAccount } from "@/shared/hooks/useApplicantAccount";
import { COUNTRIES } from "../../constants/program";
import type { ApplicationErrors, ApplicationForm } from "../hooks/useAmbassadorApplication";

export interface ApplicationStepProps {
  formData: ApplicationForm;
  errors: ApplicationErrors;
  update: <K extends keyof ApplicationForm>(field: K, value: ApplicationForm[K]) => void;
}

/** Étape 1 — identité, coordonnées et compte du candidat (code PIN si pas encore connecté). */
export const ApplicationStep1: React.FC<ApplicationStepProps & { account: ApplicantAccount; withAccount: boolean }> = ({
  formData,
  errors,
  update,
  account,
  withAccount,
}) => (
  <div className="space-y-4">
    <div className="grid gap-4 sm:grid-cols-2">
      <Input
        name="firstName"
        label="Prénom"
        required
        autoComplete="given-name"
        value={formData.firstName}
        onChange={(e) => update("firstName", e.target.value)}
        error={errors.firstName}
        placeholder="Ex. Awa"
      />
      <Input
        name="lastName"
        label="Nom"
        required
        autoComplete="family-name"
        value={formData.lastName}
        onChange={(e) => update("lastName", e.target.value)}
        error={errors.lastName}
        placeholder="Ex. Diop"
      />
    </div>
    <div className="grid gap-4 sm:grid-cols-2">
      <Input
        name="email"
        label="Email"
        type="email"
        required
        autoComplete="email"
        value={formData.email}
        onChange={(e) => update("email", e.target.value)}
        error={errors.email}
        placeholder="awa.diop@exemple.sn"
      />
      <Input
        name="phone"
        label="Téléphone / WhatsApp"
        type="tel"
        inputMode="tel"
        required
        autoComplete="tel"
        value={formData.phone}
        onChange={(e) => update("phone", e.target.value)}
        error={errors.phone}
        placeholder="+221 77 000 00 00"
      />
    </div>
    <div className="grid gap-4 sm:grid-cols-2">
      <Select
        name="country"
        label="Pays"
        required
        options={COUNTRIES}
        value={formData.country}
        onChange={(e) => update("country", e.target.value)}
      />
      <Input
        name="city"
        label="Ville"
        required
        autoComplete="address-level2"
        value={formData.city}
        onChange={(e) => update("city", e.target.value)}
        error={errors.city}
        placeholder="Dakar, Thiès, Saint-Louis…"
      />
    </div>
    {withAccount || !account.needsAccount ? (
      <ApplicantAccountFields account={account} />
    ) : (
      <p className="rounded-xl bg-ink-50 p-3.5 text-[13px] leading-relaxed text-ink-700">
        Numéro hors Sénégal : votre candidature part sans compte en ligne. L'équipe vous recontacte après son étude.
      </p>
    )}
    <div>
      <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-ink-200 bg-ink-50 p-3.5 text-[13.5px] text-ink-700">
        <input
          name="termsAccepted"
          type="checkbox"
          checked={formData.termsAccepted}
          onChange={(e) => update("termsAccepted", e.target.checked)}
          aria-invalid={!!errors.termsAccepted || undefined}
          aria-describedby={errors.termsAccepted ? "amb-terms-error" : undefined}
          className="mt-0.5 h-4 w-4 shrink-0 accent-navy-900"
        />
        <span>
          J'accepte les conditions générales du Programme Ambassadeurs SEN AURA TECH et la politique de commission.
        </span>
      </label>
      {errors.termsAccepted && (
        <p id="amb-terms-error" className="mt-1 text-[12.5px] text-danger-500">
          {errors.termsAccepted}
        </p>
      )}
    </div>
  </div>
);
