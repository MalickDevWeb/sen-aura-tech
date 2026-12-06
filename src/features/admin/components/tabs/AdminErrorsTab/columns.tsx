/** Onglet « Erreurs » (admin) : niveau d'un problème Sentry (libellé, couleur) et colonnes du tableau. */
import React from "react";
import type { SiteIssueDTO } from "@/services/api/contract/domains/admin";
import { Badge, CellMuted, type BadgeTone, type DataTableColumn } from "@/shared/ui";
import { formatDate, timeAgo } from "@/shared/utils/format";

const LEVELS: Record<string, { label: string; tone: BadgeTone }> = {
  fatal: { label: "Critique", tone: "danger" },
  error: { label: "Erreur", tone: "danger" },
  warning: { label: "Avertissement", tone: "warning" },
  info: { label: "Info", tone: "info" },
  debug: { label: "Débogage", tone: "neutral" },
};

/** Niveau de Sentry → libellé et couleur ; niveau inconnu : affiché tel quel, en neutre. */
export const levelMeta = (level: string) => LEVELS[level] ?? { label: level || "—", tone: "neutral" as BadgeTone };

const count = (n: number) => n.toLocaleString("fr-FR");

export const siteIssueColumns: DataTableColumn<SiteIssueDTO>[] = [
  {
    key: "issue",
    header: "Erreur",
    primary: true,
    render: (i) => (
      <span className="block min-w-0 max-w-[28rem]">
        <span className="block truncate font-semibold text-navy-900" title={i.title}>
          {i.title || "Erreur sans titre"}
        </span>
        {i.shortId && <span className="block text-[12px] text-ink-500">{i.shortId}</span>}
      </span>
    ),
  },
  {
    key: "level",
    header: "Niveau",
    aside: true,
    render: (i) => <Badge tone={levelMeta(i.level).tone}>{levelMeta(i.level).label}</Badge>,
  },
  {
    key: "culprit",
    header: "Où",
    render: (i) =>
      i.culprit ? (
        <span className="block max-w-[16rem] truncate text-[13px] text-ink-700" title={i.culprit}>
          {i.culprit}
        </span>
      ) : (
        <CellMuted>—</CellMuted>
      ),
  },
  {
    key: "count",
    header: "Occurrences",
    align: "right",
    className: "whitespace-nowrap tabular-nums",
    render: (i) => count(i.count),
  },
  {
    key: "users",
    header: "Utilisateurs",
    align: "right",
    className: "whitespace-nowrap tabular-nums",
    render: (i) => count(i.userCount),
  },
  {
    key: "lastSeen",
    header: "Vu pour la dernière fois",
    className: "whitespace-nowrap",
    render: (i) =>
      i.lastSeen ? (
        <span title={formatDate(i.lastSeen, { withTime: true })}>{timeAgo(i.lastSeen)}</span>
      ) : (
        <CellMuted>—</CellMuted>
      ),
  },
];
