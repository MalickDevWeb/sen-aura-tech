/**
 * Comptes & rôles : liste réelle des comptes (GET /api/db/users), rôle, statut, PIN, suppression,
 * « Voir son espace » (consultation en lecture seule) et validation des profils professionnels.
 * Toutes les écritures passent par `adminApi` ; succès affiché seulement si le serveur a confirmé.
 */
import React from "react";
import { KeyRound, Plus, Trash2, Users } from "lucide-react";
import { adminUserCreateSchema } from "@/services/api/contract/domains/admin";
import { useRights } from "@/shared/shell";
import { Button, Card, CardHeader, DataTable } from "@/shared/ui";
import { AdminFormDialog } from "../../AdminFormDialog";
import type { AdminUserRow } from "../../../hooks/useAdminData";
import { ROLE_OPTIONS, type AdminDashboardProps } from "../../../types";
import { AccountDialogs } from "./AccountDialogs";
import { AccountEditDialog } from "./AccountEditDialog";
import { ProProfilesCard } from "./ProProfilesCard";
import { userActions } from "./userActions";
import { NEW_USER_FIELDS, isPendingPro, userColumns as buildUserColumns } from "./userColumns";
import { UsersHeaderActions } from "./UsersHeaderActions";
import { useUserAccounts } from "./useUserAccounts";

export const AdminUsersTab: React.FC<AdminDashboardProps> = ({
  setAdminUsers,
  userSearch,
  setUserSearch,
  userRoleFilter,
  setUserRoleFilter,
  currency,
  setAdminTab,
}) => {
  const {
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
  } = useUserAccounts(setAdminUsers);
  const can = useRights({
    readAccounts: ["identite.comptes", "lire"],
    create: ["identite.comptes", "creer"],
    edit: ["identite.comptes", "modifier"],
    remove: ["identite.comptes", "supprimer"],
    readProfiles: ["identite.profils", "lire"],
    viewAs: "superAdmin",
    spaces: ["plateforme.espaces", "lire"],
  });
  const userColumns = buildUserColumns(selfId, changeRole, { edit: can.edit, superAdmin: can.viewAs });

  return (
    <div className="space-y-5">
      {noticeEl}

      {can.readAccounts && (
        <Card padding="lg">
          <CardHeader
            title={
              usersApi.loading && !users.length ? "Comptes utilisateurs" : `Comptes utilisateurs (${users.length})`
            }
            action={
              setAdminTab ? (
                <UsersHeaderActions
                  canManageRoles={can.viewAs}
                  canBrowseSpaces={can.spaces}
                  setAdminTab={setAdminTab}
                />
              ) : undefined
            }
          />
          {usersApi.error && (
            <div
              role="alert"
              className="mb-4 flex flex-col items-start gap-3 rounded-2xl border border-danger-500/40 bg-danger-500/10 p-4 text-[13.5px] text-navy-900 sm:flex-row sm:items-center sm:justify-between"
            >
              <span>Comptes indisponibles : {usersApi.error}</span>
              <Button size="sm" variant="outline" onClick={usersApi.reload}>
                Réessayer
              </Button>
            </div>
          )}
          <DataTable
            pageSize={10}
            label="Comptes utilisateurs"
            rows={users}
            loading={usersApi.loading && !users.length}
            rowKey={(u) => String(u.id)}
            columns={userColumns}
            searchText={(u) =>
              `${u.name} ${u.email ?? ""} ${u.phone ?? ""} ${u.cleanPhone ?? ""} ${u.partnerCompany ?? ""}`
            }
            searchPlaceholder="Nom, e-mail ou téléphone…"
            search={userSearch}
            onSearchChange={setUserSearch}
            filter={userRoleFilter}
            onFilterChange={setUserRoleFilter}
            canSelect={(u) => String(u.id) !== selfId && u.role !== "ADMIN"}
            bulkActions={
              can.remove
                ? [{ label: "Supprimer", icon: <Trash2 className="h-4 w-4" />, tone: "danger", onClick: bulkDeleteUsers }]
                : undefined
            }
            filters={[
              { id: "TOUS", label: "Tous" },
              { id: "A_VALIDER", label: "À valider", match: (u) => isPendingPro(u) },
              ...ROLE_OPTIONS.map((o) => ({
                id: o.value,
                label: o.label,
                match: (u: AdminUserRow) => u.role === o.value,
              })),
              { id: "SUSPENDUS", label: "Suspendus", match: (u) => u.status === "SUSPENDED" },
            ]}
            toolbar={
              <>
                {can.edit && (
                  <Button
                    variant="outline"
                    size="sm"
                    icon={<KeyRound className="h-4 w-4" />}
                    onClick={() => setPinTarget({})}
                  >
                    Réinitialiser un PIN
                  </Button>
                )}
                {can.create && (
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={<Plus className="h-4 w-4" />}
                    onClick={() => setCreating(true)}
                  >
                    Nouveau compte
                  </Button>
                )}
              </>
            }
            actions={userActions({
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
            })}
            empty={{
              icon: <Users className="h-5 w-5" />,
              title: "Aucun compte",
              text: "Les comptes inscrits apparaîtront ici.",
            }}
          />
        </Card>
      )}
      {can.readProfiles && (
        <ProProfilesCard
          profilesApi={profilesApi}
          currency={currency}
          onUserChanged={replaceUser}
          notify={notify}
          confirm={confirm}
        />
      )}

      <AccountEditDialog user={editTarget} onClose={() => setEditTarget(null)} onSubmit={saveUser} />
      <AdminFormDialog
        open={creating}
        onClose={() => setCreating(false)}
        title="Nouveau compte"
        description="Un code PIN initial est généré par le serveur ; communiquez-le à l'utilisateur de façon sécurisée."
        fields={NEW_USER_FIELDS}
        schema={adminUserCreateSchema}
        submitLabel="Créer le compte"
        onSubmit={createUser}
      />
      <AccountDialogs
        createdPin={createdPin}
        setCreatedPin={setCreatedPin}
        pinTarget={pinTarget}
        setPinTarget={setPinTarget}
        onPinReset={() => void usersApi.reload()}
      />

      {confirmDialog}
    </div>
  );
};
