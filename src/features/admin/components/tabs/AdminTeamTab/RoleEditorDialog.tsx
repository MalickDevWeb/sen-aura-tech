/**
 * Créer, copier ou modifier un rôle d'équipe : nom, description et grille des permissions. Un rôle déjà attribué
 * demande une confirmation (« Les droits de N personne(s) changent immédiatement »). Même schéma que le serveur.
 */
import React, { useEffect, useState } from "react";
import { equipeApi } from "@/services/api/endpoints/equipe";
import { fieldErrorsOf } from "@/services/api/endpoints/admin";
import {
  TEAM_MSG,
  teamRoleInputSchema,
  type TeamPermission,
  type TeamResourceDTO,
  type TeamRoleDTO,
} from "@/services/api/contract/domains/equipe";
import { Badge, Button, Dialog, Input, Notice, Textarea } from "@/shared/ui";
import { validate } from "@/shared/validation";
import { PermissionGrid } from "./PermissionGrid";

export type RoleEditorMode =
  { kind: "create" } | { kind: "copy"; source: TeamRoleDTO } | { kind: "edit"; role: TeamRoleDTO };

interface RoleEditorDialogProps {
  mode: RoleEditorMode | null;
  resources: TeamResourceDTO[];
  onClose: () => void;
  /** `role` : le rôle renvoyé par le serveur (présent après une création ou une copie). */
  onSaved: (message: string, role?: TeamRoleDTO) => void;
}

const TITLES = { create: "Créer un rôle", copy: "Copier un rôle", edit: "Modifier le rôle" };

export const RoleEditorDialog: React.FC<RoleEditorDialogProps> = ({ mode, resources, onClose, onSaved }) => {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [perms, setPerms] = useState<TeamPermission[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!mode) return;
    const base = mode.kind === "edit" ? mode.role : mode.kind === "copy" ? mode.source : null;
    setName(mode.kind === "copy" ? `${base!.name} (copie)`.slice(0, 60) : (base?.name ?? ""));
    setDescription(base?.description ?? "");
    setPerms(base?.permissions ?? []);
    setErrors({});
    setError("");
    setConfirming(false);
  }, [mode]);

  if (!mode) return null;
  const editing = mode.kind === "edit" ? mode.role : null;
  const affected = editing?.membersCount ?? 0;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const body = {
      name,
      description: description || undefined,
      permissions: perms,
      ...(mode.kind === "copy" ? { copyOf: mode.source.id } : {}),
    };
    const checked = validate(teamRoleInputSchema, body);
    if (!checked.ok) return setErrors(checked.errors);
    if (!perms.length) return setErrors({ permissions: TEAM_MSG.noPermission });
    if (editing && affected > 0 && !confirming) return setConfirming(true);
    setBusy(true);
    const res = editing ? await equipeApi.updateRole(editing.id, body) : await equipeApi.createRole(body);
    setBusy(false);
    if (!res.ok) {
      setConfirming(false);
      setErrors(fieldErrorsOf(res) ?? {});
      return setError(res.error || "Rôle non enregistré.");
    }
    onSaved(editing ? `Rôle « ${name} » enregistré.` : `Rôle « ${name} » créé.`, res.data?.role ?? undefined);
    onClose();
  };

  return (
    <Dialog
      open
      onClose={onClose}
      size="xl"
      title={TITLES[mode.kind]}
      description="Cochez, ressource par ressource, ce que ce rôle permet. Les ressources réservées restent au super-administrateur."
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Annuler
          </Button>
          <Button type="submit" form="team-role-form" loading={busy}>
            {confirming ? "Oui, enregistrer" : editing ? "Enregistrer" : "Créer le rôle"}
          </Button>
        </>
      }
    >
      <form id="team-role-form" onSubmit={submit} noValidate className="space-y-4">
        {error && <Notice tone="error">{error}</Notice>}
        {confirming && (
          <Notice tone="warning" title="Confirmez la modification">
            Les droits de {affected} personne(s) changent immédiatement.
          </Notice>
        )}
        <div className="grid gap-4 md:grid-cols-2">
          <Input
            name="name"
            label="Nom du rôle"
            required
            maxLength={60}
            value={name}
            error={errors.name}
            onChange={(e) => {
              setName(e.target.value);
              setConfirming(false);
            }}
          />
          <Textarea
            name="description"
            label="Description"
            hint="Facultative, 300 caractères au plus."
            rows={2}
            maxLength={300}
            value={description}
            error={errors.description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[13.5px] font-semibold text-navy-900">Permissions</p>
          <Badge tone={perms.length ? "navy" : "neutral"}>
            <span aria-live="polite">
              {perms.length} permission{perms.length > 1 ? "s" : ""}
            </span>
          </Badge>
        </div>
        {errors.permissions && (
          <p role="alert" className="text-[12.5px] text-danger-500">
            {errors.permissions}
          </p>
        )}
        <PermissionGrid
          resources={resources}
          value={perms}
          onChange={(next) => {
            setPerms(next);
            setConfirming(false);
            setErrors((x) => ({ ...x, permissions: "" }));
          }}
        />
      </form>
    </Dialog>
  );
};
