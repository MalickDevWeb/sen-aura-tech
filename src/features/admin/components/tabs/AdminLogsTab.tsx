import React, { useMemo } from "react";
import { Clock, Database, FileText, RefreshCw, Server, ShieldCheck } from "lucide-react";
import { AUDIT_ACTION_LABELS, type AuditEntryDTO } from "@/services/api/contract/domains/admin";
import { store } from "@/shared/state/store";
import { formatCurrency } from "@/config/constants";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  StatCard,
  type BadgeTone,
  DataTable,
  type DataTableColumn,
} from "@/shared/ui";
import { useApiHealth, useAuditLog } from "../../hooks/useAdminData";
import { BusinessStatus } from "@/shared/components/workspace/overviewHelpers";
import { ROLE_LABELS, toTime, type AdminDashboardProps } from "../../types";
import { POLE_LABELS } from "@/shared/utils/format";

type EventType = "quote" | "order" | "user" | "booking";
interface LogEvent {
  id: string;
  at: number;
  type: EventType;
  title: string;
  detail: string;
  status?: string;
}

const TYPE_META: Record<EventType, { label: string; tone: BadgeTone }> = {
  quote: { label: "Devis", tone: "gold" },
  order: { label: "Commande", tone: "info" },
  user: { label: "Compte", tone: "navy" },
  booking: { label: "Intervention", tone: "neutral" },
};

/**
 * État de l'API (mesuré) + journal d'activité reconstitué à partir des enregistrements datés
 * (devis, commandes, comptes, interventions), et journal d'audit du serveur (GET /api/admin/audit-log :
 * actions sensibles — rôles, PIN, validations, consultations « Voir comme »…).
 */
const auditTone = (action: string): BadgeTone =>
  action.startsWith("VIEW_AS")
    ? "gold"
    : /DELETED|SUSPEND|UNVERIFIED/.test(action)
      ? "danger"
      : action.startsWith("PIN") || action.startsWith("SECURITY") || action === "IP_UNBLOCKED"
        ? "warning"
        : "navy";

/** Catégorie lisible d'une action d'audit (le code brut n'est jamais affiché). */
const AUDIT_CATEGORIES: [RegExp, string][] = [
  [/^VIEW_AS/, "Voir comme"],
  [/^(USER|PROFILE|PIN)/, "Compte"],
  [/^(SECURITY|IP_)/, "Sécurité"],
  [/^ambassador\./, "Ambassadeur"],
  [/^PARTNER/, "Partenaire"],
  [/^(QUOTE|TICKET)/, "Devis & support"],
  [/^(ORDER|INVOICE|PRODUCT|VENDOR)/, "Boutique"],
  [/^(COURSE|ENROLLMENT|CERTIFICATE|TRAINER)/, "Academy"],
  [/^(PRO_|PROVIDER|BOOKING)/, "Prestataire"],
  [/^CONFIG/, "Configuration"],
];
/** Codes techniques fréquents dans le détail d'une action (rôles, statuts) → libellés français. */
const DETAIL_CODES: Record<string, string> = {
  ...ROLE_LABELS,
  EN_ATTENTE: "en attente",
  SUCCES: "payé",
  ECHEC: "échoué",
  EN_PREPARATION: "en préparation",
  EXPEDIEE: "expédiée",
  LIVREE: "livrée",
  ANNULEE: "annulée",
  ACTIVE: "actif",
  PENDING: "en attente",
  SUSPENDED: "suspendu",
  OUVERT: "ouvert",
  EN_COURS: "en cours",
  RESOLU: "résolu",
  VALIDE: "validé",
  REFUSE: "refusé",
  PAYE: "payé",
  REJETE: "rejeté",
  CONFIRMEE: "confirmée",
  ACCEPTEE: "acceptée",
  EN_ROUTE: "en route",
  SUR_SITE: "sur site",
  TRAVAUX_EN_COURS: "travaux en cours",
  TERMINEE: "terminée",
  DISPONIBLE: "disponible",
  EN_ETUDE: "en étude",
  PROPOSITION_ENVOYEE: "proposition envoyée",
  GRATUIT: "gratuit",
  BROUILLON: "brouillon",
  PUBLIE: "publié",
};
/** Champs modifiés (liste technique « title,category,… ») → libellés lisibles. */
const FIELD_LABELS: Record<string, string> = {
  title: "titre",
  category: "catégorie",
  level: "niveau",
  description: "description",
  duration: "durée",
  durationHours: "durée",
  priceFCFA: "prix",
  mediaType: "type de média",
  mainMediaUrl: "média principal",
  attachmentImages: "images",
  curriculum: "programme",
  status: "statut",
  name: "nom",
  fullName: "nom",
  phone: "téléphone",
  email: "e-mail",
  region: "ville",
  bio: "présentation",
  skills: "compétences",
  stock: "stock",
  images: "images",
  role: "rôle",
};
const humanizeFields = (text: string) =>
  /^[a-zA-Z]+(\s*,\s*[a-zA-Z]+)+$/.test(text.trim())
    ? `Champs modifiés : ${[...new Set(text.split(",").map((f) => FIELD_LABELS[f.trim()] ?? f.trim()))].join(", ")}`
    : text;
const humanizeDetail = (text?: string) =>
  humanizeFields(text || "")
    .replace(/\b[A-Z][A-Z_]{2,}\b/g, (code) => DETAIL_CODES[code] ?? code)
    .replace(/\b(\d{4,}) FCFA\b/g, (_, n: string) => `${Number(n).toLocaleString("fr-FR")} FCFA`);

const auditCategory = (action: string) => AUDIT_CATEGORIES.find(([re]) => re.test(action))?.[1] ?? "Autre";

const auditColumns: DataTableColumn<AuditEntryDTO>[] = [
  {
    key: "action",
    header: "Action",
    primary: true,
    render: (e) => (
      <span className="block min-w-0 max-w-[30rem]">
        <span className="block font-semibold text-navy-900">{AUDIT_ACTION_LABELS[e.action] ?? e.action}</span>
        {(() => {
          const detail =
            [e.targetName ? `Cible : ${e.targetName}` : "", humanizeDetail(e.details)].filter(Boolean).join(" · ") ||
            "—";
          return (
            <span className="block truncate text-[12.5px] text-ink-600" title={detail}>
              {detail}
            </span>
          );
        })()}
      </span>
    ),
  },
  { key: "actor", header: "Par", className: "whitespace-nowrap", render: (e) => e.actorName || e.actorId },
  { key: "type", header: "Type", render: (e) => <Badge tone={auditTone(e.action)}>{auditCategory(e.action)}</Badge> },
  {
    key: "date",
    header: "Date",
    className: "whitespace-nowrap",
    render: (e) =>
      new Date(e.at).toLocaleString("fr-FR", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }),
  },
];
export const AdminLogsTab: React.FC<AdminDashboardProps> = ({
  adminQuotes,
  adminOrders = [],
  adminUsers,
  currency,
}) => {
  const { health, check } = useApiHealth();
  const auditLog = useAuditLog();

  const events = useMemo<LogEvent[]>(() => {
    const list: LogEvent[] = [
      ...adminQuotes.map((q) => ({
        id: `q-${q.id}`,
        at: toTime(q.createdAt),
        type: "quote" as const,
        title: `Demande de devis ${q.id}`,
        detail: [q.userName, q.serviceTitle, POLE_LABELS[q.pole]].filter(Boolean).join(" · "),
        status: q.status,
      })),
      ...adminOrders.map((o) => ({
        id: `o-${o.id}`,
        at: toTime(o.createdAt),
        type: "order" as const,
        title: `Commande #${o.id}`,
        detail: [o.userName, o.totalFCFA ? formatCurrency(o.totalFCFA, currency) : ""].filter(Boolean).join(" · "),
        status: o.paymentStatus,
      })),
      ...adminUsers.map((u) => ({
        id: `u-${u.id}`,
        at: toTime(u.createdAt),
        type: "user" as const,
        title: `Compte créé : ${u.name || "utilisateur"}`,
        detail: u.role || "",
      })),
      ...store.bookings.map((b) => ({
        id: `b-${b.id}`,
        at: toTime(b.createdAt),
        type: "booking" as const,
        title: `Intervention ${b.id}`,
        detail: [b.clientName, b.proName, b.proCategory].filter(Boolean).join(" · "),
        status: b.status,
      })),
    ];
    return list.filter((e) => e.at).sort((a, b) => b.at - a.at);
  }, [adminQuotes, adminOrders, adminUsers, currency]);

  const columns: DataTableColumn<LogEvent>[] = [
    {
      key: "event",
      header: "Événement",
      primary: true,
      render: (e) => (
        <span className="block min-w-0">
          <span className="block font-semibold text-navy-900">{e.title}</span>
          {e.detail && <span className="block truncate text-[12.5px] text-ink-600">{e.detail}</span>}
        </span>
      ),
    },
    {
      key: "type",
      header: "Type",
      render: (e) => <Badge tone={TYPE_META[e.type].tone}>{TYPE_META[e.type].label}</Badge>,
    },
    {
      key: "date",
      header: "Date",
      className: "whitespace-nowrap",
      render: (e) =>
        new Date(e.at).toLocaleString("fr-FR", {
          day: "numeric",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }),
    },
    {
      key: "status",
      header: "Statut",
      render: (e) => (e.status ? <BusinessStatus status={e.status} /> : <span className="text-ink-500">—</span>),
    },
  ];

  const stateLabel = health.state === "loading" ? "Vérification…" : health.state === "up" ? "En ligne" : "Hors ligne";

  return (
    <div className="space-y-5">
      <Card padding="lg">
        <CardHeader
          title="État de la plateforme"
          action={
            <Button
              size="sm"
              variant="ghost"
              icon={<RefreshCw className="h-4 w-4" />}
              loading={health.state === "loading"}
              onClick={check}
            >
              Vérifier
            </Button>
          }
        />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard
            icon={<Server className="h-5 w-5" />}
            value={stateLabel}
            label="API"
            tone={health.state === "down" ? "gold" : "success"}
          />
          <StatCard
            icon={<Clock className="h-5 w-5" />}
            value={health.latencyMs !== undefined ? `${health.latencyMs} ms` : "—"}
            label="Temps de réponse"
            tone="info"
          />
          <StatCard
            icon={<Database className="h-5 w-5" />}
            value={
              health.state === "up"
                ? health.databaseConfigured
                  ? "Configurée"
                  : health.mode === "mock"
                    ? "Mode démo"
                    : "Absente"
                : "—"
            }
            label="Base de données"
            tone={health.state === "up" && !health.databaseConfigured && health.mode !== "mock" ? "gold" : "navy"}
          />
          <StatCard
            icon={<RefreshCw className="h-5 w-5" />}
            value={
              health.checkedAt
                ? new Date(health.checkedAt).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })
                : "—"
            }
            label="Dernière vérification"
          />
        </div>
      </Card>

      <Card padding="lg">
        <CardHeader
          title={auditLog.error ? "Journal d'audit" : `Journal d'audit (${auditLog.entries.length})`}
          action={
            <Button
              size="sm"
              variant="ghost"
              icon={<RefreshCw className="h-4 w-4" />}
              loading={auditLog.loading}
              onClick={auditLog.reload}
            >
              Actualiser
            </Button>
          }
        />
        <p className="-mt-2 mb-4 text-[13.5px] text-ink-600">
          Actions sensibles enregistrées par le serveur : comptes, rôles, PIN, validations, pare-feu, consultations «
          Voir comme ».
        </p>
        {auditLog.error ? (
          <p
            role="alert"
            className="rounded-2xl border border-danger-500/40 bg-danger-500/10 p-4 text-[13.5px] text-navy-900"
          >
            Journal indisponible : {auditLog.error}
          </p>
        ) : (
          <DataTable
            label="Journal d'audit"
            rows={auditLog.entries}
            loading={auditLog.loading && !auditLog.entries.length}
            rowKey={(e) => e.id}
            columns={auditColumns}
            pageSize={10}
            searchText={(e) =>
              `${AUDIT_ACTION_LABELS[e.action] ?? e.action} ${e.actorName ?? ""} ${e.targetName ?? ""} ${e.details ?? ""}`
            }
            searchPlaceholder="Rechercher une action, un compte…"
            filters={[
              { id: "ALL", label: "Tout" },
              { id: "VIEW_AS", label: "Voir comme", match: (e) => e.action.startsWith("VIEW_AS") },
              {
                id: "USER",
                label: "Comptes",
                match: (e) => e.action.startsWith("USER") || e.action.startsWith("PROFILE"),
              },
              {
                id: "SECU",
                label: "Sécurité",
                match: (e) =>
                  e.action.startsWith("PIN") || e.action.startsWith("SECURITY") || e.action === "IP_UNBLOCKED",
              },
            ]}
            empty={{
              icon: <ShieldCheck className="h-5 w-5" />,
              title: "Journal vide",
              text: "Les actions d'administration apparaîtront ici.",
            }}
          />
        )}
      </Card>

      <Card padding="lg">
        <CardHeader title={`Journal d'activité (${events.length})`} />
        <p className="-mt-2 mb-4 text-[13.5px] text-ink-600">
          Reconstitué à partir des devis, commandes, comptes et interventions enregistrés.
        </p>
        <DataTable
          label="Journal d'activité"
          rows={events}
          rowKey={(e) => e.id}
          columns={columns}
          pageSize={15}
          searchText={(e) => `${e.title} ${e.detail}`}
          searchPlaceholder="Rechercher un événement…"
          filters={[
            { id: "ALL", label: "Tout" },
            { id: "quote", label: "Devis", match: (e) => e.type === "quote" },
            { id: "order", label: "Commandes", match: (e) => e.type === "order" },
            { id: "user", label: "Comptes", match: (e) => e.type === "user" },
            { id: "booking", label: "Interventions", match: (e) => e.type === "booking" },
          ]}
          empty={{
            icon: <FileText className="h-5 w-5" />,
            title: "Aucun événement daté",
            text: "Les nouveaux devis, commandes et comptes apparaîtront ici.",
          }}
        />
      </Card>
    </div>
  );
};
