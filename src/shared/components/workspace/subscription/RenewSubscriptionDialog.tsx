/**
 * Renouvellement d'un abonnement : formule (catalogue du serveur), périodicité et moyen de paiement prévu.
 * POST /api/v1/abonnements/abonnements/:id/renouvellement → nouvel abonnement EN ATTENTE DE PAIEMENT.
 * Le paiement se fait juste après, par l'étape de paiement partagée (PaySubscriptionDialog).
 */
import React, { useState } from "react";
import { subscriptionsApi } from "@/services/api/endpoints/abonnements";
import {
  subscriptionRenewSchema,
  type SubscriptionPlanDTO,
  type SubscriptionRowDTO,
} from "@/services/api/contract/domains/abonnements";
import { validate } from "@/shared/validation";
import { Button, Chips, Dialog, Notice, PriceDisplay } from "@/shared/ui";
import { PlanCard, PlanGrid } from "./PlanCard";
import { SUBSCRIPTION_PAYMENT_OPTIONS, type SubscriptionPaymentOption } from "./labels";

type Cycle = "MONTHLY" | "YEARLY";

interface RenewSubscriptionDialogProps {
  open: boolean;
  onClose: () => void;
  subscription: SubscriptionRowDTO;
  plans: SubscriptionPlanDTO[];
  /** Formule proposée d'emblée (ex. carte « Choisir cette formule ») */
  initialPlanId?: string;
  onRenewed: (subscription: SubscriptionRowDTO) => void;
}

export const RenewSubscriptionDialog: React.FC<RenewSubscriptionDialogProps> = (props) => {
  const { open, onClose, subscription, plans, initialPlanId, onRenewed } = props;
  const paid = plans.filter((p) => p.priceMonthlyFCFA > 0);
  const start =
    paid.find((p) => p.id === initialPlanId) ??
    paid.find((p) => p.id === subscription.plan_id) ??
    paid.find((p) => p.popular) ??
    paid[0];
  const [planId, setPlanId] = useState(start?.id ?? "");
  const [cycle, setCycle] = useState<Cycle>(subscription.billing_cycle === "YEARLY" ? "YEARLY" : "MONTHLY");
  const known = SUBSCRIPTION_PAYMENT_OPTIONS.find((m) => m.id === subscription.payment_method);
  const [method, setMethod] = useState<SubscriptionPaymentOption>(known?.id ?? "WAVE");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const plan = paid.find((p) => p.id === planId);
  const amount = plan ? (cycle === "YEARLY" ? plan.priceYearlyFCFA : plan.priceMonthlyFCFA) : 0;

  const submit = async () => {
    const v = validate(subscriptionRenewSchema, { planId, billingCycle: cycle, paymentMethod: method });
    if (!v.ok) return setError(Object.values(v.errors)[0] || "Formule d'abonnement invalide.");
    setBusy(true);
    setError("");
    const r = await subscriptionsApi.renew(subscription.id, v.data);
    setBusy(false);
    if (!r.ok || !r.data) return setError(r.error || "Le renouvellement n'a pas pu être enregistré.");
    onRenewed(r.data.subscription);
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={() => !busy && onClose()}
      size="xl"
      title="Renouveler mon abonnement"
      description="Choisissez la formule et la périodicité : la nouvelle période démarre à la fin de l'actuelle."
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Annuler
          </Button>
          <Button variant="secondary" loading={busy} onClick={submit} disabled={!plan}>
            Demander le renouvellement
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {error && <Notice tone="error">{error}</Notice>}
        <Chips
          items={[
            { id: "MONTHLY", label: "Mensuel" },
            { id: "YEARLY", label: "Annuel" },
          ]}
          value={cycle}
          onChange={(c) => setCycle(c as Cycle)}
        />
        <PlanGrid>
          {paid.map((p) => (
            <PlanCard
              key={p.id}
              plan={p}
              cycle={cycle}
              selected={p.id === planId}
              current={p.id === subscription.plan_id && p.id !== planId}
              onSelect={() => setPlanId(p.id)}
            />
          ))}
        </PlanGrid>
        <fieldset>
          <legend className="mb-2 text-[13px] font-semibold text-navy-900">Moyen de paiement prévu</legend>
          <Chips
            items={SUBSCRIPTION_PAYMENT_OPTIONS.map((m) => ({ id: m.id, label: m.label }))}
            value={method}
            onChange={(m) => setMethod(m as SubscriptionPaymentOption)}
          />
        </fieldset>
        <p className="text-[13px] text-ink-600">
          Montant : <PriceDisplay amountFcfa={amount} className="text-[13.5px]" /> /{" "}
          {cycle === "YEARLY" ? "an" : "mois"}. Votre demande sera enregistrée « en attente de paiement » ; vous la
          réglez aussitôt par Wave ou Orange Money et l'abonnement est prolongé dès que le paiement est confirmé.
        </p>
      </div>
    </Dialog>
  );
};
