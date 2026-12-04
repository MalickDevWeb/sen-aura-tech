import React from "react";
import { useCan } from "@/shared/shell";
import { Check, Wallet } from "lucide-react";
import { Button, Card, CardHeader, EmptyState, DataTable, PriceDisplay } from "@/shared/ui";
import { AmbassadorCommissionDTO, AmbassadorPayoutDTO } from "@/services/api/contracts";
import { AmbassadorStatusBadge } from "../../../components/AmbassadorStatusBadge";
import { formatDate, paymentLabel } from "@/shared/utils/format";
import { CommissionsLedger } from "./CommissionsLedger";

interface AdminPayoutsTabProps {
  payouts: AmbassadorPayoutDTO[];
  commissions: AmbassadorCommissionDTO[];
  isLoading: boolean;
  onProcess: (payout: AmbassadorPayoutDTO) => void;
  /** Sections lisibles par la session : retraits (ambassadeurs.retraits), grand livre (ambassadeurs.commissions). */
  show: { payouts: boolean; commissions: boolean };
}

/** Demandes de retrait à verser et grand livre des commissions. */
export const AdminPayoutsTab: React.FC<AdminPayoutsTabProps> = ({
  payouts,
  commissions,
  isLoading,
  onProcess,
  show,
}) => {
  const canProcess = useCan("ambassadeurs.retraits", "valider");
  const pending = payouts
    .filter((p) => p.status === "EN_ATTENTE")
    .sort((a, b) => a.requestedAt.localeCompare(b.requestedAt));
  const done = payouts
    .filter((p) => p.status !== "EN_ATTENTE")
    .sort((a, b) => (b.processedAt || b.requestedAt).localeCompare(a.processedAt || a.requestedAt));

  return (
    <div className="space-y-6">
      {show.payouts && (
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
                render: (p) => (
                  <PriceDisplay variant="amount" amountFcfa={p.amountFCFA} className="whitespace-nowrap" />
                ),
              },
              // Colonne absente sans « ambassadeurs.retraits : valider »
              ...(canProcess
                ? [
                    {
                      key: "action",
                      header: "Action",
                      align: "right" as const,
                      render: (p: AmbassadorPayoutDTO) => (
                        <Button size="sm" onClick={() => onProcess(p)} icon={<Check className="h-4 w-4" />}>
                          Marquer versé
                        </Button>
                      ),
                    },
                  ]
                : []),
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
      )}

      {show.payouts && done.length > 0 && (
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

      {show.commissions && <CommissionsLedger commissions={commissions} isLoading={isLoading} />}
    </div>
  );
};
