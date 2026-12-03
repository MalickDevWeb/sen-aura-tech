import React from "react";
import { Smartphone } from "lucide-react";
import { formatCurrency } from "@/config/constants";
import { Button, Dialog, Input, PhoneInput, Notice } from "@/shared/ui";
import { paymentLabel } from "@/shared/utils/format";
import { METHODS, MIN_PAYOUT } from "./payoutConfig";
import type { PayoutRequest } from "./usePayoutRequest";

interface PayoutDialogProps {
  state: PayoutRequest;
  balance: number;
}

/** Formulaire de demande de retrait : opérateur, montant et numéro. */
export const PayoutDialog: React.FC<PayoutDialogProps> = ({ state, balance }) => {
  const { open, closeDialog, submit, error, method, setMethod, form, amount, setAmount } = state;
  const { phone, setPhone, sending } = state;
  return (
    <Dialog
      open={open}
      onClose={closeDialog}
      title="Demander un retrait"
      description={`Solde disponible : ${formatCurrency(balance)}`}
    >
      <form onSubmit={submit} noValidate className="space-y-4">
        {error && <Notice tone="error">{error}</Notice>}
        <fieldset>
          <legend className="mb-1 text-[13px] font-semibold text-navy-900">Opérateur</legend>
          <div className="grid grid-cols-1 gap-2 min-[400px]:grid-cols-3">
            {METHODS.map((m) => (
              <label
                key={m.id}
                className={`flex cursor-pointer flex-col items-center gap-1 rounded-xl border px-2 py-3 text-center text-[13px] font-semibold transition-colors ${
                  method === m.id
                    ? "border-navy-900 bg-navy-50 text-navy-900"
                    : "border-ink-200 text-ink-700 hover:bg-ink-50"
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  value={m.id}
                  checked={method === m.id}
                  onChange={() => setMethod(m.id)}
                  className="sr-only"
                />
                <Smartphone className="h-4 w-4" aria-hidden="true" />
                {m.label}
              </label>
            ))}
          </div>
        </fieldset>
        <Input
          label="Montant (FCFA)"
          name="amountFCFA"
          error={form.errors.amountFCFA}
          required
          type="number"
          inputMode="numeric"
          min={MIN_PAYOUT}
          max={balance}
          step={500}
          value={amount}
          onChange={(e) => {
            setAmount(e.target.value);
            form.clearError("amountFCFA");
          }}
          hint={`Minimum ${formatCurrency(MIN_PAYOUT)} · maximum ${formatCurrency(balance)}`}
        />
        <PhoneInput
          label={`Numéro ${paymentLabel(method)}`}
          name="phone"
          required
          value={phone}
          error={form.errors.phone}
          onChange={(e) => {
            setPhone(e.target.value);
            form.clearError("phone");
          }}
        />
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={closeDialog}>
            Annuler
          </Button>
          <Button type="submit" variant="secondary" loading={sending}>
            Envoyer la demande
          </Button>
        </div>
      </form>
    </Dialog>
  );
};
