import React, { useState } from "react";
import { Activity, ArrowRight, Server, ShoppingBag, UserCheck, Users, Wrench } from "lucide-react";
import {
  ActivityList,
  Button,
  Card,
  CardHeader,
  EmptyState,
  StatCard,
  type ActivityItem,
  useNotice,
} from "@/shared/ui";
import { useAdminProfiles, useApiHealth } from "../../../hooks/useAdminData";
import { timeAgo } from "@/shared/utils/format";
import { ROLE_LABELS, type AdminDashboardProps } from "../../../types";
import { ActivityChartCard } from "./ActivityChartCard";
import { PendingQuotesCard } from "./PendingQuotesCard";
import { SpacesShortcutCard } from "./SpacesShortcutCard";
import { PushNotificationsCard } from "../../PushNotificationsCard";

export const AdminOverviewTab: React.FC<AdminDashboardProps> = ({
  adminUsers,
  adminPros,
  adminOrders = [],
  adminQuotes,
  currency,
  setAdminTab,
}) => {
  const { health } = useApiHealth();
  const { profiles, loading: profilesLoading, error: profilesError, setStatus } = useAdminProfiles();
  const { notify, noticeEl } = useNotice();
  const [activating, setActivating] = useState<string | null>(null);

  const pendingProfiles = profiles.filter((p) => p.status === "PENDING");
  const pendingQuotes = adminQuotes.filter((q) => q.status === "EN_ATTENTE" || q.status === "EN_ETUDE");

  const profileItems: ActivityItem[] = pendingProfiles.slice(0, 5).map((p) => ({
    id: p.id,
    icon: <UserCheck className="h-5 w-5" />,
    title: p.full_name || p.display_name || "Profil sans nom",
    subtitle: [ROLE_LABELS[p.profile_type] ?? p.profile_type, p.subscriptions?.[0]?.plan_name, timeAgo(p.created_at)]
      .filter(Boolean)
      .join(" · "),
    meta: (
      <Button
        size="sm"
        variant="soft"
        loading={activating === p.id}
        onClick={async () => {
          setActivating(p.id);
          const { error: err } = await setStatus(p.id, "ACTIVE");
          setActivating(null);
          notify(
            err ? "error" : "success",
            err ??
              `Profil ${ROLE_LABELS[p.profile_type] ?? p.profile_type} de ${p.full_name || "l'utilisateur"} activé.`,
          );
        }}
      >
        Activer
      </Button>
    ),
  }));

  const healthValue = health.state === "loading" ? "…" : health.state === "up" ? "En ligne" : "Hors ligne";
  const healthLabel =
    health.state === "up" && health.latencyMs !== undefined
      ? `Disponibilité · ${health.latencyMs} ms`
      : "Disponibilité API";

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          icon={<Users className="h-5 w-5" />}
          value={adminUsers.length}
          label="Utilisateurs"
          onClick={() => setAdminTab("users")}
        />
        <StatCard
          icon={<Wrench className="h-5 w-5" />}
          value={adminPros.length}
          label="Pros"
          tone="info"
          onClick={() => setAdminTab("pros")}
        />
        <StatCard
          icon={<ShoppingBag className="h-5 w-5" />}
          value={adminOrders.length}
          label="Commandes"
          tone="gold"
          onClick={() => setAdminTab("store")}
        />
        <StatCard
          icon={<Server className="h-5 w-5" />}
          value={healthValue}
          label={healthLabel}
          tone={health.state === "down" ? "gold" : "success"}
          onClick={() => setAdminTab("logs")}
        />
      </div>

      {noticeEl}

      <SpacesShortcutCard onBrowse={() => setAdminTab("spaces")} />

      <ActivityChartCard adminQuotes={adminQuotes} adminOrders={adminOrders} adminUsers={adminUsers} />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <PendingQuotesCard pendingQuotes={pendingQuotes} currency={currency} setAdminTab={setAdminTab} />

        <Card>
          <CardHeader
            title={
              profilesError || profilesLoading ? "Profils à valider" : `Profils à valider (${pendingProfiles.length})`
            }
            action={
              <Button
                size="sm"
                variant="ghost"
                iconRight={<ArrowRight className="h-4 w-4" />}
                onClick={() => setAdminTab("users")}
              >
                Voir tout
              </Button>
            }
          />
          {profilesLoading ? (
            <p className="py-6 text-center text-[13.5px] text-ink-600" role="status">
              Chargement des profils…
            </p>
          ) : profilesError ? (
            <EmptyState icon={<Activity className="h-5 w-5" />} title="Profils indisponibles" text={profilesError} />
          ) : (
            <ActivityList
              items={profileItems}
              empty={
                <EmptyState
                  icon={<UserCheck className="h-5 w-5" />}
                  title="Aucun profil en attente"
                  text="Les demandes d'activation (vendeur, prestataire, formateur) apparaîtront ici."
                />
              }
            />
          )}
        </Card>
      </div>

      <PushNotificationsCard />
    </div>
  );
};
