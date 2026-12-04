/**
 * Règlement d'un devis accepté (espace client) : badge « Payé / Remboursé… » et étape de paiement partagée
 * (Wave ou Orange Money, objet QUOTE) tant qu'aucun paiement n'est confirmé. Le serveur encaisse le montant de la
 * proposition : le montant affiché n'est qu'un rappel.
 */
import React from "react";
import { CreditCard } from "lucide-react";
import { QUOTE_PAYMENT_LABELS, canPayQuote, type QuotePaymentStatus } from "@/domains/devis";
import type { QuoteRequestDTO } from "@/services/api/contract/types";
import { PaymentStep } from "@/shared/components/payment";
import { Badge, Notice, type BadgeTone } from "@/shared/ui";
import { formatDate } from "@/shared/utils/format";

const TONES: Record<QuotePaymentStatus, BadgeTone> = {
  EN_ATTENTE: "warning",
  PAYE: "success",
  PARTIELLEMENT_REMBOURSE: "info",
  REMBOURSE: "info",
};

/** Badge de règlement (devis VALIDE ou ANNULE seulement, quand le serveur le donne). */
export const QuotePaymentBadge: React.FC<{ quote: QuoteRequestDTO }> = ({ quote }) => {
  const status = quote.paymentStatus;
  if (!status || (quote.status !== "VALIDE" && quote.status !== "ANNULE")) return null;
  // Devis annulé jamais réglé : rien à régler, pas de badge « À régler ».
  if (quote.status === "ANNULE" && status === "EN_ATTENTE") return null;
  const label =
    status === "PAYE" && quote.paidAt ? `Payé le ${formatDate(quote.paidAt)}` : QUOTE_PAYMENT_LABELS[status];
  return <Badge tone={TONES[status]}>{label}</Badge>;
};

/** Bloc « Règlement » du détail : état du paiement, ou étape de paiement pour un devis accepté à régler. */
export const QuotePaymentPanel: React.FC<{ quote: QuoteRequestDTO }> = ({ quote }) => {
  if (quote.status === "ANNULE") {
    return (
      <Notice tone="warning" title={`Devis annulé${quote.cancelledAt ? ` le ${formatDate(quote.cancelledAt)}` : ""}`}>
        {quote.cancelReason ? `Motif : ${quote.cancelReason}` : "Ce devis a été annulé par SEN AURA TECH."}
        {quote.paymentStatus === "PAYE" &&
          " Votre paiement sera remboursé : notre équipe vous contacte pour le remboursement."}
        {quote.paymentStatus === "REMBOURSE" && " Votre paiement vous a été remboursé."}
        {quote.paymentStatus === "PARTIELLEMENT_REMBOURSE" && " Votre paiement vous a été remboursé en partie."}
      </Notice>
    );
  }
  if (quote.status !== "VALIDE") return null;
  if (!canPayQuote(quote)) {
    return quote.paymentStatus && quote.paymentStatus !== "EN_ATTENTE" ? (
      <Notice tone="success" title="Règlement">
        {quote.paymentStatus === "PAYE"
          ? `Devis réglé${quote.paidAt ? ` le ${formatDate(quote.paidAt)}` : ""}. Merci !`
          : `${QUOTE_PAYMENT_LABELS[quote.paymentStatus]}.`}
      </Notice>
    ) : null;
  }
  return (
    <section aria-labelledby={`pay-${quote.id}`} className="rounded-2xl border border-gold-200 bg-gold-50 p-4">
      <h3 id={`pay-${quote.id}`} className="mb-3 flex items-center gap-2 text-[15px] font-bold text-navy-900">
        <CreditCard className="h-4 w-4" aria-hidden="true" />
        Régler ce devis
      </h3>
      <PaymentStep purpose="QUOTE" reference={quote.id} amountFCFA={quote.proposalAmountFCFA ?? 0} />
    </section>
  );
};
