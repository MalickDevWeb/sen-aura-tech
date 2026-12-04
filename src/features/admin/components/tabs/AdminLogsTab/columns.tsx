/** Journaux (admin) : type d'un événement d'activité et colonnes des tableaux d'audit et d'activité. */
import React from "react";
import { AUDIT_ACTION_LABELS, type AuditEntryDTO } from "@/services/api/contract/domains/admin";
import { Badge, type BadgeTone, type DataTableColumn } from "@/shared/ui";
import { BusinessStatus } from "@/shared/components/workspace/overviewHelpers";
import { auditCategory, auditTone, humanizeDetail } from "./auditLabels";

export type EventType = "quote" | "order" | "user" | "booking";
export interface LogEvent {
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

export const auditColumns: DataTableColumn<AuditEntryDTO>[] = [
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
  {
    key: "actor",
    header: "Par",
    className: "whitespace-nowrap",
    render: (e) => (
      <span className="block">
        {e.actorName || e.actorId}
        {e.teamRole && <span className="block text-[12px] text-ink-600">au titre de : {e.teamRole}</span>}
      </span>
    ),
  },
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

export const activityColumns: DataTableColumn<LogEvent>[] = [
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
