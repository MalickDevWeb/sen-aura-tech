import React from "react";
import { BadgeCheck, Clock3, Wallet } from "lucide-react";
import { Button, Card, CardHeader, EmptyState, StatCard, DataTable, PriceDisplay } from "@/shared/ui";
import type { AmbassadorCommissionDTO, AmbassadorPayoutDTO } from "@/services/api/contracts";
import type { AmbassadorKpis } from "../../hooks/useAmbassador";
import { AmbassadorStatusBadge } from "../../../components/AmbassadorStatusBadge";
import { formatDate, paymentLabel } from "@/shared/utils/format";

interface AmbassadorCommissionsTabProps {
  commissions: AmbassadorCommissionDTO[];
  payouts: AmbassadorPayoutDTO[];
  kpis: AmbassadorKpis;
  isLoading: boolean;
  onWithdrawRequest: () => void;
}

export const AmbassadorCommissionsTab: React.FC<AmbassadorCommissionsTabProps> = ({
  commissions,
  payouts,
  kpis,
  isLoading,
  onWithdrawRequest,
}) => {
  const rows = [...commissions].sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-5 rounded-2xl bg-navy-900 p-6 shadow-card sm:flex-row sm:items-center sm:justify-between lg:p-8">
        <div>
          <p className="text-[13.5px] font-medium text-on-strong/75">Solde disponible au retrait</p>
          <PriceDisplay
            variant="amount"
            amountFcfa={isLoading ? 0 : kpis.availableFCFA}
            className="mt-1 block font-display text-[30px] text-gold-400!"
          />
          <p className="mt-1 text-[13px] text-on-strong/70">
            Commissions acquises, moins les retraits versés ou en cours. Retrait par Wave, Orange Money ou virement.
          </p>
        </div>
        <Button
          variant="secondary"
          size="lg"
          onClick={onWithdrawRequest}
          disabled={isLoading || kpis.availableFCFA <= 0}
          icon={<Wallet className="h-4 w-4" />}
          className="shrink-0"
        >
          Demander un retrait
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          tone="gold"
          icon={<Wallet className="h-5 w-5" />}
          value={<PriceDisplay variant="amount" amountFcfa={kpis.totalEarnedFCFA} />}
          label="Total gagné"
        />
        <StatCard
          tone="success"
          icon={<BadgeCheck className="h-5 w-5" />}
          value={<PriceDisplay variant="amount" amountFcfa={kpis.paidFCFA} />}
          label="Déjà versé"
        />
        <StatCard
          tone="info"
          icon={<Clock3 className="h-5 w-5" />}
          value={<PriceDisplay variant="amount" amountFcfa={kpis.pendingFCFA} />}
          label="En attente client"
        />
        <StatCard
          tone="navy"
          icon={<Wallet className="h-5 w-5" />}
          value={<PriceDisplay variant="amount" amountFcfa={kpis.requestedFCFA} />}
          label="Retraits en cours"
        />
      </div>

      <Card>
        <CardHeader title="Historique des commissions" />
        <DataTable
          frame="inset"
          label="Historique des commissions"
          rows={rows}
          rowKey={(c) => c.id}
          columns={[
            {
              key: "project",
              header: "Projet",
              render: (c) => (
                <div>
                  <p className="font-semibold text-navy-900">{c.projectName || c.clientName || "—"}</p>
                  <p className="text-[12.5px] text-ink-600">Réf. {c.id}</p>
                </div>
              ),
            },
            { key: "rate", header: "Taux", align: "center", render: (c) => `${c.commissionRatePercent} %` },
            {
              key: "amount",
              header: "Commission",
              align: "right",
              render: (c) => (
                <PriceDisplay variant="amount" amountFcfa={c.commissionAmountFCFA} className="whitespace-nowrap" />
              ),
            },
            {
              key: "paid",
              header: "Versement",
              render: (c) =>
                c.status === "PAYE" ? (
                  <span className="text-ink-700">
                    {paymentLabel(c.payoutMethod || c.paymentMethod) || "—"}
                    {c.paidAt && <span className="text-ink-500"> · {formatDate(c.paidAt)}</span>}
                  </span>
                ) : (
                  <span className="text-ink-400">—</span>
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
            <EmptyState
              icon={<Wallet className="h-5 w-5" />}
              title={isLoading ? "Chargement…" : "Aucune commission pour le moment"}
              text={isLoading ? undefined : "Vos commissions apparaissent ici dès qu'un projet apporté est signé."}
            />
          }
        />
      </Card>
      <Card>
        <CardHeader title="Mes retraits" />
        <DataTable
          frame="inset"
          label="Mes demandes de retrait"
          rows={payouts}
          rowKey={(p) => p.id}
          columns={[
            {
              key: "date",
              header: "Demandé le",
              render: (p) => <span className="whitespace-nowrap">{formatDate(p.requestedAt) || "—"}</span>,
            },
            {
              key: "method",
              header: "Moyen",
              render: (p) => `${paymentLabel(p.payoutMethod) || p.payoutMethod} · ${p.payoutPhone}`,
            },
            {
              key: "ref",
              header: "Référence du versement",
              render: (p) => (
                <span className="text-[12.5px] text-ink-600">
                  {p.transactionRef || (p.status === "REJETE" ? p.notes || "—" : "—")}
                </span>
              ),
            },
            {
              key: "amount",
              header: "Montant",
              align: "right",
              render: (p) => <PriceDisplay variant="amount" amountFcfa={p.amountFCFA} className="whitespace-nowrap" />,
            },
            {
              key: "status",
              header: "Statut",
              align: "center",
              render: (p) => <AmbassadorStatusBadge status={p.status} />,
            },
          ]}
          empty={
            <EmptyState
              icon={<Wallet className="h-5 w-5" />}
              title={isLoading ? "Chargement…" : "Aucune demande de retrait"}
            />
          }
        />
      </Card>
    </div>
  );
};
