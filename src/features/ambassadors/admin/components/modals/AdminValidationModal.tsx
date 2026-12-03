import React, { useEffect, useId, useRef, useState } from "react";
import { AlertTriangle, Award } from "lucide-react";
import { Button, Dialog, Input, Select, Textarea } from "@/shared/ui";
import type { AmbassadorApplicationDTO } from "@/services/api/contracts";
import {
  applicationDecisionSchema,
  type ApplicationDecisionInput,
} from "@/services/api/contract/domains/ambassadors.schemas";
import { useValidatedForm } from "@/shared/validation";
import { AMBASSADOR_TIERS } from "../../../constants/program";
import type { AdminActionResult } from "../../types";

interface AdminValidationModalProps {
  app: AmbassadorApplicationDTO | null;
  /** Matricule proposé (le suivant libre). */
  suggestedCode: string;
  onClose: () => void;
  onConfirm: (body: ApplicationDecisionInput) => Promise<AdminActionResult>;
}

/** Validation d'une candidature (ou réactivation) : matricule unique, palier et taux de commission. */
export const AdminValidationModal: React.FC<AdminValidationModalProps> = ({
  app,
  suggestedCode,
  onClose,
  onConfirm,
}) => {
  const formId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const [tier, setTier] = useState("GOLD");
  const [rate, setRate] = useState("15");
  const [code, setCode] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { errors, submit, clearError, setServerErrors } = useValidatedForm(applicationDecisionSchema);
  const locked = !!app?.ambassadorCode && app.status === "SUSPENDU";

  useEffect(() => {
    if (!app) return;
    const t = app.tier || "GOLD";
    setTier(t);
    setRate(String(app.commissionRatePercent || AMBASSADOR_TIERS.find((x) => x.value === t)?.rate || 15));
    setCode(app.ambassadorCode || suggestedCode);
    setNotes(
      app.status === "SUSPENDU"
        ? "Matricule réactivé."
        : "Candidature validée. Votre accès à l'espace ambassadeur et au kit marketing est activé.",
    );
    setError(null);
    setServerErrors(null);
  }, [app, suggestedCode, setServerErrors]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    await submit(
      { status: "VALIDE", ambassadorCode: code, tier, commissionRatePercent: rate, feedbackNotes: notes },
      async (data) => {
        setLoading(true);
        const res = await onConfirm(data);
        setLoading(false);
        if (!res.ok) {
          if (res.data?.fieldErrors) setServerErrors(res.data.fieldErrors);
          setError(res.error || "La validation a échoué.");
        }
      },
      formRef.current,
    );
  };

  return (
    <Dialog
      open={!!app}
      onClose={onClose}
      size="md"
      title={app?.status === "SUSPENDU" ? "Réactiver l'ambassadeur" : "Valider la candidature"}
      description={app ? `${app.fullName} · ${app.profession || "—"} · ${app.city || "—"}` : undefined}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Annuler
          </Button>
          <Button type="submit" form={formId} loading={loading} icon={<Award className="h-4 w-4" />}>
            {app?.status === "SUSPENDU" ? "Réactiver" : "Valider et activer"}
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
      <form id={formId} ref={formRef} noValidate onSubmit={onSubmit} className="space-y-4">
        <Input
          name="ambassadorCode"
          label="Matricule ambassadeur"
          required
          value={code}
          disabled={locked}
          onChange={(e) => {
            setCode(e.target.value.toUpperCase());
            clearError("ambassadorCode");
          }}
          error={errors.ambassadorCode}
          hint={
            locked
              ? "Un matricule attribué ne change pas."
              : "Unique : il est encodé dans le QR code personnel de l'ambassadeur."
          }
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            name="tier"
            label="Palier"
            options={AMBASSADOR_TIERS.map((t) => ({ value: t.value, label: `${t.label} (${t.rate} %)` }))}
            value={tier}
            error={errors.tier}
            onChange={(e) => {
              setTier(e.target.value);
              setRate(String(AMBASSADOR_TIERS.find((t) => t.value === e.target.value)?.rate ?? rate));
            }}
          />
          <Input
            name="commissionRatePercent"
            label="Taux de commission (%)"
            type="number"
            min={1}
            max={100}
            value={rate}
            onChange={(e) => {
              setRate(e.target.value);
              clearError("commissionRatePercent");
            }}
            error={errors.commissionRatePercent}
          />
        </div>
        <Textarea
          name="feedbackNotes"
          label="Message d'accueil"
          rows={3}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          error={errors.feedbackNotes}
          hint="Enregistré avec la candidature."
        />
      </form>
    </Dialog>
  );
};
