/**
 * Régler une demande d'abonnement EN ATTENTE DE PAIEMENT (souscription ou renouvellement) : étape de paiement
 * partagée, objet SUBSCRIPTION, référence = identifiant de l'abonnement. Le montant est celui fixé par le serveur ;
 * l'abonnement passe « Active » dès que le paiement est confirmé.
 */
import React from "react";
import type { SubscriptionRowDTO } from "@/services/api/contract/domains/abonnements";
import { PaymentStep } from "@/shared/components/payment";
import { Button, Dialog, PriceDisplay } from "@/shared/ui";
import { CYCLE_LABELS, operatorOf } from "./labels";

interface PaySubscriptionDialogProps {
  subscription: SubscriptionRowDTO | null;
  onClose: () => void;
  /** Titre (ex. « Renouvellement enregistré ») */
  title?: string;
}

export const PaySubscriptionDialog: React.FC<PaySubscriptionDialogProps> = ({ subscription, onClose, title }) => (
  <Dialog
    open={!!subscription}
    onClose={onClose}
    size="md"
    title={title || "Régler mon abonnement"}
    description="Paiement par Wave ou Orange Money : l'abonnement est activé dès la confirmation du paiement."
    footer={
      <Button variant="ghost" onClick={onClose}>
        Payer plus tard
      </Button>
    }
  >
    {subscription && (
      <div className="space-y-4">
        <p className="text-[14px] text-ink-700">
          Formule <span className="font-semibold text-navy-900">{subscription.plan_name}</span> (
          {CYCLE_LABELS[subscription.billing_cycle] ?? subscription.billing_cycle}) :{" "}
          <PriceDisplay amountFcfa={subscription.price_fcfa} className="text-[14px]" />.
          <span className="block text-[12.5px] text-ink-500">Référence : {subscription.id}</span>
        </p>
        <PaymentStep
          purpose="SUBSCRIPTION"
          reference={subscription.id}
          amountFCFA={subscription.price_fcfa}
          defaultMethod={operatorOf(subscription.payment_method)}
        />
      </div>
    )}
  </Dialog>
);
