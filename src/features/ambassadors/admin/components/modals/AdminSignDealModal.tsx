import React, { useEffect, useId, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { Button, Dialog, Input, PriceDisplay } from "@/shared/ui";
import type { AmbassadorProspectDTO } from "@/services/api/contracts";
import { signDealSchema } from "@/services/api/contract/domains/ambassadors.schemas";
import { useValidatedForm } from "@/shared/validation";
import { commissionFor } from "../../../constants/program";
import type { AdminActionResult } from "../../types";

interface AdminSignDealModalProps {
  prospect: AmbassadorProspectDTO | null;
  /** Vrai si le client a déjà payé : la commission est validée dès l'enregistrement. */
  paid?: boolean;
  onClose: () => void;
  onConfirm: (amount: number, rate: number) => Promise<AdminActionResult>;
}

/** Passage d'un prospect en « projet signé » : montant du contrat et taux → commission (en attente du paiement client). */
export const AdminSignDealModal: React.FC<AdminSignDealModalProps> = ({
  prospect,
  paid = false,
  onClose,
  onConfirm,
}) => {
  const formId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const [amount, setAmount] = useState("");
  const [rate, setRate] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { errors, submit, clearError, setServerErrors } = useValidatedForm(signDealSchema);

  useEffect(() => {
    if (!prospect) return;
    const a = prospect.estimatedBudgetFCFA || 0;
    setAmount(a ? String(a) : "");
    setRate(String(commissionFor(a).ratePercent));
    setError(null);
    setServerErrors(null);
  }, [prospect, setServerErrors]);

  const a = Number(amount) || 0;
  const r = Number(rate) || 0;

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    await submit(
      { signedAmountFCFA: amount, commissionRatePercent: rate },
      async (data) => {
        setLoading(true);
        const res = await onConfirm(data.signedAmountFCFA, data.commissionRatePercent);
        setLoading(false);
        if (!res.ok) {
          if (res.data?.fieldErrors) setServerErrors(res.data.fieldErrors);
          setError(res.error || "L'enregistrement du contrat a échoué.");
        }
      },
      formRef.current,
    );
  };

  return (
    <Dialog
      open={!!prospect}
      onClose={onClose}
      size="md"
      title={paid ? "Enregistrer le contrat signé et payé" : "Enregistrer le contrat signé"}
      description={
        prospect
          ? `${prospect.companyName} — apporté par ${prospect.ambassadorName || prospect.ambassadorCode || "—"}`
          : undefined
      }
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Annuler
          </Button>
          <Button type="submit" form={formId} loading={loading} icon={<CheckCircle2 className="h-4 w-4" />}>
            Valider le contrat
          </Button>
        </>
      }
    >
      {error && (
        <p
          role="alert"
          className="mb-4 flex items-start gap-2.5 rounded-xl border border-danger-500/30 bg-danger-500/10 p-3.5 text-[13.5px] text-navy-900"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-danger-500" aria-hidden="true" />
          {error}
        </p>
      )}
      {prospect?.clientNeed && (
        <p className="mb-4 rounded-xl bg-ink-50 px-4 py-3 text-[13.5px] text-ink-700">{prospect.clientNeed}</p>
      )}
      <form id={formId} ref={formRef} noValidate onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
        <Input
          name="signedAmountFCFA"
          label="Montant signé (FCFA)"
          type="number"
          required
          min={1}
          step={50000}
          value={amount}
          onChange={(e) => {
            setAmount(e.target.value);
            setRate(String(commissionFor(Number(e.target.value) || 0).ratePercent));
            clearError("signedAmountFCFA");
          }}
          error={errors.signedAmountFCFA}
        />
        <Input
          name="commissionRatePercent"
          label="Taux de commission (%)"
          type="number"
          required
          min={1}
          max={100}
          value={rate}
          onChange={(e) => {
            setRate(e.target.value);
            clearError("commissionRatePercent");
          }}
          hint="Proposé selon le barème"
          error={errors.commissionRatePercent}
        />
      </form>
      <div className="mt-5 flex items-center justify-between rounded-2xl bg-navy-900 px-5 py-4">
        <span className="text-[13.5px] text-on-strong/80">
          {paid ? "Commission (validée)" : "Commission (validée au paiement du client)"}
        </span>
        <PriceDisplay variant="amount" amountFcfa={Math.round((a * r) / 100)} className="text-[20px] text-gold-400!" />
      </div>
    </Dialog>
  );
};
