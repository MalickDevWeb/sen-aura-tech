/**
 * Champs d'une délégation : périmètre (Tout, ou une région quand toutes les permissions du rôle le permettent)
 * et date de fin facultative.
 */
import React from "react";
import { scopeAccepted, type TeamPermission } from "@/domains/identite";
import { Input, Select } from "@/shared/ui";
import { tomorrowInput } from "./labels";

export interface DelegationDraft {
  scopeType: "ALL" | "REGION";
  region: string;
  /** AAAA-MM-JJ, vide = sans limite */
  endDay: string;
}

interface DelegationFieldsProps {
  draft: DelegationDraft;
  onChange: (next: DelegationDraft) => void;
  /** Permissions du rôle choisi (pour proposer ou non le périmètre « Région »). */
  permissions: TeamPermission[];
  errors: Record<string, string>;
}

export const DelegationFields: React.FC<DelegationFieldsProps> = ({ draft, onChange, permissions, errors }) => {
  const regionAllowed = permissions.length > 0 && scopeAccepted(permissions, { type: "REGION", value: "x" });
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Select
        name="scope"
        label="Périmètre"
        value={draft.scopeType}
        options={[
          { value: "ALL", label: "Tout" },
          ...(regionAllowed || draft.scopeType === "REGION" ? [{ value: "REGION", label: "Une région" }] : []),
        ]}
        hint={
          regionAllowed ? undefined : "« Une région » : seulement pour les rôles sur les comptes, profils et missions."
        }
        error={errors.scope}
        onChange={(e) => onChange({ ...draft, scopeType: e.target.value as DelegationDraft["scopeType"] })}
      />
      {draft.scopeType === "REGION" && (
        <Input
          name="scope.value"
          label="Région"
          required
          placeholder="Ex. Thiès"
          maxLength={60}
          value={draft.region}
          error={errors["scope.value"]}
          onChange={(e) => onChange({ ...draft, region: e.target.value })}
        />
      )}
      <Input
        name="endsAt"
        type="date"
        label="Date de fin"
        hint="Facultative : vide = sans limite."
        min={tomorrowInput()}
        value={draft.endDay}
        error={errors.endsAt}
        onChange={(e) => onChange({ ...draft, endDay: e.target.value })}
      />
    </div>
  );
};

/** Brouillon → corps du contrat (scope + endsAt en fin de journée). */
export const scopeOf = (d: DelegationDraft) =>
  d.scopeType === "REGION" ? { type: "REGION" as const, value: d.region } : { type: "ALL" as const };
