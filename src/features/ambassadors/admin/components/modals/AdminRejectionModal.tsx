import React, { useEffect, useId, useRef, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { Button, Dialog, Textarea } from "@/shared/ui";
import type { AmbassadorApplicationDTO } from "@/services/api/contracts";
import {
  applicationDecisionSchema,
  type ApplicationDecisionInput,
} from "@/services/api/contract/domains/ambassadors.schemas";
import { useValidatedForm } from "@/shared/validation";
import type { AdminActionResult } from "../../types";

interface AdminRejectionModalProps {
  app: AmbassadorApplicationDTO | null;
  /** "reject" : refus d'une candidature ; "suspend" : suspension d'un ambassadeur validé (carte et QR « inactif »). */
  mode?: "reject" | "suspend";
  onClose: () => void;
  onConfirm: (body: ApplicationDecisionInput) => Promise<AdminActionResult>;
}

/** Refus motivé d'une candidature, ou suspension motivée d'un ambassadeur. */
export const AdminRejectionModal: React.FC<AdminRejectionModalProps> = ({
  app,
  mode = "reject",
  onClose,
  onConfirm,
}) => {
  const formId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const suspend = mode === "suspend";
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { errors, submit, clearError, setServerErrors } = useValidatedForm(applicationDecisionSchema);

  useEffect(() => {
    if (!app) return;
    setReason(suspend ? "" : "Profil non retenu pour la phase actuelle du programme.");
    setError(null);
    setServerErrors(null);
  }, [app, suspend, setServerErrors]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    await submit(
      { status: suspend ? "SUSPENDU" : "REFUSE", feedbackNotes: reason },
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
      open={!!app}
      onClose={onClose}
      size="md"
      title={suspend ? "Suspendre l'ambassadeur" : "Refuser la candidature"}
      description={
        app
          ? suspend
            ? `Le matricule ${app.ambassadorCode} de ${app.fullName} sera désactivé : sa carte et son QR code s'afficheront « inactif » et son espace sera fermé.`
            : `La candidature de ${app.fullName} sera marquée comme refusée.`
          : undefined
      }
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Annuler
          </Button>
          <Button type="submit" form={formId} variant="danger" loading={loading}>
            {suspend ? "Confirmer la suspension" : "Confirmer le refus"}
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
      <form id={formId} ref={formRef} noValidate onSubmit={onSubmit}>
        <Textarea
          name="feedbackNotes"
          label={suspend ? "Motif de la suspension" : "Motif du refus"}
          required
          rows={3}
          value={reason}
          onChange={(e) => {
            setReason(e.target.value);
            clearError("feedbackNotes");
          }}
          error={errors.feedbackNotes}
          hint="Enregistré avec la candidature et journalisé."
        />
      </form>
    </Dialog>
  );
};
