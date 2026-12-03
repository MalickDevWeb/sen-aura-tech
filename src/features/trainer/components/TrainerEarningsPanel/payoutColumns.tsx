/** Libellés des versements et colonnes de l'historique des versements. */
import React from "react";
import { formatCurrency } from "@/config/constants";
import { Badge, type DataTableColumn } from "@/shared/ui";
import { formatDate } from "@/shared/utils/format";
import type { TrainerPayoutDTO } from "@/services/api/endpoints/trainer";

export const METHOD_LABEL: Record<TrainerPayoutDTO["method"], string> = {
  WAVE: "Wave",
  ORANGE_MONEY: "Orange Money",
  VIREMENT: "Virement bancaire",
};
export const STATUS: Record<TrainerPayoutDTO["status"], { tone: "success" | "warning" | "danger"; label: string }> = {
  PAYE: { tone: "success", label: "Versé" },
  EN_ATTENTE: { tone: "warning", label: "En attente" },
  REJETE: { tone: "danger", label: "Rejeté" },
};

export const buildPayoutColumns = (currency: "FCFA" | "EUR"): DataTableColumn<TrainerPayoutDTO>[] => [
  {
    key: "date",
    header: "Demande",
    primary: true,
    render: (p) => <span className="font-semibold text-navy-900">{formatDate(p.requestedAt)}</span>,
  },
  {
    key: "amount",
    header: "Montant",
    align: "right",
    render: (p) => <span className="font-semibold">{formatCurrency(p.amountFCFA, currency)}</span>,
  },
  { key: "method", header: "Moyen", render: (p) => `${METHOD_LABEL[p.method]} · ${p.phone}` },
  {
    key: "status",
    header: "Statut",
    aside: true,
    render: (p) => <Badge tone={STATUS[p.status].tone}>{STATUS[p.status].label}</Badge>,
  },
];
