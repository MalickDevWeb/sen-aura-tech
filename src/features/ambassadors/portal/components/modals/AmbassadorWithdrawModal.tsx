import React, { useEffect, useId, useRef, useState } from "react";
import { getSession } from "@/shared/shell";
import { AlertTriangle, Wallet } from "lucide-react";
import { Button, Dialog, Input, Select, PriceDisplay } from "@/shared/ui";
import { ambassadorsApi } from "@/services/api/endpoints/ambassadors";
import { MIN_PAYOUT_FCFA, payoutRequestSchema } from "@/services/api/contract/domains/ambassadors.schemas";
import { useValidatedForm } from "@/shared/validation";
import { PAYOUT_METHODS } from "../../../constants/program";

interface AmbassadorWithdrawModalProps {
  open: boolean;
  availableFCFA: number;
  onClose: () => void;
  onSuccess: (msg: string) => void;
  /** Relit le solde (refus 409 : il a changé pendant la demande). */
  onBalanceChanged?: () => void;
}

/**
 * Demande de retrait (POST /api/ambassadors/payouts/request), plafonnée au solde disponible (contrôlé aussi par le serveur).
 * Le versement est fait ensuite par l'équipe financière, qui enregistre sa référence.
 */
export const AmbassadorWithdrawModal: React.FC<AmbassadorWithdrawModalProps> = ({
  open,
  availableFCFA,
  onClose,
  onSuccess,
  onBalanceChanged,
}) => {
  const formId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const initialPhone = getSession().user.phone && getSession().user.phone !== "+221" ? getSession().user.phone : "";
  const [method, setMethod] = useState("WAVE");
  const [account, setAccount] = useState(initialPhone);
  const [amount, setAmount] = useState(String(availableFCFA || ""));
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { errors, submit, clearError, setServerErrors } = useValidatedForm(payoutRequestSchema);
  const isBank = method === "VIREMENT";
  const tooLow = availableFCFA < MIN_PAYOUT_FCFA;

  useEffect(() => {
    if (!open) return;
    setError(null);
    setServerErrors(null);
  }, [open, setServerErrors]);
  // Solde relu (ouverture, ou 409 « votre solde vient de changer ») : le montant proposé suit le nouveau solde.
  useEffect(() => {
    if (open) setAmount(String(availableFCFA || ""));
  }, [open, availableFCFA]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const n = Number(amount);
    if (Number.isFinite(n) && n > availableFCFA) {
      setServerErrors({
        amountFCFA: `Montant supérieur à votre solde disponible (${availableFCFA.toLocaleString("fr-FR")} FCFA).`,
      });
      return;
    }
    await submit(
      { amountFCFA: amount, payoutMethod: method, payoutPhone: account },
      async (data) => {
        setLoading(true);
        const res = await ambassadorsApi.requestPayout(data);
        setLoading(false);
        if (res.ok) return onSuccess(res.data?.message || "Demande de retrait enregistrée.");
        if (res.data?.fieldErrors) setServerErrors(res.data.fieldErrors);
        // 409 : portefeuille modifié en même temps → le solde est relu avant un nouvel essai.
        if (res.status === 409) onBalanceChanged?.();
        setError(
          res.status === 0
            ? "Connexion au serveur impossible. Réessayez dans un instant."
            : res.error || "La demande de retrait n'a pas pu être enregistrée.",
        );
      },
      formRef.current,
    );
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="md"
      title="Demander un retrait"
      description="Votre demande est transmise à l'équipe financière, qui effectue le versement et vous communique sa référence."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Annuler
          </Button>
          <Button
            type="submit"
            form={formId}
            variant="secondary"
            loading={loading}
            disabled={tooLow}
            icon={<Wallet className="h-4 w-4" />}
          >
            Envoyer la demande
          </Button>
        </>
      }
    >
      <div className="flex items-center justify-between rounded-2xl bg-ink-50 px-4 py-3.5">
        <span className="text-[14px] text-ink-600">Solde disponible</span>
        <PriceDisplay variant="amount" amountFcfa={availableFCFA} className="text-[18px]" />
      </div>
      {tooLow && (
        <p className="mt-3 text-[13px] text-ink-600">
          Le retrait minimum est de {MIN_PAYOUT_FCFA.toLocaleString("fr-FR")} FCFA.
        </p>
      )}
      {error && (
        <p
          role="alert"
          className="mt-4 flex items-start gap-2.5 rounded-xl border border-danger-500/30 bg-danger-500/10 p-3.5 text-[13.5px] text-navy-900"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-danger-500" aria-hidden="true" />
          {error}
        </p>
      )}
      <form id={formId} ref={formRef} noValidate onSubmit={onSubmit} className="mt-5 space-y-4">
        <Input
          name="amountFCFA"
          label="Montant à retirer (FCFA)"
          type="number"
          inputMode="numeric"
          required
          min={MIN_PAYOUT_FCFA}
          max={availableFCFA}
          step={1000}
          value={amount}
          onChange={(e) => {
            setAmount(e.target.value);
            clearError("amountFCFA");
          }}
          error={errors.amountFCFA}
          hint={`Entre ${MIN_PAYOUT_FCFA.toLocaleString("fr-FR")} et ${availableFCFA.toLocaleString("fr-FR")} FCFA.`}
        />
        <Select
          name="payoutMethod"
          label="Moyen de versement"
          required
          options={PAYOUT_METHODS}
          value={method}
          onChange={(e) => {
            setMethod(e.target.value);
            clearError("payoutPhone");
          }}
          error={errors.payoutMethod}
        />
        <Input
          name="payoutPhone"
          label={isBank ? "IBAN / RIB" : "Numéro de réception"}
          required
          type={isBank ? "text" : "tel"}
          inputMode={isBank ? "text" : "tel"}
          value={account}
          onChange={(e) => {
            setAccount(e.target.value);
            clearError("payoutPhone");
          }}
          error={errors.payoutPhone}
          placeholder={isBank ? "SN08 …" : "77 000 00 00"}
        />
      </form>
    </Dialog>
  );
};
