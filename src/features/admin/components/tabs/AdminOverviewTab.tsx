import React, { useMemo, useState } from "react";
import {
  Activity,
  ArrowRight,
  BarChart3,
  Eye,
  FileText,
  Server,
  ShoppingBag,
  UserCheck,
  Users,
  Wrench,
} from "lucide-react";
import { formatCurrency } from "@/config/constants";
import {
  ActivityList,
  Button,
  Card,
  CardHeader,
  EmptyState,
  Select,
  StatCard,
  type ActivityItem,
  useNotice,
  Chart,
  dailySeries,
} from "@/shared/ui";
import { useAdminProfiles, useApiHealth } from "../../hooks/useAdminData";
import { BusinessStatus } from "@/shared/components/workspace/overviewHelpers";
import { timeAgo } from "@/shared/utils/format";
import { ROLE_LABELS, toTime, type AdminDashboardProps } from "../../types";

const PERIODS = [
  { value: "7", label: "7 jours" },
  { value: "30", label: "30 jours" },
  { value: "90", label: "90 jours" },
];

export const AdminOverviewTab: React.FC<AdminDashboardProps> = ({
  adminUsers,
  adminPros,
  adminOrders = [],
  adminQuotes,
  currency,
  setAdminTab,
}) => {
  const [period, setPeriod] = useState("30");
  const { health } = useApiHealth();
  const { profiles, loading: profilesLoading, error: profilesError, setStatus } = useAdminProfiles();
  const { notify, noticeEl } = useNotice();
  const [activating, setActivating] = useState<string | null>(null);

  // Activité réelle : création de devis, de commandes et de comptes (horodatages fournis par l'API).
  const sources = useMemo(
    () => ({
      quotes: adminQuotes.map((q) => toTime(q.createdAt)).filter(Boolean),
      orders: adminOrders.map((o) => toTime(o.createdAt)).filter(Boolean),
      users: adminUsers.map((u) => toTime(u.createdAt)).filter(Boolean),
    }),
    [adminQuotes, adminOrders, adminUsers],
  );
  const days = Number(period);
  const since = Date.now() - days * 86400000;
  const points = useMemo(
    () => dailySeries([...sources.quotes, ...sources.orders, ...sources.users], (t) => t, { days }),
    [sources, days],
  );
  const totalInPeriod = points.reduce((s, p) => s + p.value, 0);
  const hasTimestamps = sources.quotes.length + sources.orders.length + sources.users.length > 0;
  const countSince = (list: number[]) => list.filter((t) => t >= since).length;

  const pendingProfiles = profiles.filter((p) => p.status === "PENDING");
  const pendingQuotes = adminQuotes.filter((q) => q.status === "EN_ATTENTE" || q.status === "EN_ETUDE");

  const quoteItems: ActivityItem[] = [...pendingQuotes]
    .sort((a, b) => toTime(b.createdAt) - toTime(a.createdAt))
    .slice(0, 5)
    .map((q) => ({
      id: q.id,
      icon: <FileText className="h-5 w-5" />,
      title: q.serviceTitle || `Devis ${q.id}`,
      subtitle: [
        q.userName,
        timeAgo(q.createdAt),
        q.budgetFCFA ? `Budget ${formatCurrency(q.budgetFCFA, currency)}` : "",
      ]
        .filter(Boolean)
        .join(" · "),
      meta: <BusinessStatus status={q.status} />,
      onClick: () => setAdminTab("quotes"),
    }));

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

      <Card padding="lg" className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold-50 text-gold-700">
            <Eye className="h-5 w-5" />
          </span>
          <div>
            <h3 className="text-[15px] font-bold text-navy-900">Parcourir les espaces</h3>
            <p className="mt-0.5 text-[13px] text-ink-600">
              Ouvrez l'espace Client, Pro, Vendeur, Formateur, Ambassadeur ou Partenaire tel que son titulaire le voit
              (lecture seule).
            </p>
          </div>
        </div>
        <Button
          size="sm"
          variant="soft"
          iconRight={<ArrowRight className="h-4 w-4" />}
          onClick={() => setAdminTab("spaces")}
          className="shrink-0"
        >
          Parcourir
        </Button>
      </Card>

      <Card padding="lg">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h3 className="text-[16px] font-bold text-navy-900">
              Activité sur {PERIODS.find((p) => p.value === period)?.label}
            </h3>
            <p className="mt-0.5 text-[13px] text-ink-600">Nouveaux devis, commandes et comptes créés, par jour.</p>
          </div>
          <Select
            aria-label="Période du graphique"
            options={PERIODS}
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            className="w-full sm:w-40"
          />
        </div>
        {hasTimestamps ? (
          <>
            <Chart
              points={points}
              periodHeader="Jour"
              formatValue={(n) => `${n} événement${n > 1 ? "s" : ""}`}
              label={`Activité quotidienne sur ${days} jours`}
            />
            <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-ink-100 pt-4 sm:grid-cols-4">
              {[
                { label: "Total sur la période", value: totalInPeriod },
                { label: "Devis", value: countSince(sources.quotes) },
                { label: "Commandes", value: countSince(sources.orders) },
                { label: "Comptes", value: countSince(sources.users) },
              ].map((s) => (
                <div key={s.label}>
                  <dt className="text-[12px] text-ink-600">{s.label}</dt>
                  <dd className="text-[18px] font-extrabold text-navy-900">{s.value}</dd>
                </div>
              ))}
            </dl>
          </>
        ) : (
          <EmptyState
            icon={<BarChart3 className="h-5 w-5" />}
            title="Pas encore de données datées"
            text="Le graphique se remplira dès que des devis, commandes ou comptes horodatés seront enregistrés."
          />
        )}
      </Card>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <Card>
          <CardHeader
            title={`Devis à traiter (${pendingQuotes.length})`}
            action={
              <Button
                size="sm"
                variant="ghost"
                iconRight={<ArrowRight className="h-4 w-4" />}
                onClick={() => setAdminTab("quotes")}
              >
                Voir tout
              </Button>
            }
          />
          <ActivityList
            items={quoteItems}
            empty={
              <EmptyState
                icon={<FileText className="h-5 w-5" />}
                title="Aucun devis en attente"
                text="Les nouvelles demandes des clients apparaîtront ici."
              />
            }
          />
        </Card>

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
    </div>
  );
};
