/**
 * Équipe → Membres : délégations (personne, rôle, périmètre, dates, statut) et leurs actions : modifier,
 * suspendre / retirer (motif facultatif), reprendre ; « Ajouter une personne » (compte existant ou nouveau).
 */
import React, { useState } from "react";
import { Ban, Pause, Pencil, Play, Plus, UsersRound } from "lucide-react";
import { adminApi, fieldErrorsOf } from "@/services/api/endpoints/admin";
import { equipeApi } from "@/services/api/endpoints/equipe";
import {
  adminUserCreateSchema,
  type AdminUserCreateInput,
  type AdminUserDTO,
} from "@/services/api/contract/domains/admin";
import { delegationReasonSchema } from "@/services/api/contract/domains/equipe";
import { Button, DataTable, ReasonDialog } from "@/shared/ui";
import { AdminFormDialog } from "../../AdminFormDialog";
import { AccountDialogs } from "../AdminUsersTab/AccountDialogs";
import { NEW_USER_FIELDS } from "../AdminUsersTab/userColumns";
import { AddMemberDialog } from "./AddMemberDialog";
import { EditDelegationDialog } from "./EditDelegationDialog";
import { isEnded, memberColumns, toMemberRows, type MemberRow } from "./memberColumns";
import type { TeamData } from "./useTeamData";

interface MembersPanelProps {
  data: TeamData;
  notify: (tone: "success" | "error", message: string) => void;
}

export const MembersPanel: React.FC<MembersPanelProps> = ({ data, notify }) => {
  const [adding, setAdding] = useState(false);
  const [newUser, setNewUser] = useState<AdminUserDTO | null>(null);
  const [creating, setCreating] = useState(false);
  const [createdPin, setCreatedPin] = useState<{ name: string; pin: string } | null>(null);
  const [editing, setEditing] = useState<MemberRow | null>(null);
  const [reasonFor, setReasonFor] = useState<{ row: MemberRow; kind: "suspend" | "revoke" } | null>(null);

  const done = (message: string) => {
    notify("success", message);
    void data.reload();
  };

  const resume = async ({ delegation, member }: MemberRow) => {
    const res = await equipeApi.resume(delegation.id);
    if (!res.ok) return notify("error", res.error || "Délégation non reprise.");
    done(`${member.fullName} retrouve le rôle « ${delegation.roleName} ».`);
  };

  const createAccount = async (_v: Record<string, string>, body: AdminUserCreateInput) => {
    const res = await adminApi.createUser(body as Parameters<typeof adminApi.createUser>[0]);
    if (!res.ok || !res.data?.user) return { error: res.error || "Compte non créé.", fieldErrors: fieldErrorsOf(res) };
    setCreating(false);
    setCreatedPin({ name: res.data.user.fullName, pin: res.data.initialPin });
    setNewUser(res.data.user);
    setAdding(true);
  };

  const reason =
    reasonFor &&
    {
      suspend: {
        title: `Suspendre « ${reasonFor.row.delegation.roleName} » ?`,
        message: `${reasonFor.row.member.fullName} perd ces droits tout de suite ; vous pourrez les lui rendre.`,
        confirm: "Suspendre",
        run: (r: string) => equipeApi.suspend(reasonFor.row.delegation.id, r || undefined),
        ok: `Délégation de ${reasonFor.row.member.fullName} suspendue.`,
      },
      revoke: {
        title: `Retirer « ${reasonFor.row.delegation.roleName} » ?`,
        message: `${reasonFor.row.member.fullName} perd ces droits définitivement (son compte reste intact).`,
        confirm: "Retirer le rôle",
        run: (r: string) => equipeApi.revoke(reasonFor.row.delegation.id, r || undefined),
        ok: `Rôle retiré à ${reasonFor.row.member.fullName}.`,
      },
    }[reasonFor.kind];

  return (
    <>
      <DataTable<MemberRow>
        label="Membres de l'équipe"
        rows={toMemberRows(data.members)}
        rowKey={(r) => r.key}
        columns={memberColumns}
        loading={data.loading && !data.members.length}
        pageSize={10}
        searchText={(r) => `${r.member.fullName} ${r.member.phone ?? ""} ${r.delegation.roleName}`}
        searchPlaceholder="Nom, téléphone ou rôle…"
        toolbar={
          <>
            <label className="inline-flex items-center gap-2 text-[13px] text-navy-900">
              <input
                type="checkbox"
                className="h-4 w-4 accent-navy-900"
                checked={data.showEnded}
                onChange={(e) => data.setShowEnded(e.target.checked)}
              />
              Délégations terminées
            </label>
            <Button size="sm" variant="secondary" icon={<Plus className="h-4 w-4" />} onClick={() => setAdding(true)}>
              Ajouter une personne
            </Button>
          </>
        }
        actions={[
          {
            label: "Modifier",
            icon: <Pencil className="h-4 w-4" />,
            onClick: (row) => setEditing(row),
            hidden: (r) => isEnded(r.delegation),
          },
          {
            label: "Suspendre",
            icon: <Pause className="h-4 w-4" />,
            onClick: (row) => setReasonFor({ row, kind: "suspend" }),
            hidden: (r) => r.delegation.status !== "ACTIVE",
          },
          {
            label: "Reprendre",
            icon: <Play className="h-4 w-4" />,
            onClick: resume,
            hidden: (r) => r.delegation.status !== "SUSPENDUE",
          },
          {
            label: "Retirer",
            icon: <Ban className="h-4 w-4" />,
            tone: "danger",
            onClick: (row) => setReasonFor({ row, kind: "revoke" }),
            hidden: (r) => isEnded(r.delegation),
          },
        ]}
        empty={{
          icon: <UsersRound className="h-5 w-5" />,
          title: "Personne dans l'équipe",
          text: "Ajoutez une personne et attribuez-lui un rôle.",
        }}
      />

      <AddMemberDialog
        open={adding}
        initialUser={newUser}
        roles={data.roles}
        resources={data.catalog?.resources ?? []}
        onRoleCreated={data.reload}
        onClose={() => {
          setAdding(false);
          setNewUser(null);
        }}
        onCreateAccount={() => {
          setAdding(false);
          setCreating(true);
        }}
        onGranted={done}
      />
      <AdminFormDialog
        open={creating}
        onClose={() => {
          setCreating(false);
          setAdding(true);
        }}
        title="Nouveau compte"
        description="Un code PIN initial est généré par le serveur ; communiquez-le à la personne de façon sécurisée."
        fields={NEW_USER_FIELDS}
        schema={adminUserCreateSchema}
        submitLabel="Créer le compte"
        onSubmit={createAccount}
      />
      <AccountDialogs
        createdPin={createdPin}
        setCreatedPin={setCreatedPin}
        pinTarget={null}
        setPinTarget={() => undefined}
        onPinReset={() => undefined}
      />
      <EditDelegationDialog
        target={editing && { delegation: editing.delegation, memberName: editing.member.fullName }}
        roles={data.roles}
        onClose={() => setEditing(null)}
        onSaved={done}
      />
      <ReasonDialog
        open={!!reason}
        onClose={() => setReasonFor(null)}
        title={reason?.title ?? ""}
        message={reason?.message}
        schema={delegationReasonSchema}
        required={false}
        label="Motif (facultatif)"
        hint="300 caractères au plus ; noté dans le journal."
        confirmLabel={reason?.confirm}
        onConfirm={async (r) => {
          if (!reason) return;
          const res = await reason.run(r);
          if (!res.ok) return res.error || "Action impossible.";
          done(reason.ok);
        }}
      />
    </>
  );
};
