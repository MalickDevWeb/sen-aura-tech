import React, { useState } from "react";
import { useCan } from "@/shared/shell";
import { Check, Wallet } from "lucide-react";
import { Button, Card, CardHeader, Chips, EmptyState, DataTable, PriceDisplay } from "@/shared/ui";
import { AmbassadorCommissionDTO, AmbassadorPayoutDTO } from "@/services/api/contracts";
import { AmbassadorStatusBadge } from "../../../components/AmbassadorStatusBadge";
import { formatDate, paymentLabel } from "@/shared/utils/format";

interface AdminPayoutsTabProps {
  payouts: AmbassadorPayoutDTO[];
  commissions: AmbassadorCommissionDTO[];
  isLoading: boolean;
  onProcess: (payout: AmbassadorPayoutDTO) => void;
}

type CommFilter = "ALL" | "COMMISSION_VALIDEE" | "PAYE" | "EN_ATTENTE_PAIEMENT_CLIENT";

/** Demandes de retrait à verser et grand livre des commissions. */
export const AdminPayoutsTab: React.FC<AdminPayoutsTabProps> = ({ payouts, commissions, isLoading, onProcess }) => {
  const [filter, setFilter] = useState<CommFilter>("ALL");
  const canProcess = useCan("ambassadeurs.retraits", "valider");
  const pending = payouts
    .filter((p) => p.status === "EN_ATTENTE")
    .sort((a, b) => a.requestedAt.localeCompare(b.requestedAt));
  const done = payouts
    .filter((p) => p.status !== "EN_ATTENTE")
    .sort((a, b) => (b.processedAt || b.requestedAt).localeCompare(a.processedAt || a.requestedAt));
  const ledger = commissions
    .filter((c) => filter === "ALL" || c.status === filter)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader title={`Retraits à verser (${pending.length})`} />
        <DataTable
          frame="inset"
          label="Demandes de retrait en attente"
          rows={pending}
          rowKey={(p) => p.id}
          columns={[
            {
              key: "who",
              header: "Ambassadeur",
              render: (p) => (
                <div>
                  <p className="font-semibold text-navy-900">{p.ambassadorName}</p>
                  <p className="text-[12px] text-ink-500">{p.ambassadorId}</p>
                </div>
              ),
            },
            { key: "method", header: "Moyen", render: (p) => `${paymentLabel(p.payoutMethod)} · ${p.payoutPhone}` },
            {
              key: "date",
              header: "Demandé le",
              render: (p) => formatDate(p.requestedAt) || "—",
              className: "whitespace-nowrap",
            },
            {
              key: "amount",
              header: "Montant",
              align: "right",
              render: (p) => <PriceDisplay variant="amount" amountFcfa={p.amountFCFA} className="whitespace-nowrap" />,
            },
            {
              key: "action",
              header: "Action",
              align: "right",
              render: (p) =>
                canProcess && (
                  <Button size="sm" onClick={() => onProcess(p)} icon={<Check className="h-4 w-4" />}>
                    Marquer versé
                  </Button>
                ),
            },
          ]}
          empty={
            <EmptyState
              icon={<Wallet className="h-5 w-5" />}
              title={isLoading ? "Chargement…" : "Aucun retrait en attente"}
              text={isLoading ? undefined : "Toutes les demandes ont été traitées."}
            />
          }
        />
      </Card>

      {done.length > 0 && (
        <Card>
          <CardHeader title="Retraits traités" />
          <DataTable
            frame="inset"
            label="Retraits traités"
            rows={done}
            rowKey={(p) => p.id}
            columns={[
              {
                key: "who",
                header: "Ambassadeur",
                render: (p) => <span className="font-semibold">{p.ambassadorName}</span>,
              },
              { key: "method", header: "Moyen", render: (p) => paymentLabel(p.payoutMethod) },
              {
                key: "ref",
                header: "Référence",
                render: (p) => <span className="text-[12.5px] text-ink-600">{p.transactionRef || "—"}</span>,
              },
              {
                key: "date",
                header: "Versé le",
                render: (p) => formatDate(p.processedAt) || "—",
                className: "whitespace-nowrap",
              },
              {
                key: "amount",
                header: "Montant",
                align: "right",
                render: (p) => (
                  <PriceDisplay variant="amount" amountFcfa={p.amountFCFA} className="whitespace-nowrap" />
                ),
              },
              {
                key: "status",
                header: "Statut",
                align: "center",
                render: (p) => <AmbassadorStatusBadge status={p.status} />,
              },
            ]}
          />
        </Card>
      )}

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
    </div>
  );
};
