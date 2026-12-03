import { ArrowDownToLine } from "lucide-react";
import { PriceDisplay, CellText, type DataTableColumn } from "@/shared/ui";
import { WORKSPACE_LIMITS, type ProPayoutDTO } from "@/services/api/contract/domains/workspace";
import { formatDate, paymentLabel } from "@/shared/utils/format";
import { BusinessStatus } from "@/shared/components/workspace/overviewHelpers";
import type { PayoutMethod } from "../../../hooks/useProDashboard";

export const MIN_PAYOUT = WORKSPACE_LIMITS.minPayoutFCFA;
export const METHODS: { id: PayoutMethod; label: string }[] = [
  { id: "WAVE", label: "Wave" },
  { id: "ORANGE_MONEY", label: "Orange Money" },
  { id: "FREE_MONEY", label: "Free Money" },
];

export const localPhone = (p?: string) => (p || "").replace(/^\+?221\s*/, "").trim();

/** Colonnes de l'historique des retraits. */
export const payoutColumns: DataTableColumn<ProPayoutDTO>[] = [
  {
    key: "payout",
    header: "Retrait",
    primary: true,
    render: (p) => (
      <CellText
        icon={<ArrowDownToLine className="h-4 w-4" />}
        title={paymentLabel(p.paymentMethod) || "Mobile Money"}
        sub={p.transactionRef}
      />
    ),
  },
  { key: "date", header: "Date", render: (p) => formatDate(p.requestedAt) || "—" },
  { key: "phone", header: "Numéro", render: (p) => p.phone || "—" },
  { key: "amount", header: "Montant", render: (p) => <PriceDisplay amountFcfa={p.amountFCFA} /> },
  { key: "status", header: "Statut", aside: true, render: (p) => <BusinessStatus status={p.status} /> },
];
