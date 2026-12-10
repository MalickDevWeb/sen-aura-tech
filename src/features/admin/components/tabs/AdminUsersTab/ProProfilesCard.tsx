/** Profils professionnels (vendeur, prestataire, formateur) : activation, mise en attente, suspension, suppression. */
import React from "react";
import { CheckCircle2, PauseCircle, ShieldOff, Trash2, UserCheck } from "lucide-react";
import { Badge, Button, Card, CardHeader, StatusBadge, UserAvatar, DataTable, runBatchAction, type DataTableColumn } from "@/shared/ui";
import type { useNotice } from "@/shared/ui";
import { formatCurrency } from "@/config/constants";
import { timeAgo } from "@/shared/utils/format";
import {
  toUserRow,
  type useAdminProfiles,
  type AdminProfile,
  type AdminUserRow,
  type ProfileStatus,
} from "../../../hooks/useAdminData";
import type { useAdminConfirm } from "../../../hooks/useAdminFeedback";
import { useBulkPinAction } from "../../../hooks/useBulkPinAction";
import { PROFILE_ARCHIVED } from "@/services/api/contract/domains/admin";
import { ROLE_LABELS, type AdminDashboardProps } from "../../../types";
import { allowIf } from "../../../hooks/teamGate";
import { useCan } from "@/shared/shell";
import { PROFILE_STATUS, SUBSCRIPTION_STATUS, profileNotifyButton, profileNotifyRowAction } from "./profileHelpers";
import { useProfileTrash } from "./useProfileTrash";

interface ProProfilesCardProps {
  profilesApi: ReturnType<typeof useAdminProfiles>;
  currency: AdminDashboardProps["currency"];
  /** Le compte titulaire a changé côté serveur (statut du profil répercuté). */
  onUserChanged: (row: AdminUserRow) => void;
  notify: ReturnType<typeof useNotice>["notify"];
  confirm: ReturnType<typeof useAdminConfirm>["confirm"];
}

export const ProProfilesCard: React.FC<ProProfilesCardProps> = ({
  profilesApi,
  currency,
  onUserChanged,
  notify,
  confirm,
}) => {
  const canValidate = useCan("identite.profils", "valider");
  const canDelete = useCan("identite.profils", "supprimer");
  const confirmWithPin = useBulkPinAction(confirm, notify);
  const bulkDeleteProfiles = (rows: AdminProfile[], clear: () => void) =>
    confirmWithPin({
      title: `Supprimer ${rows.length} profil${rows.length > 1 ? "s" : ""} ?`,
      message: "Les profils sélectionnés et leurs abonnements seront déplacés dans la corbeille.",
      confirmLabel: "Supprimer",
      onConfirm: async (pin) => {
        const res = await runBatchAction(rows, async (p) => {
          const err = await profilesApi.remove(p.id, pin);
          return err ? { ok: false, error: err } : { ok: true };
        });
        if (res.failed > 0) notify("error", `${res.succeeded} supprimé(s), ${res.failed} échec(s) : ${res.firstError}`);
        else notify("success", `${res.succeeded} profil(s) déplacé(s) dans la corbeille.`);
        clear();
      },
    });
  const updateProfile = async (p: AdminProfile, status: ProfileStatus) => {
    const { error, user } = await profilesApi.setStatus(p.id, status);
    if (user) onUserChanged(toUserRow(user));
    if (error === PROFILE_ARCHIVED) void profilesApi.reload(); // supprimé entre-temps : il sort de la liste
    const label =
      status === "ACTIVE"
        ? "activé — l'espace est utilisable dès la prochaine connexion"
        : status === "SUSPENDED"
          ? "suspendu"
          : "remis en attente";
    notify(
      error ? "error" : "success",
      error ?? `Profil ${ROLE_LABELS[p.profile_type] ?? p.profile_type} de ${p.full_name || "l'utilisateur"} ${label}.`,
      error ? undefined : profileNotifyButton(p, status),
    );
  };
  const deleteProfile = useProfileTrash(profilesApi.remove, confirm, notify);

  const profileColumns: DataTableColumn<AdminProfile>[] = [
    {
      key: "holder",
      header: "Titulaire",
      primary: true,
      render: (p) => (
        <span className="flex min-w-0 items-center gap-3">
          <UserAvatar name={p.full_name || p.display_name || ""} size={36} />
          <span className="min-w-0">
            <span className="block truncate font-semibold text-navy-900">
              {p.full_name || p.display_name || "Sans nom"}
            </span>
            <span className="block truncate text-[12.5px] text-ink-600">
              {[p.company_name || p.academy_name || p.profession, p.phone].filter(Boolean).join(" · ") || "—"}
            </span>
          </span>
        </span>
      ),
    },
    {
      key: "type",
      header: "Profil",
      render: (p) => <Badge tone="navy">{ROLE_LABELS[p.profile_type] ?? p.profile_type}</Badge>,
    },
    {
      key: "plan",
      header: "Abonnement",
      render: (p) => {
        const s = p.subscriptions[0];
        if (!s) return <span className="text-ink-500">—</span>;
        return (
          <span>
            <span className="block font-semibold">{s.plan_name}</span>
            <span className="block text-[12.5px] text-ink-600">
              {formatCurrency(s.price_fcfa, currency)} · {SUBSCRIPTION_STATUS[s.status] ?? "statut inconnu"}
            </span>
          </span>
        );
      },
    },
    { key: "date", header: "Demande", render: (p) => timeAgo(p.created_at) || "—", hideOnMobile: false },
    { key: "status", header: "Statut", render: (p) => <StatusBadge status={PROFILE_STATUS[p.status] ?? p.status} /> },
  ];

  return (
    <Card padding="lg">
      <CardHeader
        title={
          profilesApi.error || profilesApi.loading
            ? "Profils professionnels"
            : `Profils professionnels (${profilesApi.profiles.length})`
        }
      />
      <p className="-mt-2 mb-4 text-[13.5px] text-ink-600">
        Activez les profils vendeur, prestataire ou formateur une fois l'abonnement réglé : le titulaire accède à son
        espace dès sa prochaine connexion.
      </p>
      {profilesApi.error ? (
        <div className="flex flex-col items-start gap-3 rounded-2xl border border-danger-500/40 bg-danger-500/10 p-4 text-[13.5px] text-navy-900 sm:flex-row sm:items-center sm:justify-between">
          <span>Profils indisponibles : {profilesApi.error}</span>
          <Button size="sm" variant="outline" onClick={profilesApi.reload}>
            Réessayer
          </Button>
        </div>
      ) : (
        <DataTable<AdminProfile>
          pageSize={10}
          label="Profils professionnels"
          rows={profilesApi.profiles}
          loading={profilesApi.loading}
          rowKey={(p) => p.id}
          columns={profileColumns}
          searchText={(p) =>
            `${p.full_name ?? ""} ${p.display_name ?? ""} ${p.company_name ?? ""} ${p.phone ?? ""} ${p.email ?? ""}`
          }
          searchPlaceholder="Rechercher un titulaire…"
          filters={[
            { id: "ALL", label: "Tous" },
            { id: "PENDING", label: "En attente", match: (p) => p.status === "PENDING" },
            { id: "ACTIVE", label: "Actifs", match: (p) => p.status === "ACTIVE" },
            { id: "SUSPENDED", label: "Suspendus", match: (p) => p.status === "SUSPENDED" },
          ]}
          bulkActions={
            canDelete
              ? [{ label: "Supprimer", icon: <Trash2 className="h-4 w-4" />, tone: "danger", onClick: bulkDeleteProfiles }]
              : undefined
          }
          actions={[
            profileNotifyRowAction,
            allowIf(canValidate, {
              label: "Activer",
              icon: <CheckCircle2 className="h-4 w-4" />,
              tone: "primary",
              hidden: (p) => p.status === "ACTIVE",
              onClick: (p) => updateProfile(p, "ACTIVE"),
            }),
            allowIf(canValidate, {
              label: "Mettre en attente",
              icon: <PauseCircle className="h-4 w-4" />,
              hidden: (p) => p.status === "PENDING",
              onClick: (p) => updateProfile(p, "PENDING"),
            }),
            allowIf(canValidate, {
              label: "Suspendre",
              icon: <ShieldOff className="h-4 w-4" />,
              hidden: (p) => p.status === "SUSPENDED",
              onClick: (p) =>
                confirm({
                  title: "Suspendre ce profil ?",
                  message: `${p.full_name || "L'utilisateur"} perdra l'accès à son espace ${ROLE_LABELS[p.profile_type] ?? p.profile_type}. Seul un administrateur pourra lever la suspension (un paiement ne la lève pas).`,
                  confirmLabel: "Suspendre",
                  onConfirm: () => updateProfile(p, "SUSPENDED"),
                }),
            }),
            allowIf(canDelete, {
              label: "Supprimer",
              icon: <Trash2 className="h-4 w-4" />,
              tone: "danger",
              onClick: deleteProfile,
            }),
          ]}
          empty={{
            icon: <UserCheck className="h-5 w-5" />,
            title: "Aucun profil professionnel",
            text: "Les demandes d'activation apparaîtront ici.",
          }}
        />
      )}
    </Card>
  );
};
