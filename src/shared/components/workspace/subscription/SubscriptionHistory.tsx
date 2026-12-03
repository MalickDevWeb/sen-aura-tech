/** Historique des abonnements d'un profil (du plus récent au plus ancien). */
import React from "react";
import { BadgeCheck } from "lucide-react";
import type { SubscriptionRowDTO } from "@/services/api/contract/domains/abonnements";
import { Badge, CellText, DataTable, PriceDisplay, type DataTableColumn } from "@/shared/ui";
import { formatDate, paymentLabel } from "@/shared/utils/format";
import { CYCLE_LABELS, SUBSCRIPTION_STATUS, subscriptionEnd } from "./labels";

const columns: DataTableColumn<SubscriptionRowDTO>[] = [
  {
    key: "plan",
    header: "Formule",
    primary: true,
    render: (s) => (
      <CellText
        icon={<BadgeCheck className="h-4 w-4" />}
        title={s.plan_name}
        sub={`Demandé le ${formatDate(s.created_at) || "—"}`}
      />
    ),
  },
  { key: "cycle", header: "Périodicité", render: (s) => CYCLE_LABELS[s.billing_cycle] ?? s.billing_cycle },
  { key: "price", header: "Montant", render: (s) => <PriceDisplay amountFcfa={s.price_fcfa} free="Gratuit" /> },
  {
    key: "method",
    header: "Paiement prévu",
    hideOnMobile: true,
    render: (s) => paymentLabel(s.payment_method) || "—",
  },
  { key: "end", header: "Échéance", render: (s) => formatDate(subscriptionEnd(s) ?? undefined) || "—" },
  {
    key: "status",
    header: "Statut",
    aside: true,
    render: (s) => <Badge tone={SUBSCRIPTION_STATUS[s.status].tone}>{SUBSCRIPTION_STATUS[s.status].label}</Badge>,
  },
];

export const SubscriptionHistory: React.FC<{ rows: SubscriptionRowDTO[] }> = ({ rows }) => (
  <section aria-labelledby="subscription-history" className="space-y-3">
    <h4 id="subscription-history" className="text-[15px] font-bold text-navy-900">
      Historique de l'abonnement
    </h4>
    <DataTable
      label="Historique de l'abonnement"
      rows={rows}
      rowKey={(s) => s.id}
      columns={columns}
      empty={{ title: "Aucun abonnement pour ce profil" }}
    />
  </section>
);
