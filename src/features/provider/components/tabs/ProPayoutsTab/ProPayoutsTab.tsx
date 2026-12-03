import React from "react";
import { Wallet, ArrowDownToLine, TrendingUp, Send } from "lucide-react";
import { formatCurrency } from "@/config/constants";
import { Button, EmptyState, PriceDisplay, StatCard, DataTable, Notice } from "@/shared/ui";
import type { PayoutResult } from "../../../hooks/useProDashboard";
import type { ProEarningsDTO, ProPayoutDTO, ProPayoutInput } from "@/services/api/contract/domains/workspace";
import { TabHeader } from "@/shared/components/workspace";
import { paymentLabel } from "@/shared/utils/format";
import { MIN_PAYOUT, payoutColumns } from "./payoutConfig";
import { usePayoutRequest } from "./usePayoutRequest";
import { PayoutDialog } from "./PayoutDialog";

interface ProPayoutsTabProps {
  earnings: ProEarningsDTO;
  payouts: ProPayoutDTO[];
  loading: boolean;
  /** Demande validée par proPayoutSchema ; le serveur revalide et plafonne au solde disponible. */
  onRequestPayout: (input: ProPayoutInput) => Promise<PayoutResult>;
}

export const ProPayoutsTab: React.FC<ProPayoutsTabProps> = ({ earnings, payouts, loading, onRequestPayout }) => {
  const balance = earnings.availableBalanceFCFA;
  const payout = usePayoutRequest(balance, onRequestPayout);
  const { receipt } = payout;

  return (
    <div className="space-y-5">
      <TabHeader
        title="Portefeuille Wave / OM"
        subtitle="Vos gains d'interventions et vos demandes de retrait vers Wave, Orange Money ou Free Money."
        actions={
          <Button
            variant="secondary"
            size="sm"
            icon={<Send className="h-4 w-4" />}
            onClick={() => payout.setOpen(true)}
            disabled={balance < MIN_PAYOUT}
          >
            Demander un retrait
          </Button>
        }
      />

      {receipt && (
        <Notice tone="success">
          Demande de retrait enregistrée : <strong>{formatCurrency(Number(receipt.amountFCFA) || 0)}</strong> vers{" "}
          {paymentLabel(receipt.paymentMethod)} {receipt.phone}. Référence{" "}
          <strong>{receipt.transactionRef || receipt.id}</strong> — statut « En attente » jusqu'au traitement par SEN
          AURA TECH.
        </Notice>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        <StatCard
          icon={<Wallet className="h-5 w-5" />}
          value={<PriceDisplay amountFcfa={balance} />}
          label="Solde disponible"
          tone="gold"
        />
        <StatCard
          icon={<TrendingUp className="h-5 w-5" />}
          value={<PriceDisplay amountFcfa={earnings.totalEarnedFCFA} />}
          label="Gains des missions terminées"
          tone="success"
        />
        <StatCard
          icon={<ArrowDownToLine className="h-5 w-5" />}
          value={<PriceDisplay amountFcfa={earnings.paidOutFCFA} />}
          label="Retraits demandés"
          tone="navy"
        />
      </div>

      {balance < MIN_PAYOUT && !loading && (
        <p className="text-[13px] text-ink-600">
          Le retrait est possible à partir de {formatCurrency(MIN_PAYOUT)} de solde disponible.
        </p>
      )}

      <section className="space-y-3">
        <h3 className="text-[17px] font-bold text-navy-900">Historique des retraits</h3>
        <DataTable
          label="Historique des retraits"
          rows={payouts}
          rowKey={(p) => p.id || p.transactionRef}
          columns={payoutColumns}
          loading={loading}
          empty={
            <EmptyState
              icon={<Wallet className="h-5 w-5" />}
              title="Aucun retrait pour le moment"
              text="Vos demandes de retrait et leur statut apparaîtront ici."
            />
          }
        />
      </section>

      <PayoutDialog state={payout} balance={balance} />
    </div>
  );
};
