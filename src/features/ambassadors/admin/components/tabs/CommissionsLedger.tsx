/** Commissions & retraits (admin) : grand livre des commissions du programme (ambassadeurs.commissions : lire). */
import React, { useState } from "react";
import { Wallet } from "lucide-react";
import { Card, Chips, EmptyState, DataTable, PriceDisplay } from "@/shared/ui";
import type { AmbassadorCommissionDTO } from "@/services/api/contracts";
import { AmbassadorStatusBadge } from "../../../components/AmbassadorStatusBadge";

type CommFilter = "ALL" | "COMMISSION_VALIDEE" | "PAYE" | "EN_ATTENTE_PAIEMENT_CLIENT";

export const CommissionsLedger: React.FC<{ commissions: AmbassadorCommissionDTO[]; isLoading: boolean }> = ({
  commissions,
  isLoading,
}) => {
  const [filter, setFilter] = useState<CommFilter>("ALL");
  const ledger = commissions
    .filter((c) => filter === "ALL" || c.status === filter)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return (
    <Card>
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <h3 className="text-[16px] font-bold text-navy-900">Grand livre des commissions</h3>
        <Chips<CommFilter>
          items={[
            { id: "ALL", label: `Toutes (${commissions.length})` },
            { id: "COMMISSION_VALIDEE", label: "Validées" },
            { id: "PAYE", label: "Payées" },
            { id: "EN_ATTENTE_PAIEMENT_CLIENT", label: "En attente client" },
          ]}
          value={filter}
          onChange={setFilter}
        />
      </div>
      <DataTable
        frame="inset"
        label="Grand livre des commissions"
        rows={ledger}
        rowKey={(c) => c.id}
        columns={[
          {
            key: "project",
            header: "Projet",
            render: (c) => (
              <div>
                <p className="font-semibold text-navy-900">{c.clientName || "—"}</p>
                <p className="line-clamp-1 text-[12.5px] text-ink-600">{c.projectName}</p>
              </div>
            ),
          },
          { key: "amb", header: "Ambassadeur", render: (c) => c.ambassadorName || c.ambassadorId },
          {
            key: "amount",
            header: "Montant projet",
            align: "right",
            render: (c) => (
              <PriceDisplay variant="amount" amountFcfa={c.projectAmountFCFA} className="whitespace-nowrap" />
            ),
          },
          { key: "rate", header: "Taux", align: "center", render: (c) => `${c.commissionRatePercent} %` },
          {
            key: "comm",
            header: "Commission",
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
            key: "status",
            header: "Statut",
            align: "center",
            render: (c) => <AmbassadorStatusBadge status={c.status} />,
          },
        ]}
        empty={
          <EmptyState icon={<Wallet className="h-5 w-5" />} title={isLoading ? "Chargement…" : "Aucune commission"} />
        }
      />
    </Card>
  );
};
