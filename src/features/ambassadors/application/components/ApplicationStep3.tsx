import React from "react";
import { Check, ShieldCheck } from "lucide-react";
import { CONTACT_DOMAINS } from "../../constants/program";
import type { ApplicationErrors, ApplicationForm } from "../hooks/useAmbassadorApplication";

interface ApplicationStep3Props {
  formData: ApplicationForm;
  errors: ApplicationErrors;
  handleDomainToggle: (domainId: string) => void;
}

/** Étape 3 — secteurs dans lesquels le candidat a des contacts. */
export const ApplicationStep3: React.FC<ApplicationStep3Props> = ({ formData, errors, handleDomainToggle }) => (
  <div className="space-y-4">
    <fieldset aria-describedby={errors.contactDomains ? "amb-domains-error" : undefined}>
      <legend className="mb-2 text-[13px] font-semibold text-navy-900">
        Secteurs dans lesquels vous avez des contacts <span className="text-danger-500">*</span>
      </legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {CONTACT_DOMAINS.map((dom) => {
          const checked = formData.contactDomains.includes(dom.id);
          return (
            <button
              key={dom.id}
              type="button"
              name="contactDomains"
              role="checkbox"
              aria-checked={checked}
              onClick={() => handleDomainToggle(dom.id)}
              className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-3 text-left text-[13.5px] font-medium transition-colors ${
                checked
                  ? "border-navy-900 bg-navy-50 text-navy-900"
                  : "border-ink-200 bg-white text-ink-700 hover:border-ink-300"
              }`}
            >
              <span>{dom.label}</span>
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${checked ? "border-navy-900 bg-navy-900 text-on-strong" : "border-ink-300 bg-white"}`}
              >
                {checked && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
              </span>
            </button>
          );
        })}
      </div>
      {errors.contactDomains && (
        <p id="amb-domains-error" className="mt-2 text-[12.5px] text-danger-500">
          {errors.contactDomains}
        </p>
      )}
    </fieldset>

    <p className="flex items-start gap-2.5 rounded-xl bg-gold-50 p-3.5 text-[13px] leading-relaxed text-ink-700">
      <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-gold-700" aria-hidden="true" />
      Plus vos secteurs sont ciblés, plus vite vos prospects sont vérifiés et protégés sous votre matricule
      d'ambassadeur.
    </p>
  </div>
);
