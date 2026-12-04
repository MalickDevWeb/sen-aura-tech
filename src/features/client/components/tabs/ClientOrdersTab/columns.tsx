import { ShoppingBag } from "lucide-react";
import type { ClientOrderDTO } from "@/services/api/contract/domains/workspace";
import { PriceDisplay, CellText, type DataTableColumn } from "@/shared/ui";
import { formatDate, paymentLabel } from "@/shared/utils/format";
import { BusinessStatus } from "@/shared/components/workspace/overviewHelpers";
import { CANCEL_REASON_LABELS } from "@/domains/commerce";

const itemsSummary = (o: ClientOrderDTO) =>
  o.items
    .map((it) => it.product.name)
    .filter(Boolean)
    .join(", ");

const itemsCount = (o: ClientOrderDTO) => o.items.reduce((n, it) => n + it.quantity, 0);

/** Colonnes du tableau « Mes commandes boutique ». */
export const orderColumns: DataTableColumn<any>[] = [
  {
    key: "order",
    header: "Commande",
    primary: true,
    render: (o) => (
      <CellText
        icon={<ShoppingBag className="h-4 w-4" />}
        title={`Commande #${o.id}`}
        sub={itemsSummary(o) || "Boutique SEN AURA TECH"}
      />
    ),
  },
  { key: "date", header: "Date", render: (o) => formatDate(o.createdAt) || "—" },
  { key: "items", header: "Articles", render: (o) => itemsCount(o) },
  { key: "total", header: "Total", render: (o) => <PriceDisplay amountFcfa={o.totalFCFA} /> },
  { key: "payment", header: "Paiement", hideOnMobile: true, render: (o) => paymentLabel(o.paymentMethod) || "—" },
  {
    key: "status",
    header: "Statut",
    aside: true,
    render: (o: ClientOrderDTO) => (
      <span className="inline-flex flex-col items-end gap-0.5">
        <BusinessStatus status={o.status || o.paymentStatus} />
        {o.status === "ANNULEE" && o.cancelReason && (
          <span className="text-[11.5px] text-ink-500">{CANCEL_REASON_LABELS[o.cancelReason]}</span>
        )}
      </span>
    ),
  },
];
