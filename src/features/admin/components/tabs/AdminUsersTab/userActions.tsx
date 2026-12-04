/** Comptes & rôles : actions par ligne du tableau (voir l'espace, valider, PIN, suspendre, réactiver, supprimer). */
import React from "react";
import { CheckCircle2, Eye, KeyRound, PlayCircle, ShieldOff, Trash2 } from "lucide-react";
import type { DataTableAction } from "@/shared/ui";
import type { AdminUserRow } from "../../../hooks/useAdminData";
import type { useAdminConfirm } from "../../../hooks/useAdminFeedback";
import { ROLE_LABELS } from "../../../types";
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
}

/** Compte supprimé (anonymisé) : toutes les actions restent visibles mais désactivées. */
const lockDeleted = (actions: DataTableAction<AdminUserRow>[]): DataTableAction<AdminUserRow>[] =>
  actions.map((a) => ({ ...a, disabled: (u) => isDeletedAccount(u) || !!a.disabled?.(u) }));

export const userActions = ({
  openingSpace,
  selfId,
  viewSpace,
  setStatus,
  setPinTarget,
  confirm,
  deleteUser,
}: UserActionsArgs): DataTableAction<AdminUserRow>[] =>
  lockDeleted([
    {
      label: (u) => (openingSpace === u.id ? "Ouverture…" : "Voir son espace"),
      icon: <Eye className="h-4 w-4" />,
      tone: "primary",
      hidden: (u) => u.role === "ADMIN" || u.id === selfId || u.status === "SUSPENDED",
      disabled: () => !!openingSpace,
      onClick: viewSpace,
    },
    {
      label: "Valider le compte",
      icon: <CheckCircle2 className="h-4 w-4" />,
      hidden: (u) => !isPendingPro(u) || u.status === "SUSPENDED",
      onClick: (u) =>
        setStatus(
          u,
          "ACTIVE",
          `Compte ${ROLE_LABELS[u.role] ?? u.role} de ${u.name} validé : son espace est utilisable dès sa prochaine connexion.`,
        ),
    },
    {
      label: "Réinitialiser le PIN",
      icon: <KeyRound className="h-4 w-4" />,
      onClick: (u) => setPinTarget({ phone: u.cleanPhone || u.phone, name: u.name }),
    },
    {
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
    },
    {
      label: "Réactiver",
      icon: <PlayCircle className="h-4 w-4" />,
      hidden: (u) => u.status !== "SUSPENDED",
      onClick: (u) => setStatus(u, isPendingPro(u) ? "PENDING" : "ACTIVE", `Compte de ${u.name} réactivé.`),
    },
    {
      label: "Supprimer",
      icon: <Trash2 className="h-4 w-4" />,
      tone: "danger",
      hidden: (u) => u.id === selfId,
      onClick: deleteUser,
    },
  ]);
