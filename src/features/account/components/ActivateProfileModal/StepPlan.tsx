import React from "react";
import { Notice, PriceDisplay } from "@/shared/ui";
import { PlanCard, PlanGrid, SUBSCRIPTION_PAYMENT_OPTIONS } from "@/shared/components/workspace/subscription";
import type { ActivateProfileState } from "./useActivateProfile";

/** Étape 3 : essai gratuit, périodicité, formule et moyen de paiement prévu. */
export const StepPlan: React.FC<{ a: ActivateProfileState }> = ({ a }) => {
  const { isFreeTrialMode, setIsFreeTrialMode, plan, plans, plansLoading, plansError, billingCycle, setBillingCycle } =
    a;
  const { selectedPlanId, setSelectedPlanId, paymentMethod, setPaymentMethod, priceToPay } = a;
  return (
    <div className="space-y-4">
      <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-gold-500 bg-gold-50 p-4">
        <input
          type="checkbox"
          checked={isFreeTrialMode}
          onChange={(e) => setIsFreeTrialMode(e.target.checked)}
          className="mt-0.5 h-4 w-4 accent-navy-900"
        />
        <span className="text-[14px] text-navy-900">
          <span className="font-semibold">Commencer par {plan?.trialDays || 30} jours d'essai gratuit</span>
          <span className="block text-[13px] text-ink-600">
            Sans engagement ni paiement : l'essai démarre quand l'équipe valide votre profil (un seul essai par profil).
          </span>
        </span>
      </label>

      {!isFreeTrialMode && (
        <div role="radiogroup" aria-label="Périodicité" className="inline-flex rounded-full border border-ink-200 p-1">
          {(["MONTHLY", "YEARLY"] as const).map((c) => (
            <button
              key={c}
              type="button"
              role="radio"
              aria-checked={billingCycle === c}
              onClick={() => setBillingCycle(c)}
              className={`h-8 rounded-full px-4 text-[13px] font-semibold ${billingCycle === c ? "bg-navy-900 text-on-strong" : "text-navy-900 hover:bg-ink-100"}`}
            >
              {c === "MONTHLY" ? "Mensuel" : "Annuel"}
            </button>
          ))}
        </div>
      )}

      {plansError && <Notice tone="error">{plansError}</Notice>}
      {plansLoading && <p className="text-[13px] text-ink-600">Chargement des formules…</p>}
      <PlanGrid>
        {plans.map((p) => (
          <PlanCard
            key={p.id}
            plan={p}
            cycle={billingCycle}
            selected={selectedPlanId === p.id}
            onSelect={() => setSelectedPlanId(p.id)}
          />
        ))}
      </PlanGrid>

      {!isFreeTrialMode && (
        <fieldset>
          <legend className="mb-1 text-[13px] font-semibold text-navy-900">Moyen de paiement prévu</legend>
          <div className="grid grid-cols-2 gap-2">
            {SUBSCRIPTION_PAYMENT_OPTIONS.map((m) => (
              <label
                key={m.id}
                className={`flex cursor-pointer items-center justify-center rounded-xl border px-3 py-2.5 text-[13px] font-semibold ${paymentMethod === m.id ? "border-navy-900 bg-navy-50 text-navy-900" : "border-ink-200 text-ink-700 hover:bg-ink-50"}`}
              >
                <input
                  type="radio"
                  name="activation-payment"
                  value={m.id}
                  checked={paymentMethod === m.id}
                  onChange={() => setPaymentMethod(m.id)}
                  className="sr-only"
                />
                {m.label}
              </label>
            ))}
          </div>
          <p className="mt-2 text-[12.5px] text-ink-600">
            Montant : <PriceDisplay amountFcfa={priceToPay} className="text-[13px]" /> /{" "}
            {billingCycle === "YEARLY" ? "an" : "mois"}. Vous réglez par Wave ou Orange Money juste après l'envoi de la
            demande ; l'équipe valide ensuite votre profil.
          </p>
        </fieldset>
      )}
    </div>
  );
};
