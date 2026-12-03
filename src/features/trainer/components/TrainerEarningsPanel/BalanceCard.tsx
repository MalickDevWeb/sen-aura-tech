/** Carte « Solde disponible » : solde et détail des honoraires. */
import React from "react";
import { Wallet } from "lucide-react";
import { formatCurrency } from "@/config/constants";
import type { TrainerEarningsDTO } from "@/services/api/endpoints/trainer";

export const BalanceCard: React.FC<{
  earnings: TrainerEarningsDTO | null;
  balance: number;
  currency: "FCFA" | "EUR";
}> = ({ earnings, balance, currency }) => (
  <div className="rounded-2xl bg-navy-900 p-6 shadow-card">
    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gold-500 text-navy-950">
      <Wallet className="h-5 w-5" />
    </span>
    <p className="mt-4 text-[13px] text-navy-100">Solde disponible</p>
    <p className="mt-1 text-[28px] font-extrabold text-on-strong" data-testid="trainer-balance">
      {earnings ? formatCurrency(balance, currency) : "—"}
    </p>
    {earnings && (
      <dl className="mt-3 space-y-1 text-[12.5px] text-navy-100">
        <div className="flex justify-between gap-2">
          <dt>Honoraires acquis</dt>
          <dd className="font-semibold text-on-strong">{formatCurrency(earnings.earnedFCFA, currency)}</dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt>Déjà versé</dt>
          <dd className="font-semibold text-on-strong">{formatCurrency(earnings.paidOutFCFA, currency)}</dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt>Versements demandés</dt>
          <dd className="font-semibold text-on-strong">{formatCurrency(earnings.requestedFCFA, currency)}</dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt>En attente de paiement apprenant</dt>
          <dd className="font-semibold text-on-strong">{formatCurrency(earnings.pendingFCFA, currency)}</dd>
        </div>
      </dl>
    )}
  </div>
);
