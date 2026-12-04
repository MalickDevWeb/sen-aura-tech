/** Support (admin) : priorité, statut, demandeur d'un ticket et colonnes du tableau. */
import React from "react";
import type { SupportTicketDTO } from "@/services/api/contract/domains/quotes";
import { Badge, type BadgeTone, type DataTableColumn } from "@/shared/ui";
import { BusinessStatus } from "@/shared/components/workspace/overviewHelpers";
import { DELETED_ACCOUNT_NAME, displayParty } from "@/shared/domain";
import { timeAgo, POLE_LABELS } from "@/shared/utils/format";

export const PRIORITY_TONE: Record<string, BadgeTone> = {
  Basse: "neutral",
  Moyenne: "info",
  Haute: "warning",
  Urgente: "danger",
};
export const status = (t: { status: string }) => t.status; // déjà normalisé par le mappeur (mappers/workspace.ts)

export const STATUS_LABELS: Record<string, string> = { OUVERT: "Ouvert", EN_COURS: "En cours", RESOLU: "Résolu" };

/** Demandeur affiché : « Compte supprimé » (sans téléphone) si le ticket est anonymisé. */
export const requester = (t: SupportTicketDTO) =>
  t.anonymizedAt ? DELETED_ACCOUNT_NAME : displayParty({ name: t.userName }, "Client").name;

export const ticketColumns: DataTableColumn<SupportTicketDTO>[] = [
  {
    key: "subject",
    header: "Ticket",
    primary: true,
    render: (t) => (
      <span className="block min-w-0 max-w-[22rem]">
        <span className="block truncate font-semibold text-navy-900">{t.subject || "Sans objet"}</span>
        <span className="block text-[12.5px] text-ink-600">{t.id}</span>
      </span>
    ),
  },
  {
    key: "client",
    header: "Client",
    render: (t) => (t.anonymizedAt ? <Badge tone="neutral">{DELETED_ACCOUNT_NAME}</Badge> : <>{requester(t)}</>),
  },
  { key: "pole", header: "Pôle", render: (t) => POLE_LABELS[t.pole] ?? t.pole ?? t.category ?? "—" },
  {
    key: "priority",
    header: "Priorité",
    render: (t) => (t.priority ? <Badge tone={PRIORITY_TONE[t.priority] ?? "neutral"}>{t.priority}</Badge> : "—"),
  },
  { key: "date", header: "Créé", className: "whitespace-nowrap", render: (t) => timeAgo(t.createdAt) || "—" },
  { key: "status", header: "Statut", render: (t) => <BusinessStatus status={status(t)} /> },
];
