import React, { useEffect, useId, useRef, useState } from "react";
import { AlertTriangle, Check, X } from "lucide-react";
import { Button, Chips, Dialog, Input, Textarea, PriceDisplay } from "@/shared/ui";
import type { AmbassadorPayoutDTO } from "@/services/api/contracts";
import { payoutProcessSchema, type PayoutProcessInput } from "@/services/api/contract/domains/ambassadors.schemas";
import { useValidatedForm } from "@/shared/validation";
import { paymentLabel } from "@/shared/utils/format";
import type { AdminActionResult } from "../../types";

interface AdminProcessPayoutModalProps {
  payout: AmbassadorPayoutDTO | null;
  onClose: () => void;
  onConfirm: (body: PayoutProcessInput) => Promise<AdminActionResult>;
}

type Decision = "PAYE" | "REJETE";

/**
 * Enregistre un versement déjà effectué par l'équipe financière (Wave, Orange Money ou virement) avec sa référence réelle,
 * ou rejette la demande (motif obligatoire, le montant revient dans le solde de l'ambassadeur).
 */
export const AdminProcessPayoutModal: React.FC<AdminProcessPayoutModalProps> = ({ payout, onClose, onConfirm }) => {
  const formId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const [decision, setDecision] = useState<Decision>("PAYE");
  const [txRef, setTxRef] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { errors, submit, clearError, setServerErrors } = useValidatedForm(payoutProcessSchema);

  useEffect(() => {
    if (payout) {
      setDecision("PAYE");
      setTxRef("");
      setNotes("");
      setError(null);
      setServerErrors(null);
    }
  }, [payout, setServerErrors]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    await submit(
      { decision, transactionRef: decision === "PAYE" ? txRef : "", notes },
      async (data) => {
        setLoading(true);
        const res = await onConfirm(data);
        setLoading(false);
        if (!res.ok) {
          if (res.data?.fieldErrors) setServerErrors(res.data.fieldErrors);
          setError(res.error || "L'opération a échoué.");
        }
      },
      formRef.current,
    );
  };

  return (
    <Dialog
      open={!!payout}
      onClose={onClose}
      size="md"
      title="Traiter la demande de retrait"
      description="Effectuez d'abord le versement depuis votre compte Wave, Orange Money ou bancaire, puis saisissez sa référence."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Annuler
          </Button>
          <Button
            type="submit"
            form={formId}
            variant={decision === "PAYE" ? "primary" : "danger"}
            loading={loading}
            icon={decision === "PAYE" ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}
          >
            {decision === "PAYE" ? "Confirmer le versement" : "Rejeter la demande"}
          </Button>
        </>
      }
    >
      {payout && (
        <dl className="mb-5 divide-y divide-ink-100 rounded-2xl border border-ink-100 text-[14px]">
          <div className="flex justify-between gap-3 px-4 py-3">
            <dt className="text-ink-600">Ambassadeur</dt>
            <dd className="text-right font-semibold text-navy-900">
              {payout.ambassadorName} <span className="font-normal text-ink-500">({payout.ambassadorId})</span>
            </dd>
          </div>
          <div className="flex justify-between gap-3 px-4 py-3">
            <dt className="text-ink-600">Moyen</dt>
            <dd className="text-right font-semibold text-navy-900">
              {paymentLabel(payout.payoutMethod)} · {payout.payoutPhone}
            </dd>
          </div>
          <div className="flex justify-between gap-3 px-4 py-3">
            <dt className="text-ink-600">Montant</dt>
            <dd>
              <PriceDisplay variant="amount" amountFcfa={payout.amountFCFA} />
            </dd>
          </div>
        </dl>
      )}
      {error && (
        <p
          role="alert"
          className="mb-4 flex items-start gap-2.5 rounded-xl border border-danger-500/30 bg-danger-500/10 p-3.5 text-[13.5px] text-navy-900"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-danger-500" aria-hidden="true" />
          {error}
        </p>
      )}
      <Chips<Decision>
        items={[
          { id: "PAYE", label: "Versement effectué" },
          { id: "REJETE", label: "Rejeter" },
        ]}
        value={decision}
        onChange={(d) => {
          setDecision(d);
          setServerErrors(null);
        }}
      />
      <form id={formId} ref={formRef} noValidate onSubmit={onSubmit} className="mt-3 space-y-4">
        {decision === "PAYE" && (
          <Input
            name="transactionRef"
            label="Référence de la transaction"
            required
            value={txRef}
            onChange={(e) => {
              setTxRef(e.target.value);
              clearError("transactionRef");
            }}
            error={errors.transactionRef}
            placeholder="Ex. référence Wave / OM ou n° de virement"
          />
        )}
        <Textarea
          name="notes"
          label={decision === "PAYE" ? "Note interne" : "Motif du rejet"}
          required={decision === "REJETE"}
          rows={2}
          value={notes}
          onChange={(e) => {
            setNotes(e.target.value);
            clearError("notes");
          }}
          error={errors.notes}
          hint={decision === "PAYE" ? "Facultatif" : "Communiqué à l'ambassadeur dans son historique de retraits."}
        />
      </form>
    </Dialog>
  );
};
