/** En-tête « Mon abonnement » : formule en cours, statut, échéance, demande en attente et bouton Renouveler. */
import React from "react";
import { RefreshCw, Wallet } from "lucide-react";
import { isTrialRequest, type SubscriptionRowDTO } from "@/services/api/contract/domains/abonnements";
import { Badge, Button, Notice, PriceDisplay } from "@/shared/ui";
import { formatDate } from "@/shared/utils/format";
import { CYCLE_LABELS, isPayable, subscriptionEnd, subscriptionStatus } from "./labels";

interface CurrentSubscriptionProps {
  title: string;
  current?: SubscriptionRowDTO;
  pending?: SubscriptionRowDTO;
  /** Texte quand le profil n'a aucun abonnement */
  emptyText: string;
  onRenew?: () => void;
  /** Régler la demande en attente (étape de paiement) */
  onPay?: () => void;
}

export const CurrentSubscription: React.FC<CurrentSubscriptionProps> = ({
  title,
  current,
  pending,
  emptyText,
  onRenew,
  onPay,
}) => {
  const status = current ? subscriptionStatus(current) : undefined;
  const end = current ? subscriptionEnd(current) : null;
  const endLabel =
    current?.status === "TRIAL" ? "Fin de l'essai" : current?.status === "EXPIRED" ? "Expiré le" : "Échéance";
  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h3 className="text-[17px] font-bold text-navy-900">{title}</h3>
          {current ? (
            <dl className="mt-2 grid grid-cols-1 gap-x-6 gap-y-1 text-[13.5px] sm:grid-cols-3">
              <div>
                <dt className="text-ink-500">Formule</dt>
                <dd className="font-semibold text-navy-900">{current.plan_name}</dd>
              </div>
              <div>
                <dt className="text-ink-500">Tarif</dt>
                <dd className="text-navy-900">
                  <PriceDisplay amountFcfa={current.price_fcfa} className="text-[13.5px]" free="Gratuit" />
                  {current.price_fcfa > 0 && ` · ${CYCLE_LABELS[current.billing_cycle] ?? current.billing_cycle}`}
                </dd>
              </div>
              <div>
                <dt className="text-ink-500">{endLabel}</dt>
                <dd className="font-semibold text-navy-900">{formatDate(end) || "—"}</dd>
              </div>
            </dl>
          ) : (
            <p className="mt-1 text-[13.5px] text-ink-600">{emptyText}</p>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {status && <Badge tone={status.tone}>{status.label}</Badge>}
          {onRenew && (
            <Button size="sm" variant="secondary" icon={<RefreshCw className="h-4 w-4" />} onClick={onRenew}>
              Renouveler
            </Button>
          )}
        </div>
      </div>
      {pending && isTrialRequest(pending) && (
        <Notice tone="info">
          Essai gratuit « {pending.plan_name} » demandé le {formatDate(pending.created_at) || "—"} : il est en attente
          de validation et démarre dès que l'équipe SEN AURA TECH valide votre profil. Aucun paiement n'est demandé.
        </Notice>
      )}
      {pending && isPayable(pending) && (
        <Notice
          tone="warning"
          action={
            onPay && (
              <Button size="sm" variant="secondary" icon={<Wallet className="h-4 w-4" />} onClick={onPay}>
                Payer
              </Button>
            )
          }
        >
          Demande « {pending.plan_name} » ({CYCLE_LABELS[pending.billing_cycle] ?? pending.billing_cycle},{" "}
          <PriceDisplay amountFcfa={pending.price_fcfa} className="text-[13px]" />) en attente de paiement depuis le{" "}
          {formatDate(pending.created_at) || "—"}. Réglez-la par Wave ou Orange Money : l'abonnement est activé dès que
          le paiement est confirmé.
        </Notice>
      )}
    </div>
  );
};
