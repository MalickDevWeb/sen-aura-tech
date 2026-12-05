/** Reversements (admin) : « Prévenir sur WhatsApp » le bénéficiaire quand son retrait est payé ou rejeté. */
import React from "react";
import { formatCurrency } from "@/config/constants";
import type { PayoutDTO } from "@/services/api/contract/domains/payments.schemas";
import { payoutPaidMessage, payoutRejectedMessage } from "@/services/notifications";
import { PAYOUT_METHOD_LABELS } from "@/shared/components/payment";
import { WhatsAppNotifyButton, whatsAppNotifyAction } from "@/shared/components/WhatsAppNotifyButton";

/** Message selon la décision ; vide tant que le retrait est à traiter. */
export function payoutDecisionMessage(p: PayoutDTO): string {
  const name = p.beneficiaryName || "";
  const amount = formatCurrency(p.amountFCFA);
  if (p.status === "PAYE")
    return payoutPaidMessage(name, amount, PAYOUT_METHOD_LABELS[p.method] ?? p.method, p.transactionRef);
  if (p.status === "REJETE") return payoutRejectedMessage(name, amount, p.notes);
  return "";
}

/** Bouton du bandeau de succès, juste après la décision. */
export const payoutNotifyButton = (p: PayoutDTO) => (
  <WhatsAppNotifyButton phone={p.phone} message={payoutDecisionMessage(p)} />
);

/** Action de ligne : prévenir plus tard le bénéficiaire d'un retrait payé ou rejeté. */
export const payoutNotifyRowAction = whatsAppNotifyAction<PayoutDTO>((p) => p.phone, payoutDecisionMessage);
