/** Paiements : libellés et pastilles de statut, communs au payeur, à la page de retour et à l'administration. */
import React from "react";
import { Badge, type BadgeTone } from "@/shared/ui";
import type { PaymentDTO, PayoutDTO } from "@/services/api/contract/domains/payments.schemas";

export const PAYMENT_STATUS: Record<PaymentDTO["status"], { label: string; tone: BadgeTone }> = {
  EN_ATTENTE: { label: "En attente", tone: "warning" },
  CONFIRME: { label: "Confirmé", tone: "success" },
  ECHOUE: { label: "Échoué", tone: "danger" },
  ANNULE: { label: "Annulé", tone: "neutral" },
  PARTIELLEMENT_REMBOURSE: { label: "Remboursé en partie", tone: "info" },
  REMBOURSE: { label: "Remboursé", tone: "info" },
};

export const PAYMENT_PURPOSE_LABELS: Record<PaymentDTO["purpose"], string> = {
  ORDER: "Commande",
  COURSE: "Formation",
  INVOICE: "Facture",
  SUBSCRIPTION: "Abonnement",
  QUOTE: "Devis",
  SERVICE: "Prestation",
  DONATION: "Don",
};

export const CONFIRMED_BY_LABELS: Record<NonNullable<PaymentDTO["confirmedBy"]>, string> = {
  ADMIN: "par SEN AURA TECH",
  OPERATEUR: "par l'opérateur",
  CONTEXTE_ORIGINE: "à la validation",
};

export const PAYOUT_ORIGIN_LABELS: Record<PayoutDTO["origin"], string> = {
  ACADEMY: "Formateur",
  PRESTATIONS: "Prestataire",
  AMBASSADEURS: "Ambassadeur",
  PARTENAIRES: "Partenaire",
};

export const PAYOUT_METHOD_LABELS: Record<PayoutDTO["method"], string> = {
  WAVE: "Wave",
  ORANGE_MONEY: "Orange Money",
  FREE_MONEY: "Free Money",
  VIREMENT: "Virement",
};

export const PaymentStatusBadge: React.FC<{ status: PaymentDTO["status"]; refundRequired?: boolean }> = ({
  status,
  refundRequired,
}) => (
  <span className="inline-flex flex-wrap gap-1">
    <Badge tone={PAYMENT_STATUS[status].tone}>{PAYMENT_STATUS[status].label}</Badge>
    {refundRequired && <Badge tone="danger">À rembourser</Badge>}
  </span>
);
