/** Comptes & rôles : chargement des comptes et profils, écritures via `adminApi` (rôle, statut, suppression, création). */
import { useState } from "react";
import { getSession, viewAsActions } from "@/shared/shell";
import type { UserRole } from "@/services/api/contract/types";
import { adminApi, fieldErrorsOf } from "@/services/api/endpoints/admin";
import type { AdminUserCreateInput } from "@/services/api/contract/domains/admin";
import { useNotice } from "@/shared/ui";
import { toUserRow, useAdminProfiles, useAdminUsers, type AdminUserRow } from "../../../hooks/useAdminData";
import { useAdminConfirm } from "../../../hooks/useAdminFeedback";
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

  const setStatus = async (u: AdminUserRow, status: "ACTIVE" | "PENDING" | "SUSPENDED", done: string) => {
    const res = await adminApi.setUserStatus(u.cleanPhone || u.phone, status);
    if (!res.ok || !res.data?.user) return notify("error", `${u.name} : ${res.error}`);
    replaceUser(toUserRow(res.data.user));
    void profilesApi.reload();
    notify("success", done);
  };

  const deleteUser = (u: AdminUserRow) =>
    confirm({
      title: "Supprimer ce compte ?",
      message: `Le compte de ${u.name} sera anonymisé : nom, téléphone, e-mail et région effacés, profils métier retirés, plus aucune connexion. Ses commandes, paiements et factures restent (nom figé). C'est définitif.`,
      danger: true,
      onConfirm: async () => {
        const res = await adminApi.deleteUser(u.id);
        if (!res.ok) return notify("error", `Suppression impossible : ${res.error}`);
        // La ligne reste (« Compte supprimé ») : liste relue auprès du serveur.
        void usersApi.reload();
        void profilesApi.reload();
        notify("success", `Compte de ${u.name} supprimé : il apparaît désormais comme « Compte supprimé ».`);
      },
    });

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
    linkRecords,
    viewSpace,
    createUser,
  };
}
