import React from "react";
import { Briefcase } from "lucide-react";
import { Card, EmptyState, DataTable, PriceDisplay } from "@/shared/ui";
import { AmbassadorCommissionDTO } from "@/services/api/contracts";
import { AmbassadorStatusBadge } from "../../../components/AmbassadorStatusBadge";
import { formatDate } from "@/shared/utils/format";

/** Projets signés issus des prospects de l'ambassadeur (une commission par contrat). */
export const AmbassadorProjectsTab: React.FC<{ commissions: AmbassadorCommissionDTO[]; isLoading: boolean }> = ({
  commissions,
  isLoading,
}) => {
  const rows = [...commissions].sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
  return (
    <div className="space-y-5">
      <p className="text-[14.5px] text-ink-600">
        Les contrats signés grâce à vos prospects, avec le montant et la commission calculée automatiquement.
      </p>
      <Card>
        <DataTable
          frame="inset"
          label="Projets signés"
          rows={rows}
          rowKey={(c) => c.id}
          columns={[
            {
              key: "client",
              header: "Client",
              render: (c) => (
                <div>
                  <p className="font-semibold text-navy-900">{c.clientName || "—"}</p>
                  {c.projectName && <p className="line-clamp-1 text-[12.5px] text-ink-600">{c.projectName}</p>}
                </div>
              ),
            },
            {
              key: "amount",
              header: "Montant signé",
              align: "right",
              render: (c) => (
                <PriceDisplay variant="amount" amountFcfa={c.projectAmountFCFA} className="whitespace-nowrap" />
              ),
            },
            {
              key: "rate",
              header: "Taux",
              align: "center",
              render: (c) => <span className="font-semibold">{c.commissionRatePercent} %</span>,
            },
            {
              key: "commission",
              header: "Ma commission",
              align: "right",
              render: (c) => (
                <PriceDisplay
                  variant="amount"
                  amountFcfa={c.commissionAmountFCFA}
                  className="whitespace-nowrap text-gold-700!"
                />
              ),
            },
            {
              key: "date",
              header: "Signé le",
              render: (c) => <span className="whitespace-nowrap text-ink-600">{formatDate(c.createdAt) || "—"}</span>,
            },
            {
              key: "status",
              header: "Commission",
              align: "center",
              render: (c) => <AmbassadorStatusBadge status={c.status} />,
            },
          ]}
          empty={
            <EmptyState
              icon={<Briefcase className="h-5 w-5" />}
              title={isLoading ? "Chargement…" : "Aucun projet signé pour le moment"}
              text={
                isLoading
                  ? undefined
                  : "Dès qu'un de vos prospects signe un contrat, il apparaît ici avec votre commission."
              }
            />
          }
        />
      </Card>
    </div>
  );
};
