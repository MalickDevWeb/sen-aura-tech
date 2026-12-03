import React, { useId } from "react";
import { AlertTriangle, Save, ShieldCheck } from "lucide-react";
import { Button, Dialog } from "@/shared/ui";
import { formatDate } from "@/shared/utils/format";
import type { AmbassadorAddProspectModalProps } from "./form";
import { ProspectFormFields } from "./ProspectFormFields";
import { useProspectForm } from "./useProspectForm";

/**
 * Déclaration (POST /api/ambassadors/prospects, contrôle d'antériorité 409) ou modification (PUT /api/ambassadors/prospects/:id)
 * d'un prospect. Validation : prospectCreateSchema / prospectUpdateSchema, revalidés par le serveur.
 */
export const AmbassadorAddProspectModal: React.FC<AmbassadorAddProspectModalProps> = ({
  open,
  prospect,
  onClose,
  onSuccess,
}) => {
  const formId = useId();
  const { formRef, isEdit, form, conflict, error, loading, errors, set, close, onSubmit } = useProspectForm(
    open,
    prospect,
    onClose,
    onSuccess,
  );

  return (
    <Dialog
      open={open}
      onClose={close}
      size="lg"
      title={isEdit ? "Modifier le prospect" : "Déclarer un prospect"}
      description={
        isEdit
          ? `${prospect!.id} · déclaré le ${formatDate(prospect!.createdAt) || "—"}`
          : "Le prospect est horodaté et attribué à votre matricule dès l'enregistrement."
      }
      footer={
        <>
          <Button variant="ghost" onClick={close}>
            Annuler
          </Button>
          <Button
            type="submit"
            form={formId}
            variant="secondary"
            loading={loading}
            icon={isEdit ? <Save className="h-4 w-4" /> : <ShieldCheck className="h-4 w-4" />}
          >
            {isEdit ? "Enregistrer" : "Enregistrer et protéger"}
          </Button>
        </>
      }
    >
      {(conflict || error) && (
        <p
          role="alert"
          className="mb-5 flex items-start gap-2.5 rounded-xl border border-danger-500/30 bg-danger-500/10 p-3.5 text-[13.5px] text-navy-900"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-danger-500" aria-hidden="true" />
          <span>
            {conflict && <strong className="block">Prospect déjà attribué (règle du premier déclarant)</strong>}
            {conflict || error}
          </span>
        </p>
      )}
      <form id={formId} ref={formRef} noValidate onSubmit={onSubmit} className="space-y-4">
        <ProspectFormFields form={form} errors={errors} set={set} isEdit={isEdit} />
      </form>
    </Dialog>
  );
};
