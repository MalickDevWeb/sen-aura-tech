/**
 * Fenêtre « Annuler… avec un motif » : confirmation d'une action qui demande un motif (obligatoire ou facultatif).
 * `schema` : schéma zod `{ reason }` du contrat de la route (le même que celui du serveur). `onConfirm` renvoie
 * un message d'erreur (affiché dans la fenêtre, qui reste ouverte) ou rien en cas de succès (la fenêtre se ferme).
 */
import React, { useEffect, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/shared/ui/Button";
import { Textarea } from "@/shared/ui/Form";
import { Notice } from "@/shared/ui/Notice";
import { validate, z } from "@/shared/validation";
import { Dialog } from "./Dialog";

export interface ReasonDialogProps {
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  message?: React.ReactNode;
  schema: z.ZodType<{ reason?: string }>;
  label?: string;
  hint?: string;
  placeholder?: string;
  required?: boolean;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: (reason: string) => Promise<string | void> | string | void;
}

export const ReasonDialog: React.FC<ReasonDialogProps> = ({
  open,
  onClose,
  title,
  message,
  schema,
  label = "Motif",
  hint,
  placeholder,
  required = true,
  confirmLabel = "Confirmer",
  cancelLabel = "Retour",
  onConfirm,
}) => {
  const [reason, setReason] = useState("");
  const [fieldError, setFieldError] = useState<string>();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setReason("");
    setFieldError(undefined);
    setError(undefined);
  }, [open]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const checked = validate(schema, { reason });
    if (!checked.ok) return setFieldError(checked.errors.reason || Object.values(checked.errors)[0]);
    setBusy(true);
    setError(undefined);
    const failed = await onConfirm(checked.data.reason ?? "");
    setBusy(false);
    if (failed) setError(failed);
    else onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="sm"
      title={
        <span className="flex items-center gap-2">
          <AlertTriangle className="h-5 w-5 text-danger-500" aria-hidden="true" />
          {title}
        </span>
      }
      description={message}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            {cancelLabel}
          </Button>
          <Button variant="danger" type="submit" form="reason-dialog-form" loading={busy}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <form id="reason-dialog-form" onSubmit={submit} noValidate className="space-y-3">
        {error && <Notice tone="error">{error}</Notice>}
        <Textarea
          name="reason"
          label={label}
          hint={hint}
          placeholder={placeholder}
          required={required}
          rows={4}
          value={reason}
          error={fieldError}
          data-autofocus
          onChange={(e) => {
            setReason(e.target.value);
            setFieldError(undefined);
          }}
        />
      </form>
    </Dialog>
  );
};
