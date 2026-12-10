import React from "react";
import { Sparkles } from "lucide-react";
import type { UserRole } from "@/services/api/contracts";
import { BRAND_CONFIG } from "@/config/constants";
import { isRoleRegistrationOpen, useSystemConfig } from "@/config/system-config";
import { PinInput, Select } from "@/shared/ui/Form";
import { ROLE_OPTIONS, invalidBorder, legendClass, stepClass } from "./constants";
import type { AuthRegisterFormState } from "./useAuthRegisterForm";

/** Étape 2 : code PIN, région et type d'espace. */
export const SecurityFieldset: React.FC<{ f: AuthRegisterFormState }> = ({ f }) => {
  const {
    refs,
    pin,
    setPin,
    confirmPin,
    setConfirmPin,
    region,
    setRegion,
    selectedRole,
    setSelectedRole,
    fieldErrors,
    clearField,
  } = f;
  const config = useSystemConfig();
  const availableRoles = ROLE_OPTIONS.filter((r) => isRoleRegistrationOpen(config, r.value));
  const roleOptions = availableRoles.length > 0 ? availableRoles : ROLE_OPTIONS.slice(0, 1);
  const currentRole = roleOptions.some((r) => r.value === selectedRole) ? selectedRole : roleOptions[0].value;
  const isProRole = currentRole === "PROFESSIONAL" || currentRole === "FORMATEUR" || currentRole === "VENDEUR";
  return (
    <fieldset>
      <legend className={legendClass}>
        <span className={stepClass} aria-hidden="true">
          2
        </span>
        Sécurité & espace
      </legend>
      <div className="grid gap-4 sm:grid-cols-2">
        <PinInput
          ref={refs.pin}
          name="pin"
          label="Code PIN (4 chiffres)"
          required
          autoComplete="new-password"
          maxLength={4}
          value={pin}
          placeholder="••••"
          error={fieldErrors.pin || undefined}
          className={invalidBorder}
          onChange={(e) => {
            setPin(e.target.value.replace(/\D/g, "").slice(0, 4));
            clearField("pin");
          }}
        />
        <PinInput
          ref={refs.confirmPin}
          name="confirmPin"
          label="Confirmer le code PIN"
          required
          autoComplete="new-password"
          maxLength={4}
          value={confirmPin}
          placeholder="••••"
          error={fieldErrors.confirmPin || undefined}
          className={invalidBorder}
          onChange={(e) => {
            setConfirmPin(e.target.value.replace(/\D/g, "").slice(0, 4));
            clearField("confirmPin");
          }}
        />
        <Select
          name="region"
          label="Région"
          value={region}
          onChange={(e) => setRegion(e.target.value)}
          options={BRAND_CONFIG.regions.map((r) => ({ value: r, label: r }))}
        />
        <Select
          name="role"
          label="Type d'espace"
          value={currentRole}
          onChange={(e) => setSelectedRole(e.target.value as UserRole)}
          options={roleOptions}
        />
      </div>

      {isProRole && (
        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-gold-200 bg-gold-50 p-3.5">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-gold-700" aria-hidden="true" />
          <div>
            <p className="text-[13.5px] font-semibold text-navy-900">
              {selectedRole === "FORMATEUR"
                ? "Formateur Academy"
                : selectedRole === "VENDEUR"
                  ? "Boutique & Vendeur"
                  : "Prestataire Pro"}
            </p>
            <p className="mt-0.5 text-[12.5px] leading-relaxed text-ink-700">
              {selectedRole === "FORMATEUR"
                ? "Examen du profil par la direction avec notifications WhatsApp et Email."
                : selectedRole === "VENDEUR"
                  ? "Vérification de boutique avec notifications WhatsApp et Email."
                  : "Examen de conformité avec notifications WhatsApp et Email dès validation."}
            </p>
          </div>
        </div>
      )}
    </fieldset>
  );
};
