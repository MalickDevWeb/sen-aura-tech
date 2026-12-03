/**
 * Comptes & rôles : liste réelle des comptes (GET /api/db/users), rôle, statut, PIN, suppression,
 * « Voir son espace » (consultation en lecture seule) et validation des profils professionnels.
 * Toutes les écritures passent par `adminApi` ; succès affiché seulement si le serveur a confirmé.
 */
import React, { useState } from "react";
import {
  BadgeCheck,
  CheckCircle2,
  Eye,
  KeyRound,
  LayoutGrid,
  PlayCircle,
  Plus,
  ShieldOff,
  Trash2,
  Users,
} from "lucide-react";
import { AdminPinResetConsole } from "@/features/auth";
import type { UserRole } from "@/services/api/contract/types";
import { adminApi, fieldErrorsOf } from "@/services/api/endpoints/admin";
import {
  ADMIN_ROLES,
  adminUserCreateSchema,
  PRO_ROLES,
  type AdminUserCreateInput,
} from "@/services/api/contract/domains/admin";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  Dialog,
  StatusBadge,
  UserAvatar,
  DataTable,
  type DataTableColumn,
  useNotice,
} from "@/shared/ui";
import { store } from "@/shared/state/store";
import { AdminFormDialog, type AdminField } from "../../AdminFormDialog";
import { toUserRow, useAdminProfiles, useAdminUsers, type AdminUserRow } from "../../../hooks/useAdminData";
import { useAdminConfirm } from "../../../hooks/useAdminFeedback";
import { ROLE_LABELS, ROLE_OPTIONS, type AdminDashboardProps } from "../../../types";
import { ProProfilesCard } from "./ProProfilesCard";

const REGION_HINT = "Facultatif (ex. Dakar, Thiès…)";

const NEW_USER_FIELDS: AdminField[] = [
  { name: "fullName", label: "Nom complet", required: true, placeholder: "Ex. Awa Ndiaye" },
  { name: "phone", label: "Téléphone", type: "tel", required: true },
  { name: "email", label: "E-mail", type: "email", placeholder: "nom@domaine.sn", hint: "Facultatif" },
  { name: "role", label: "Rôle", type: "select", options: ROLE_OPTIONS },
  { name: "region", label: "Région", placeholder: "Dakar", hint: REGION_HINT },
];

const isPendingPro = (u: AdminUserRow) => PRO_ROLES.includes(u.role) && !u.proApproved;

export const AdminUsersTab: React.FC<AdminDashboardProps> = ({
  setAdminUsers,
  userSearch,
  setUserSearch,
  userRoleFilter,
  setUserRoleFilter,
  currency,
  setAdminTab,
}) => {
  const { confirm, confirmDialog } = useAdminConfirm();
  const { notify, noticeEl } = useNotice();
  const usersApi = useAdminUsers(setAdminUsers);
  const profilesApi = useAdminProfiles();
  const [creating, setCreating] = useState(false);
  const [pinTarget, setPinTarget] = useState<{ phone?: string; name?: string } | null>(null);
  const [createdPin, setCreatedPin] = useState<{ name: string; pin: string } | null>(null);
  const [openingSpace, setOpeningSpace] = useState<string | null>(null);
  const selfId = store.viewAs ? null : store.currentUser.id;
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
      message: `Le compte de ${u.name} et ses profils métier seront définitivement supprimés.`,
      danger: true,
      onConfirm: async () => {
        const res = await adminApi.deleteUser(u.id);
        if (!res.ok) return notify("error", `Suppression impossible : ${res.error}`);
        const next = users.filter((item) => item.id !== u.id);
        usersApi.setUsers(next);
        setAdminUsers(next);
        void profilesApi.reload();
        notify("success", `Compte de ${u.name} supprimé.`);
      },
    });

  const viewSpace = async (u: AdminUserRow) => {
    setOpeningSpace(u.id);
    const res = await store.startViewAs(u.id, { tab: "users" });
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

  const statusCell = (u: AdminUserRow) => {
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

  const userColumns: DataTableColumn<AdminUserRow>[] = [
    {
      key: "user",
      header: "Utilisateur",
      primary: true,
      render: (u) => (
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
          disabled={u.id === selfId}
          title={u.id === selfId ? "Vous ne pouvez pas modifier le rôle de votre propre compte." : undefined}
          onChange={(e) => changeRole(u, e.target.value as UserRole)}
          className="h-9 w-full rounded-xl border border-ink-200 bg-white px-3 text-[13px] text-navy-900 focus:border-navy-900 focus:outline-none disabled:opacity-60 md:w-auto md:min-w-[9rem]"
        >
          {ROLE_OPTIONS.filter((o) => (ADMIN_ROLES as readonly string[]).includes(o.value)).map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      ),
    },
    { key: "region", header: "Région", render: (u) => u.region || "—" },
    { key: "status", header: "Statut", render: statusCell },
  ];

  return (
    <div className="space-y-5">
      {noticeEl}

      <Card padding="lg">
        <CardHeader
          title={usersApi.loading && !users.length ? "Comptes utilisateurs" : `Comptes utilisateurs (${users.length})`}
          action={
            setAdminTab ? (
              <Button
                size="sm"
                variant="soft"
                icon={<LayoutGrid className="h-4 w-4" />}
                onClick={() => setAdminTab("spaces")}
              >
                Parcourir les espaces
              </Button>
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
              <Button
                variant="outline"
                size="sm"
                icon={<KeyRound className="h-4 w-4" />}
                onClick={() => setPinTarget({})}
              >
                Réinitialiser un PIN
              </Button>
              <Button
                variant="secondary"
                size="sm"
                icon={<Plus className="h-4 w-4" />}
                onClick={() => setCreating(true)}
              >
                Nouveau compte
              </Button>
            </>
          }
          actions={[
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
          ]}
          empty={{
            icon: <Users className="h-5 w-5" />,
            title: "Aucun compte",
            text: "Les comptes inscrits apparaîtront ici.",
          }}
        />
      </Card>
      <ProProfilesCard
        profilesApi={profilesApi}
        currency={currency}
        onUserChanged={replaceUser}
        notify={notify}
        confirm={confirm}
      />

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

      <Dialog
        open={!!createdPin}
        onClose={() => setCreatedPin(null)}
        size="sm"
        title="Compte créé"
        description={createdPin ? `Code PIN initial de ${createdPin.name} (affiché une seule fois) :` : undefined}
        footer={<Button onClick={() => setCreatedPin(null)}>Terminé</Button>}
      >
        <p className="flex items-center justify-center gap-2 rounded-2xl border border-gold-300 bg-gold-50 py-4 text-[30px] font-extrabold tracking-[0.3em] text-navy-900">
          <BadgeCheck className="h-6 w-6 text-gold-600" aria-hidden="true" />
          {createdPin?.pin}
        </p>
      </Dialog>

      <Dialog
        open={!!pinTarget}
        onClose={() => setPinTarget(null)}
        size="xl"
        title="Réinitialiser un code PIN"
        description="Un nouveau code est enregistré par le serveur puis envoyé par WhatsApp."
      >
        {pinTarget && (
          <AdminPinResetConsole
            embedded
            initialPhone={pinTarget.phone}
            initialName={pinTarget.name}
            onReset={() => void usersApi.reload()}
          />
        )}
      </Dialog>

      {confirmDialog}
    </div>
  );
};
