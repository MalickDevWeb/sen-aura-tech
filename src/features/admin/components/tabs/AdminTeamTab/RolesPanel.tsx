/** Équipe → Rôles : cartes (modèles d'abord), « Créer un rôle », « Copier », « Modifier », « Archiver ». */
import React, { useState } from "react";
import { Archive, Copy, KeyRound, Pencil, Plus, Users } from "lucide-react";
import { equipeApi } from "@/services/api/endpoints/equipe";
import type { TeamRoleDTO } from "@/services/api/contract/domains/equipe";
import { Badge, Button, EmptyState, IconTile, cardClass } from "@/shared/ui";
import type { useAdminConfirm } from "../../../hooks/useAdminFeedback";
import { MODULE_LABELS } from "./labels";
import { RoleEditorDialog, type RoleEditorMode } from "./RoleEditorDialog";
import type { TeamData } from "./useTeamData";

interface RolesPanelProps {
  data: TeamData;
  notify: (tone: "success" | "error", message: string) => void;
  confirm: ReturnType<typeof useAdminConfirm>["confirm"];
}

/** « Academy, Support » : modules touchés par le rôle. */
const modulesOf = (role: TeamRoleDTO) =>
  [...new Set(role.permissions.map((p) => p.resource.split(".")[0]))].map((m) => MODULE_LABELS[m] ?? m).join(", ");

export const RolesPanel: React.FC<RolesPanelProps> = ({ data, notify, confirm }) => {
  const [mode, setMode] = useState<RoleEditorMode | null>(null);

  const archive = (role: TeamRoleDTO) =>
    confirm({
      title: `Archiver « ${role.name} » ?`,
      message: "Le rôle ne pourra plus être attribué. Le journal garde les actions faites à son titre.",
      confirmLabel: "Archiver",
      danger: true,
      onConfirm: async () => {
        const res = await equipeApi.archiveRole(role.id);
        if (!res.ok) return notify("error", res.error || "Rôle non archivé.");
        notify("success", `Rôle « ${role.name} » archivé.`);
        void data.reload();
      },
    });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13.5px] text-ink-600">
          Un rôle modèle se copie ; un rôle sur mesure se modifie (ses titulaires sont touchés immédiatement).
        </p>
        <Button
          size="sm"
          icon={<Plus className="h-4 w-4" />}
          onClick={() => setMode({ kind: "create" })}
          disabled={!data.catalog}
        >
          Créer un rôle
        </Button>
      </div>
      {!data.roles.length && !data.loading ? (
        <EmptyState icon={<KeyRound className="h-5 w-5" />} title="Aucun rôle" text="Créez un premier rôle d'équipe." />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {data.roles.map((role) => (
            <li key={role.id} className={`${cardClass} flex flex-col gap-3 p-5`}>
              <div className="flex items-start gap-3">
                <IconTile icon={KeyRound} size="sm" />
                <div className="min-w-0 flex-1">
                  <h3 className="font-semibold text-navy-900">{role.name}</h3>
                  {role.description && <p className="mt-0.5 text-[13px] text-ink-600">{role.description}</p>}
                </div>
                {role.template && <Badge tone="gold">Modèle</Badge>}
              </div>
              <p className="text-[12.5px] text-ink-600">{modulesOf(role)}</p>
              <div className="flex flex-wrap gap-2 text-[12.5px]">
                <Badge tone="navy">{role.permissions.length} permissions</Badge>
                <Badge tone={role.membersCount ? "info" : "neutral"}>
                  <Users className="h-3 w-3" aria-hidden="true" />
                  {role.membersCount} personne{role.membersCount > 1 ? "s" : ""}
                </Badge>
              </div>
              <div className="mt-auto flex flex-wrap gap-2 pt-1">
                <Button
                  size="sm"
                  variant="soft"
                  icon={<Copy className="h-4 w-4" />}
                  onClick={() => setMode({ kind: "copy", source: role })}
                  aria-label={`Copier le rôle ${role.name}`}
                >
                  Copier
                </Button>
                {!role.template && (
                  <>
                    <Button
                      size="sm"
                      variant="outline"
                      icon={<Pencil className="h-4 w-4" />}
                      onClick={() => setMode({ kind: "edit", role })}
                      aria-label={`Modifier le rôle ${role.name}`}
                    >
                      Modifier
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={<Archive className="h-4 w-4" />}
                      onClick={() => archive(role)}
                      aria-label={`Archiver le rôle ${role.name}`}
                    >
                      Archiver
                    </Button>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      <RoleEditorDialog
        mode={mode}
        resources={data.catalog?.resources ?? []}
        onClose={() => setMode(null)}
        onSaved={(message) => {
          notify("success", message);
          void data.reload();
        }}
      />
    </div>
  );
};
