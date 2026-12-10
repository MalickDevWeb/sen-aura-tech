/** Comptes & rôles : chargement des comptes et profils, écritures via `adminApi` (rôle, statut, suppression, création). */
import { createElement, useRef, useState, type ChangeEvent } from "react";
import { getSession, viewAsActions } from "@/shared/shell";
import type { UserRole } from "@/services/api/contract/types";
import { adminApi, fieldErrorsOf } from "@/services/api/endpoints/admin";
import type { AdminUserCreateInput } from "@/services/api/contract/domains/admin";
import { runBatchAction, useNotice } from "@/shared/ui";
import { toUserRow, useAdminProfiles, useAdminUsers, type AdminUserRow } from "../../../hooks/useAdminData";
import { useAdminConfirm } from "../../../hooks/useAdminFeedback";
import { useBulkPinAction } from "../../../hooks/useBulkPinAction";
import { ROLE_LABELS, type AdminDashboardProps } from "../../../types";

export function useUserAccounts(setAdminUsers: AdminDashboardProps["setAdminUsers"]) {
  const { confirm, confirmDialog } = useAdminConfirm();
  const { notify, noticeEl } = useNotice();
  const usersApi = useAdminUsers(setAdminUsers);
  const profilesApi = useAdminProfiles();
  const [creating, setCreating] = useState(false);
  const [pinTarget, setPinTarget] = useState<{ phone?: string; name?: string } | null>(null);
  const [createdPin, setCreatedPin] = useState<{ name: string; pin: string } | null>(null);
  const [openingSpace, setOpeningSpace] = useState<string | null>(null);
  const deleteConfirmationPinRef = useRef("");
  const [editTarget, setEditTarget] = useState<AdminUserRow | null>(null);
  const selfId = getSession().viewAs ? null : getSession().user.id;
  const users = usersApi.users;

  const replaceUser = (row: AdminUserRow) => {
    const next = users.map((u) => (u.id === row.id ? row : u));
    usersApi.setUsers(next);
    setAdminUsers(next);
  };

  /* ---------- Comptes ---------- */
  const changeRole = async (u: AdminUserRow, role: UserRole) => {
    const res = await adminApi.updateUser(u.id, { role });
    if (!res.ok || !res.data?.user) return notify("error", `Rôle non modifié pour ${u.name} : ${res.error}`);
    replaceUser(toUserRow(res.data.user));
    void profilesApi.reload();
    notify("success", `${u.name} est maintenant ${ROLE_LABELS[role] ?? role}.`);
  };

  const editUser = (u: AdminUserRow) => setEditTarget(u);
  const saveUser = async (
    _values: Record<string, string>,
    data: { fullName: string; email?: string; phone: string; region: string },
  ) => {
    if (!editTarget) return;
    const res = await adminApi.updateUser(editTarget.id, data);
    if (!res.ok || !res.data?.user) return { error: res.error || "Modification impossible." };
    replaceUser(toUserRow(res.data.user));
    setEditTarget(null);
    notify("success", `Identifiants de ${data.fullName} mis à jour.`);
  };

  const setStatus = async (u: AdminUserRow, status: "ACTIVE" | "PENDING" | "SUSPENDED", done: string) => {
    const res = await adminApi.setUserStatus(u.cleanPhone || u.phone, status);
    if (!res.ok || !res.data?.user) return notify("error", `${u.name} : ${res.error}`);
    replaceUser(toUserRow(res.data.user));
    void profilesApi.reload();
    notify("success", done);
  };

  const deleteUser = (u: AdminUserRow) => {
    deleteConfirmationPinRef.current = "";
    return confirm({
      title: "Supprimer ce compte ?",
      message: `Le compte de ${u.name} et ses profils métier seront déplacés dans la corbeille. Vous pourrez le restaurer ou le supprimer définitivement depuis la corbeille.`,
      content: createElement(
        "div",
        { className: "space-y-3" },
        createElement(
          "label",
          { className: "block text-sm font-semibold text-navy-900", htmlFor: "admin-delete-confirm-pin" },
          "PIN de confirmation (4 chiffres)",
        ),
        createElement("input", {
          id: "admin-delete-confirm-pin",
          type: "text",
          inputMode: "numeric",
          autoComplete: "off",
          autoCorrect: "off",
          autoCapitalize: "off",
          spellCheck: false,
          maxLength: 4,
          defaultValue: "",
          onChange: (event: ChangeEvent<HTMLInputElement>) => {
            const nextPin = event.target.value.replace(/\D/g, "").slice(0, 4);
            event.target.value = nextPin;
            deleteConfirmationPinRef.current = nextPin;
          },
          className: "w-full rounded-xl border border-ink-200 px-3 py-2 font-mono text-lg tracking-[0.35em]",
        }),
      ),
      danger: true,
      onConfirm: async () => {
        const currentPin = deleteConfirmationPinRef.current;
        if (!/^\d{4}$/.test(currentPin))
          return notify("error", "Saisissez le code PIN administrateur (4 chiffres).");
        const res = await adminApi.deleteUser(u.id, currentPin);
        deleteConfirmationPinRef.current = "";
        if (!res.ok) return notify("error", `Suppression impossible : ${res.error}`);
        void usersApi.reload();
        void profilesApi.reload();
        notify("success", `Compte de ${u.name} déplacé dans la corbeille.`);
      },
    });
  };

  const linkRecords = (u: AdminUserRow) =>
    confirm({
      title: "Relier ses dossiers ?",
      message: `Candidature d'ambassadeur, fiche partenaire et devis déposés sans compte avec le numéro ${u.phone}${u.email ? ` ou l'e-mail ${u.email}` : ""} seront reliés au compte de ${u.name}. Vérifiez d'abord que ce numéro est bien le sien.`,
      confirmLabel: "Relier",
      onConfirm: async () => {
        const res = await adminApi.linkRecords(u.id);
        if (!res.ok) return notify("error", `${u.name} : ${res.error}`);
        void profilesApi.reload();
        notify("success", res.data?.message || `Dossiers de ${u.name} en cours de rattachement.`);
      },
    });

  const viewSpace = async (u: AdminUserRow) => {
    setOpeningSpace(u.id);
    const res = await viewAsActions.start(u.id, { tab: "users" });
    setOpeningSpace(null);
    if (!res.ok) notify("error", `Impossible d'ouvrir l'espace de ${u.name} : ${res.error}`);
    else window.scrollTo({ top: 0 });
  };

  const createUser = async (_values: Record<string, string>, data: AdminUserCreateInput) => {
    const res = await adminApi.createUser(data as Parameters<typeof adminApi.createUser>[0]);
    if (!res.ok || !res.data?.user) return { error: res.error || "Compte non créé.", fieldErrors: fieldErrorsOf(res) };
    const next = [toUserRow(res.data.user), ...users];
    usersApi.setUsers(next);
    setAdminUsers(next);
    setCreatedPin({ name: res.data.user.fullName, pin: res.data.initialPin });
    void profilesApi.reload();
  };

  const confirmWithPin = useBulkPinAction(confirm, notify);

  const bulkDeleteUsers = (rows: AdminUserRow[], clear: () => void) =>
    confirmWithPin({
      title: `Supprimer ${rows.length} compte${rows.length > 1 ? "s" : ""} ?`,
      message: "Les comptes sélectionnés et leurs profils métier seront déplacés dans la corbeille.",
      confirmLabel: "Supprimer",
      onConfirm: async (pin) => {
        const res = await runBatchAction(rows, (u) => adminApi.deleteUser(String(u.id), pin));
        if (res.failed > 0) {
          notify("error", `${res.succeeded} supprimé(s), ${res.failed} échec(s) : ${res.firstError}`);
        } else {
          notify("success", `${res.succeeded} compte(s) déplacé(s) dans la corbeille.`);
        }
        clear();
        void usersApi.reload();
        void profilesApi.reload();
      },
    });

  return {
    confirm,
    confirmDialog,
    notify,
    noticeEl,
    usersApi,
    profilesApi,
    creating,
    setCreating,
    pinTarget,
    setPinTarget,
    createdPin,
    setCreatedPin,
    openingSpace,
    selfId,
    users,
    replaceUser,
    changeRole,
    setStatus,
    deleteUser,
    bulkDeleteUsers,
    editUser,
    editTarget,
    setEditTarget,
    saveUser,
    linkRecords,
    viewSpace,
    createUser,
  };
}
