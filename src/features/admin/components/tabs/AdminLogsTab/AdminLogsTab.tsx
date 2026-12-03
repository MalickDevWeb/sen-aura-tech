import React, { useMemo } from "react";
import { sessionData } from "@/shared/shell";
import { FileText } from "lucide-react";
import { formatCurrency } from "@/config/constants";
import { Card, CardHeader, DataTable } from "@/shared/ui";
import { useApiHealth, useAuditLog } from "../../../hooks/useAdminData";
import { toTime, type AdminDashboardProps } from "../../../types";
import { POLE_LABELS } from "@/shared/utils/format";
import { AuditLogCard } from "./AuditLogCard";
import { activityColumns as columns, type LogEvent } from "./columns";
import { HealthCard } from "./HealthCard";

/**
 * État de l'API (mesuré) + journal d'activité reconstitué à partir des enregistrements datés
 * (devis, commandes, comptes, interventions), et journal d'audit du serveur (GET /api/admin/audit-log :
 * actions sensibles — rôles, PIN, validations, consultations « Voir comme »…).
 */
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
      ...sessionData.bookings.map((b) => ({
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

  return (
    <div className="space-y-5">
      <HealthCard health={health} check={check} />

      <AuditLogCard auditLog={auditLog} />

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
