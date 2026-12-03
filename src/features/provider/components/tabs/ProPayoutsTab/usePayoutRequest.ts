import type React from "react";
import { useCallback, useState } from "react";
import { store } from "@/shared/state/store";
import { formatCurrency } from "@/config/constants";
import { proPayoutSchema, type ProPayoutDTO, type ProPayoutInput } from "@/services/api/contract/domains/workspace";
import { useValidatedForm } from "@/shared/validation";
import type { PayoutMethod, PayoutResult } from "../../../hooks/useProDashboard";
import { localPhone } from "./payoutConfig";

/** État et soumission de la demande de retrait (validée par proPayoutSchema, plafonnée au solde). */
export function usePayoutRequest(balance: number, onRequestPayout: (input: ProPayoutInput) => Promise<PayoutResult>) {
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<PayoutMethod>("WAVE");
  const [phone, setPhone] = useState(localPhone(store.currentUser.phone));
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [receipt, setReceipt] = useState<ProPayoutDTO | null>(null);
  const form = useValidatedForm(proPayoutSchema);
  const { setServerErrors } = form;

  const closeDialog = useCallback(() => {
    setOpen(false);
    setError("");
    setServerErrors(null);
  }, [setServerErrors]);

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const root = e.currentTarget;
    setError("");
    void form.submit(
      { amountFCFA: amount, paymentMethod: method, phone },
      async (input) => {
        // Plafond affiché côté navigateur ; le serveur le revérifie sur son propre calcul du solde.
        if (input.amountFCFA > balance) {
          setServerErrors({ amountFCFA: `Montant supérieur à votre solde disponible (${formatCurrency(balance)}).` });
          return;
        }
        setSending(true);
        const res = await onRequestPayout(input);
        setSending(false);
        if (res.ok === false) {
          setServerErrors(res.fieldErrors);
          setError(res.error);
          return;
        }
        setReceipt(res.payout);
        setAmount("");
        setOpen(false);
      },
      root,
    );
  };

  return {
    open,
    setOpen,
    amount,
    setAmount,
    method,
    setMethod,
    phone,
    setPhone,
    error,
    sending,
    receipt,
    form,
    closeDialog,
    submit,
  };
}

export type PayoutRequest = ReturnType<typeof usePayoutRequest>;
