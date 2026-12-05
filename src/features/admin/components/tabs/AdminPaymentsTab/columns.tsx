/** Paiements (admin) : colonnes des encaissements et des reversements. */
import React from "react";
import type { PaymentDTO, PayoutDTO } from "@/services/api/contract/domains/payments.schemas";
import { formatCurrency } from "@/config/constants";
import type { DataTableColumn } from "@/shared/ui";
import { StatusBadge } from "@/shared/ui";
import { timeAgo } from "@/shared/utils/format";
import { paymentLabel } from "@/services/payments";
import {
  PAYMENT_PURPOSE_LABELS,
  PAYOUT_METHOD_LABELS,
  PAYOUT_ORIGIN_LABELS,
  PaymentStatusBadge,
} from "@/shared/components/payment";

const twoLines = (main: React.ReactNode, sub?: React.ReactNode) => (
  <span className="block min-w-0">
    <span className="block truncate font-semibold text-navy-900">{main}</span>
    {sub && <span className="block truncate text-[12.5px] text-ink-600">{sub}</span>}
  </span>
);

export const paymentColumns: DataTableColumn<PaymentDTO>[] = [
  {
    key: "payer",
    header: "Payeur",
    primary: true,
    render: (p) => twoLines(p.payerName, p.payerPhone || "Compte client"),
  },
  {
    key: "object",
    header: "Objet",
    render: (p) => twoLines(`${PAYMENT_PURPOSE_LABELS[p.purpose]} ${p.objectLabel ?? p.objectReference}`, p.reference),
  },
  {
    key: "amount",
    header: "Montant",
    className: "whitespace-nowrap",
    render: (p) =>
      twoLines(
        formatCurrency(p.amountFCFA),
        p.refundedFCFA > 0 ? `Remboursé : ${formatCurrency(p.refundedFCFA)}` : undefined,
      ),
  },
  {
    key: "method",
    header: "Moyen",
    render: (p) => twoLines(paymentLabel(p.method), p.operatorReference),
  },
  {
    key: "status",
    header: "Statut",
    render: (p) => <PaymentStatusBadge status={p.status} refundRequired={p.refundRequired} />,
  },
  { key: "date", header: "Mise à jour", hideOnMobile: true, render: (p) => timeAgo(p.updatedAt) || "—" },
];

export const payoutColumns: DataTableColumn<PayoutDTO>[] = [
  {
    key: "beneficiary",
    header: "Bénéficiaire",
    primary: true,
    render: (p) =>
      twoLines(
        p.beneficiaryName || p.beneficiaryRef || p.beneficiaryId || "—",
        [PAYOUT_ORIGIN_LABELS[p.origin], p.number].filter(Boolean).join(" · "),
      ),
  },
  {
    key: "amount",
    header: "Montant",
    className: "whitespace-nowrap",
    render: (p) => <span className="font-semibold">{formatCurrency(p.amountFCFA)}</span>,
  },
  {
    key: "method",
    header: "Versement",
    render: (p) => twoLines(PAYOUT_METHOD_LABELS[p.method], p.phone || p.bankAccount),
  },
  { key: "status", header: "Statut", render: (p) => <StatusBadge status={p.status} /> },
  {
    key: "ref",
    header: "Référence / motif",
    hideOnMobile: true,
    render: (p) => <span className="line-clamp-2 text-[13px]">{p.transactionRef || p.notes || "—"}</span>,
  },
  { key: "date", header: "Demande", hideOnMobile: true, render: (p) => timeAgo(p.requestedAt) || "—" },
];
