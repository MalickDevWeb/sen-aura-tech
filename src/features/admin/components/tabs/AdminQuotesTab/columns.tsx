/** Devis (admin) : colonnes du tableau des demandes. */
import React from "react";
import type { QuoteRequestDTO } from "@/services/api/contracts";
import { formatCurrency } from "@/config/constants";
import type { DataTableColumn } from "@/shared/ui";
import { BusinessStatus } from "@/shared/components/workspace/overviewHelpers";
import { POLE_LABELS, formatDate } from "@/shared/utils/format";
import { QUOTE_PAYMENT_LABELS, QUOTE_STATUS_LABELS } from "@/domains/devis";

export const quoteColumns = (currency: "FCFA" | "EUR"): DataTableColumn<QuoteRequestDTO>[] => [
  {
    key: "quote",
    header: "Devis",
    primary: true,
    render: (q) => (
      <span className="block min-w-0 max-w-[15rem] 2xl:max-w-[22rem]">
        <span className="block truncate font-semibold text-navy-900" title={q.serviceTitle}>
          {q.serviceTitle}
        </span>
        <span className="block text-[12.5px] text-ink-600">
          {q.id} · {POLE_LABELS[q.pole] ?? q.pole}
        </span>
      </span>
    ),
  },
  {
    key: "client",
    header: "Client",
    render: (q) => (
      <span className="block">
        <span className="block font-semibold">{q.userName}</span>
        <span className="block whitespace-nowrap text-[12.5px] text-ink-600">{q.userPhone}</span>
      </span>
    ),
  },
  {
    key: "amount",
    header: "Montant",
    className: "whitespace-nowrap",
    render: (q) =>
      q.proposalAmountFCFA ? (
        <span className="block">
          <span className="block font-semibold">{formatCurrency(q.proposalAmountFCFA, currency)}</span>
          <span className="block text-[12px] text-ink-600">Proposition</span>
        </span>
      ) : q.budgetFCFA ? (
        <span className="block">
          <span className="block">{formatCurrency(q.budgetFCFA, currency)}</span>
          <span className="block text-[12px] text-ink-600">Budget client</span>
        </span>
      ) : (
        <span className="text-ink-500">—</span>
      ),
  },
  {
    key: "status",
    header: "Statut",
    aside: true,
    render: (q) => (
      <span className="flex flex-col items-start gap-1">
        <BusinessStatus status={q.status} labels={QUOTE_STATUS_LABELS} />
        {q.paymentStatus && q.paymentStatus !== "EN_ATTENTE" && (
          <span className="whitespace-nowrap text-[12px] font-semibold text-navy-800">
            {QUOTE_PAYMENT_LABELS[q.paymentStatus]}
          </span>
        )}
        {q.createdAt && (
          <span className="whitespace-nowrap text-[12px] text-ink-600">Reçu le {formatDate(q.createdAt)}</span>
        )}
      </span>
    ),
  },
];
