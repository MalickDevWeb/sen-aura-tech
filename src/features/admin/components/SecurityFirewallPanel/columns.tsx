/** Pare-feu : délai avant déblocage automatique et colonnes du tableau des IP surveillées. */
import React from "react";
import type { BlockedIpDTO, SecuritySettingsDTO } from "@/services/api/contract/domains/admin";
import { Badge, type DataTableColumn } from "@/shared/ui";

export const remaining = (unlocksAt: string | null) => {
  if (!unlocksAt) return "—";
  const ms = new Date(unlocksAt).getTime() - Date.now();
  if (Number.isNaN(ms)) return "—";
  if (ms <= 0) return "Expiré";
  const mins = Math.ceil(ms / 60000);
  return `${mins} min`;
};

export const firewallColumns = (settings: SecuritySettingsDTO | null): DataTableColumn<BlockedIpDTO>[] => [
  {
    key: "ip",
    header: "Adresse IP",
    primary: true,
    render: (b) => <span className="font-semibold text-navy-900">{b.ipAddress}</span>,
  },
  { key: "reason", header: "Motif", render: (b) => <span className="line-clamp-2">{b.reason || "—"}</span> },
  {
    key: "attempts",
    header: "Tentatives",
    render: (b) => (
      <Badge tone={settings && b.attempts >= settings.maxAttempts ? "danger" : "warning"}>{b.attempts} ×</Badge>
    ),
  },
  {
    key: "status",
    header: "Statut",
    render: (b) =>
      b.status === "BLOCKED" ? <Badge tone="danger">Bloquée</Badge> : <Badge tone="warning">Alerte</Badge>,
  },
  { key: "unlock", header: "Déblocage auto", className: "whitespace-nowrap", render: (b) => remaining(b.unlocksAt) },
];
