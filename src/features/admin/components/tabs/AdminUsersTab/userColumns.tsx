/** Comptes & rôles : champs de création, compte pro à valider, cellule de statut et colonnes du tableau. */
import React from "react";
import type { UserRole } from "@/services/api/contract/types";
import { ADMIN_ROLES, PRO_ROLES } from "@/services/api/contract/domains/admin";
import { Badge, StatusBadge, UserAvatar, type DataTableColumn } from "@/shared/ui";
import { DELETED_ACCOUNT_NAME, isDeletedAccountName } from "@/shared/domain";
import { formatDate } from "@/shared/utils/format";
import type { AdminField } from "../../AdminFormDialog";
import type { AdminUserRow } from "../../../hooks/useAdminData";
import { ROLE_OPTIONS } from "../../../types";

export const REGION_HINT = "Facultatif (ex. Dakar, Thiès…)";

export const NEW_USER_FIELDS: AdminField[] = [
  { name: "fullName", label: "Nom complet", required: true, placeholder: "Ex. Awa Ndiaye" },
  { name: "phone", label: "Téléphone", type: "tel", required: true },
  { name: "email", label: "E-mail", type: "email", placeholder: "nom@domaine.sn", hint: "Facultatif" },
  { name: "role", label: "Rôle", type: "select", options: ROLE_OPTIONS },
  { name: "region", label: "Région", placeholder: "Dakar", hint: REGION_HINT },
];

export const isPendingPro = (u: AdminUserRow) => PRO_ROLES.includes(u.role) && !u.proApproved;

/** Compte supprimé = anonymisé (identite.yaml) : « Compte supprimé », sans téléphone ni e-mail, plus aucune action. */
export const isDeletedAccount = (u: AdminUserRow) => !!u.anonymizedAt || isDeletedAccountName(u.fullName);

export const statusCell = (u: AdminUserRow) => {
  if (isDeletedAccount(u)) return <Badge tone="neutral">Supprimé</Badge>;
  if (u.status === "SUSPENDED") return <StatusBadge status="SUSPENDED" />;
  if (isPendingPro(u))
    return (
      <StatusBadge
        status={u.proStatus === "SUSPENDU" ? "SUSPENDU" : "EN_ATTENTE"}
        label={u.proStatus === "SUSPENDU" ? "Profil suspendu" : "À valider"}
      />
    );
  if (u.lockedUntil) return <Badge tone="warning">Bloqué (PIN)</Badge>;
  return <StatusBadge status="ACTIVE" />;
};

export const userColumns = (
  selfId: string | null,
  changeRole: (u: AdminUserRow, role: UserRole) => void,
  /** Droits de la session : `edit` = identite.comptes : modifier ; `superAdmin` seul touche au rôle ADMIN. */
  rights: { edit: boolean; superAdmin: boolean } = { edit: true, superAdmin: true },
): DataTableColumn<AdminUserRow>[] => [
  {
    key: "user",
    header: "Utilisateur",
    primary: true,
    render: (u) =>
      isDeletedAccount(u) ? (
        <span className="flex min-w-0 items-center gap-3">
          <UserAvatar size={36} />
          <span className="min-w-0">
            <span className="block truncate font-semibold text-ink-600">{DELETED_ACCOUNT_NAME}</span>
            <span className="block truncate text-[12.5px] text-ink-500">
              Supprimé le {formatDate(u.anonymizedAt) || "—"} · données personnelles effacées
            </span>
          </span>
        </span>
      ) : (
        <span className="flex min-w-0 items-center gap-3">
          <UserAvatar name={u.name} size={36} />
          <span className="min-w-0">
            <span className="flex min-w-0 items-center gap-1.5">
              <span className="truncate font-semibold text-navy-900">{u.name || "Sans nom"}</span>
              {u.isTestAccount && <Badge tone="neutral">TEST</Badge>}
              {u.id === selfId && <Badge tone="gold">Vous</Badge>}
            </span>
            <span className="block truncate text-[12.5px] text-ink-600">
              {[u.phone, u.partnerCompany].filter(Boolean).join(" · ") || u.email || "—"}
            </span>
          </span>
        </span>
      ),
  },
  {
    key: "role",
    header: "Rôle",
    render: (u) => (
      <select
        aria-label={`Rôle de ${u.name}`}
        value={u.role}
        disabled={u.id === selfId || isDeletedAccount(u) || !rights.edit || (u.role === "ADMIN" && !rights.superAdmin)}
        title={
          u.id === selfId
            ? "Vous ne pouvez pas modifier le rôle de votre propre compte."
            : isDeletedAccount(u)
              ? "Compte supprimé : plus aucune modification possible."
              : !rights.edit
                ? "Votre rôle ne permet pas de modifier les comptes."
                : u.role === "ADMIN" && !rights.superAdmin
                  ? "Seul le super-administrateur peut agir sur un compte administrateur."
                  : undefined
        }
        onChange={(e) => changeRole(u, e.target.value as UserRole)}
        className="h-9 w-full rounded-xl border border-ink-200 bg-white px-3 text-[13px] text-navy-900 focus:border-navy-900 focus:outline-none disabled:opacity-60 md:w-auto md:min-w-[9rem]"
      >
        {ROLE_OPTIONS.filter(
          (o) =>
            (ADMIN_ROLES as readonly string[]).includes(o.value) &&
            (o.value !== "ADMIN" || rights.superAdmin || u.role === "ADMIN"),
        ).map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    ),
  },
  { key: "region", header: "Région", render: (u) => (isDeletedAccount(u) ? "—" : u.region || "—") },
  { key: "status", header: "Statut", render: statusCell },
];
