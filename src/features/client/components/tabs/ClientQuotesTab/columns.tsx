import { FileText } from "lucide-react";
import { PriceDisplay, CellText, type DataTableColumn } from "@/shared/ui";
import { formatDate, poleLabel } from "@/shared/utils/format";
import { BusinessStatus } from "@/shared/components/workspace/overviewHelpers";
import { QUOTE_STATUS_LABELS } from "@/domains/devis";
import { hasProposal } from "./helpers";
import { QuotePaymentBadge } from "./QuotePayment";

/** Colonnes du tableau « Mes demandes de devis ». */
export const quoteColumns: DataTableColumn<any>[] = [
  {
    key: "quote",
    header: "Devis",
    primary: true,
    render: (q) => (
      <CellText
        icon={<FileText className="h-4 w-4" />}
        title={q.serviceTitle || "Demande de devis"}
        sub={[q.id, poleLabel(q.pole)].filter(Boolean).join(" · ")}
      />
    ),
  },
  { key: "date", header: "Date", render: (q) => formatDate(q.createdAt) || "—" },
  {
    key: "amount",
    header: "Montant",
    render: (q) =>
      hasProposal(q) && (q.proposalAmountFCFA || q.budgetFCFA) ? (
        <PriceDisplay amountFcfa={q.proposalAmountFCFA || q.budgetFCFA} />
      ) : q.budgetFCFA ? (
        <span className="text-ink-600">
          Budget <PriceDisplay amountFcfa={q.budgetFCFA} className="font-semibold" />
        </span>
      ) : (
        <span className="text-ink-500">Proposition à venir</span>
      ),
  },
  {
    key: "status",
    header: "Statut",
    aside: true,
    render: (q) => (
      <span className="flex flex-col items-start gap-1">
        <BusinessStatus status={q.status} labels={QUOTE_STATUS_LABELS} />
        <QuotePaymentBadge quote={q} />
      </span>
    ),
  },
];
