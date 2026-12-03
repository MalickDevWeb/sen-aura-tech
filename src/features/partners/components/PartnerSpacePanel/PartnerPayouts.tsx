import React from "react";
import { PAYOUT_METHODS } from "@/services/api/contract/domains/quotes";
import { Button, Card, CardHeader, Input, Notice, PhoneInput, PriceDisplay, Select, StatusBadge } from "@/shared/ui";
import { METHOD_LABEL, fmtDate } from "./labels";
import type { PartnerSpaceState } from "./usePartnerSpace";

/** Demande de retrait et historique des retraits. */
export const PartnerPayouts: React.FC<{ space: PartnerSpaceState }> = ({ space }) => {
  const { stats, payouts, notice, form, sending, errors, set, requestPayout } = space;
  const pendingPayout = payouts.some((p) => p.status === "EN_ATTENTE");
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader title="Demander un retrait" />
        <form onSubmit={requestPayout} noValidate className="space-y-4">
          <Input
            label="Montant (FCFA)"
            name="amountFCFA"
            type="number"
            inputMode="numeric"
            min={5000}
            step={5000}
            required
            value={form.amountFCFA}
            error={errors.amountFCFA}
            hint={
              stats ? (
                <>
                  Disponible : <PriceDisplay amountFcfa={stats.availableFCFA} variant="amount" />
                </>
              ) : undefined
            }
            onChange={set("amountFCFA")}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label="Moyen de paiement"
              name="method"
              value={form.method}
              error={errors.method}
              options={PAYOUT_METHODS.map((m) => ({ value: m, label: METHOD_LABEL[m] }))}
              onChange={set("method")}
            />
            <PhoneInput
              label="Numéro de réception"
              name="phone"
              required
              value={form.phone}
              error={errors.phone}
              onChange={set("phone")}
            />
          </div>
          {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}
          <Button type="submit" variant="secondary" loading={sending} disabled={pendingPayout}>
            {pendingPayout ? "Une demande est déjà en cours" : "Envoyer la demande"}
          </Button>
        </form>
      </Card>

      <Card>
        <CardHeader title="Mes retraits" />
        {payouts.length === 0 ? (
          <p className="text-[14px] text-ink-500">Aucun retrait demandé.</p>
        ) : (
          <ul className="divide-y divide-ink-100">
            {payouts.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 py-3">
                <div>
                  <p className="font-semibold text-navy-900">
                    <PriceDisplay amountFcfa={p.amountFCFA} variant="amount" />
                  </p>
                  <p className="text-[13px] text-ink-500">
                    {METHOD_LABEL[p.method]} · {fmtDate(p.requestedAt)}
                  </p>
                </div>
                <StatusBadge status={p.status} />
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
};
