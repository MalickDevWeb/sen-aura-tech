/** Modifier une délégation : périmètre et date de fin (vide = sans limite). Seuls les champs changés sont envoyés. */
import React, { useEffect, useState } from "react";
import { fieldErrorsOf } from "@/services/api/endpoints/admin";
import { equipeApi } from "@/services/api/endpoints/equipe";
import { delegationUpdateSchema, type DelegationDTO, type TeamRoleDTO } from "@/services/api/contract/domains/equipe";
import { Button, Dialog, Notice } from "@/shared/ui";
import { validate } from "@/shared/validation";
import { DelegationFields, scopeOf, type DelegationDraft } from "./DelegationFields";
import { endOfDay, toDayInput } from "./labels";

interface EditDelegationDialogProps {
  target: { delegation: DelegationDTO; memberName: string } | null;
  roles: TeamRoleDTO[];
  onClose: () => void;
  onSaved: (message: string) => void;
}

const draftOf = (d: DelegationDTO): DelegationDraft => ({
  scopeType: d.scope.type === "REGION" ? "REGION" : "ALL",
  region: d.scope.type === "REGION" ? (d.scope.value ?? "") : "",
  endDay: toDayInput(d.endsAt),
});

export const EditDelegationDialog: React.FC<EditDelegationDialogProps> = ({ target, roles, onClose, onSaved }) => {
  const [draft, setDraft] = useState<DelegationDraft>({ scopeType: "ALL", region: "", endDay: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!target) return;
    setDraft(draftOf(target.delegation));
    setErrors({});
    setError("");
  }, [target]);

  if (!target) return null;
  const { delegation, memberName } = target;
  const initial = draftOf(delegation);

  const save = async () => {
    const scopeChanged = draft.scopeType !== initial.scopeType || draft.region !== initial.region;
    const endChanged = draft.endDay !== initial.endDay;
    if (!scopeChanged && !endChanged) return onClose();
    const body = {
      ...(scopeChanged ? { scope: scopeOf(draft) } : {}),
      ...(endChanged ? { endsAt: endOfDay(draft.endDay) ?? null } : {}),
    };
    const checked = validate(delegationUpdateSchema, body);
    if (!checked.ok) return setErrors(checked.errors);
    setBusy(true);
    const res = await equipeApi.updateDelegation(delegation.id, body);
    setBusy(false);
    if (!res.ok) {
      setErrors(fieldErrorsOf(res) ?? {});
      return setError(res.error || "Délégation non modifiée.");
    }
    onSaved(`Délégation de ${memberName} modifiée.`);
    onClose();
  };

  return (
    <Dialog
      open
      onClose={onClose}
      size="md"
      title="Modifier la délégation"
      description={`${memberName} · ${delegation.roleName}`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Annuler
          </Button>
          <Button onClick={save} loading={busy}>
            Enregistrer
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {error && <Notice tone="error">{error}</Notice>}
        <DelegationFields
          draft={draft}
          onChange={setDraft}
          permissions={roles.find((r) => r.id === delegation.roleId)?.permissions ?? []}
          errors={errors}
        />
      </div>
    </Dialog>
  );
};
