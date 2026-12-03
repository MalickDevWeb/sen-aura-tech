/** Carte d'une formule du catalogue (prix servis par le serveur) — activation, renouvellement, « Mon abonnement ». */
import React from "react";
import { Check } from "lucide-react";
import type { SubscriptionPlanDTO } from "@/services/api/contract/domains/abonnements";
import { Badge, PriceDisplay } from "@/shared/ui";

export const PlanCard: React.FC<{
  plan: SubscriptionPlanDTO;
  cycle?: "MONTHLY" | "YEARLY";
  selected?: boolean;
  current?: boolean;
  action?: React.ReactNode;
  onSelect?: () => void;
}> = ({ plan, cycle = "MONTHLY", selected, current, action, onSelect }) => {
  const price = cycle === "YEARLY" ? plan.priceYearlyFCFA : plan.priceMonthlyFCFA;
  const body = (
    <>
      <div className="flex items-start justify-between gap-2">
        <h4 className="text-[15px] font-bold text-navy-900">{plan.name}</h4>
        {current ? (
          <Badge tone="success">Actuelle</Badge>
        ) : plan.popular ? (
          <Badge tone="gold">{plan.badge || "Populaire"}</Badge>
        ) : null}
      </div>
      <p className="mt-2">
        <PriceDisplay amountFcfa={price} className="text-[22px]" free="Gratuit" />
        {price > 0 && <span className="text-[13px] text-ink-500"> / {cycle === "YEARLY" ? "an" : "mois"}</span>}
      </p>
      {plan.trialDays > 0 && (
        <p className="text-[12.5px] font-semibold text-gold-700">{plan.trialDays} jours d'essai gratuit</p>
      )}
      <p className="mt-2 text-[13px] text-ink-600">{plan.description}</p>
      <ul className="mt-3 space-y-1.5 text-[13px] text-ink-700">
        {plan.features.map((f) => (
          <li key={f} className="flex items-start gap-2">
            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success-500" aria-hidden="true" />
            <span>{f}</span>
          </li>
        ))}
      </ul>
      {action && <div className="mt-auto pt-4">{action}</div>}
    </>
  );
  const tone = selected || current ? "border-navy-900 ring-1 ring-navy-900" : plan.popular ? "border-gold-500" : "";
  return onSelect ? (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={!!selected}
      className={`flex h-full flex-col rounded-2xl border border-ink-100 bg-white p-4 text-left shadow-card transition-shadow hover:shadow-raised ${tone}`}
    >
      {body}
    </button>
  ) : (
    <div className={`flex h-full flex-col rounded-2xl border border-ink-100 bg-white p-4 shadow-card ${tone}`}>
      {body}
    </div>
  );
};

/** Grille des formules (3 colonnes sur ordinateur). */
export const PlanGrid: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="grid grid-cols-1 gap-3 md:grid-cols-3">{children}</div>
);
