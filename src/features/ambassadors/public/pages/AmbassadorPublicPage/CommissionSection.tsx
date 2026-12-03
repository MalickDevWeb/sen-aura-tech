import React, { useState } from "react";
import { ArrowRight } from "lucide-react";
import { Button, Card, PriceDisplay, SectionHeading } from "@/shared/ui";
import { COMMISSION_TIERS, commissionFor } from "../../../constants/program";
import { PRESETS } from "./content";

/** Section « Vos commissions » : barème et simulateur de gain. */
export const CommissionSection: React.FC<{ onApply: () => void }> = ({ onApply }) => {
  const [projectAmount, setProjectAmount] = useState(1_500_000);
  const calc = commissionFor(projectAmount);

  return (
  <section aria-labelledby="amb-commission">
    <SectionHeading title={<span id="amb-commission">Vos commissions</span>} subtitle="Un barème simple, calculé sur le montant du projet signé." />
    <div className="mt-8 grid gap-6 lg:grid-cols-5">
      <Card padding="lg" className="lg:col-span-2">
        <h3 className="text-[16px] font-bold text-navy-900">Barème de commission</h3>
        <table className="mt-4 w-full text-[14px]">
          <caption className="sr-only">Taux de commission selon le montant du projet</caption>
          <thead>
            <tr className="border-b border-ink-100 text-left text-[12px] font-semibold uppercase tracking-[0.04em] text-ink-600">
              <th scope="col" className="pb-2.5">Montant du projet</th>
              <th scope="col" className="pb-2.5 text-right">Commission</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {COMMISSION_TIERS.map((t) => {
              const active = t.rate === calc.ratePercent;
              return (
                <tr key={t.rate} className={active ? "bg-gold-50" : undefined}>
                  <td className="py-3 pl-2 text-navy-900">{t.label}</td>
                  <td className="py-3 pr-2 text-right">
                    <span className={`inline-flex min-w-[3.5rem] justify-center rounded-full px-2.5 py-0.5 text-[13px] font-bold ${active ? "bg-gold-500 text-navy-950" : "bg-navy-50 text-navy-900"}`}>
                      {t.rate} %
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="mt-4 text-[13px] leading-relaxed text-ink-600">
          La commission est validée après l'encaissement de l'acompte du client, puis versée sur demande par Wave, Orange Money ou virement.
        </p>
      </Card>

      <Card padding="lg" className="lg:col-span-3">
        <h3 className="text-[16px] font-bold text-navy-900">Simulez votre gain</h3>
        <p className="mt-1 text-[14px] text-ink-600">Choisissez le montant estimé du projet que vous apportez.</p>

        <div className="mt-5">
          <div className="flex items-baseline justify-between gap-3">
            <label htmlFor="amb-amount" className="text-[13px] font-semibold text-navy-900">
              Montant du projet
            </label>
            <PriceDisplay variant="amount" amountFcfa={projectAmount} className="text-[16px]" />
          </div>
          <input
            id="amb-amount"
            type="range"
            min={200_000}
            max={10_000_000}
            step={100_000}
            value={projectAmount}
            onChange={(e) => setProjectAmount(Number(e.target.value))}
            className="mt-3 h-2 w-full cursor-pointer accent-gold-500"
          />
          <div className="mt-1 flex justify-between text-[12px] text-ink-500">
            <span>200 000 FCFA</span>
            <span>10 000 000 FCFA</span>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <button
              key={p.amount}
              type="button"
              aria-pressed={projectAmount === p.amount}
              onClick={() => setProjectAmount(p.amount)}
              className={`h-9 rounded-full px-4 text-[13px] font-semibold transition-colors ${
                projectAmount === p.amount ? "bg-navy-900 text-on-strong" : "border border-ink-200 bg-white text-navy-900 hover:bg-ink-100"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="mt-6 flex flex-col gap-4 rounded-2xl bg-navy-900 p-5 sm:flex-row sm:items-center sm:justify-between" aria-live="polite">
          <div>
            <p className="text-[13px] font-medium text-on-strong/75">Votre commission estimée ({calc.ratePercent} %)</p>
            <PriceDisplay variant="amount" amountFcfa={calc.amountFcfa} className="mt-0.5 block font-display text-[28px] text-gold-400!" />
          </div>
          <Button variant="secondary" onClick={onApply} iconRight={<ArrowRight className="h-4 w-4" />}>
            Je me lance
          </Button>
        </div>
        <p className="mt-3 text-[12.5px] text-ink-500">Estimation indicative ; le montant définitif dépend du contrat signé.</p>
      </Card>
    </div>
  </section>
  );
};
