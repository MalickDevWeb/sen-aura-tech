/** Comptes & rôles : actions par ligne (voir l'espace, valider, relier ses dossiers, PIN, suspendre, réactiver, supprimer). */
import React from "react";
import { CheckCircle2, Eye, KeyRound, Link2, Pencil, PlayCircle, ShieldOff, Trash2 } from "lucide-react";
import type { DataTableAction } from "@/shared/ui";
import type { AdminUserRow } from "../../../hooks/useAdminData";
import type { useAdminConfirm } from "../../../hooks/useAdminFeedback";
import { ROLE_LABELS } from "../../../types";
import { allowIf } from "../../../hooks/teamGate";
import { isDeletedAccount, isPendingPro } from "./userColumns";

type UserStatus = "ACTIVE" | "PENDING" | "SUSPENDED";

interface UserActionsArgs {
  openingSpace: string | null;
  selfId: string | null;
  viewSpace: (u: AdminUserRow) => void;
  setStatus: (u: AdminUserRow, status: UserStatus, done: string) => void;
  setPinTarget: (v: { phone?: string; name?: string }) => void;
  confirm: ReturnType<typeof useAdminConfirm>["confirm"];
  deleteUser: (u: AdminUserRow) => void;
  editUser: (u: AdminUserRow) => void;
  linkRecords: (u: AdminUserRow) => void;
  /** Droits affichés (espace « Équipe ») : modifier / supprimer un compte, « Voir comme » (super-admin seul) */
  can: { edit: boolean; remove: boolean; viewAs: boolean };
}

/** Compte supprimé (anonymisé) : plus aucune action possible (désactivées). Compte ADMIN vu par un membre de l'équipe
 *  (seul le super-administrateur y touche) : aucune action affichée. */
const lockActions = (actions: DataTableAction<AdminUserRow>[], superAdmin: boolean): DataTableAction<AdminUserRow>[] =>
  actions.map((a) => ({
    ...a,
    hidden: (u) => (!superAdmin && u.role === "ADMIN") || !!a.hidden?.(u),
    disabled: (u) => isDeletedAccount(u) || !!a.disabled?.(u),
  }));

export const userActions = ({
  openingSpace,
  selfId,
  viewSpace,
  setStatus,
  setPinTarget,
  confirm,
  deleteUser,
  editUser,
  linkRecords,
  can,
}: UserActionsArgs): DataTableAction<AdminUserRow>[] =>
  lockActions(
    [
      allowIf(can.viewAs, {
        label: (u) => (openingSpace === u.id ? "Ouverture…" : "Voir son espace"),
        icon: <Eye className="h-4 w-4" />,
        tone: "primary",
        hidden: (u) => u.role === "ADMIN" || u.id === selfId || u.status === "SUSPENDED",
        disabled: () => !!openingSpace,
        onClick: viewSpace,
      }),
      allowIf(can.edit, {
        label: "Modifier les identifiants",
        icon: <Pencil className="h-4 w-4" />,
        onClick: editUser,
      }),
      allowIf(can.edit, {
        label: "Valider le compte",
        icon: <CheckCircle2 className="h-4 w-4" />,
        hidden: (u) => !isPendingPro(u) || u.status === "SUSPENDED",
        onClick: (u) =>
          setStatus(
            u,
            "ACTIVE",
            `Compte ${ROLE_LABELS[u.role] ?? u.role} de ${u.name} validé : son espace est utilisable dès sa prochaine connexion.`,
          ),
      }),
      allowIf(can.edit, {
        label: "Relier ses dossiers",
        icon: <Link2 className="h-4 w-4" />,
        hidden: (u) => u.role === "ADMIN",
        onClick: linkRecords,
      }),
      allowIf(can.edit, {
        label: "Réinitialiser le PIN",
        icon: <KeyRound className="h-4 w-4" />,
        onClick: (u) => setPinTarget({ phone: u.cleanPhone || u.phone, name: u.name }),
      }),
      allowIf(can.edit, {
        label: "Suspendre",
        icon: <ShieldOff className="h-4 w-4" />,
        hidden: (u) => u.status === "SUSPENDED" || u.id === selfId,
        onClick: (u) =>
          confirm({
            title: "Suspendre ce compte ?",
            message: `${u.name} ne pourra plus se connecter et ses sessions ouvertes seront invalidées.`,
            confirmLabel: "Suspendre",
            onConfirm: () => setStatus(u, "SUSPENDED", `Compte de ${u.name} suspendu.`),
          }),
      }),
      allowIf(can.edit, {
        label: "Réactiver",
        icon: <PlayCircle className="h-4 w-4" />,
        hidden: (u) => u.status !== "SUSPENDED",
        onClick: (u) => setStatus(u, isPendingPro(u) ? "PENDING" : "ACTIVE", `Compte de ${u.name} réactivé.`),
      }),
      allowIf(can.remove, {
        label: "Supprimer",
        icon: <Trash2 className="h-4 w-4" />,
        tone: "danger",
        hidden: (u) => u.id === selfId,
        onClick: deleteUser,
      }),
    ],
    can.viewAs,
  );
