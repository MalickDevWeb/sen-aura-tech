/**
 * Onglet « Erreurs » (admin) : erreurs du site remontées par Sentry et lues par le serveur
 * (GET /api/v1/plateforme/admin/erreurs) — période 24 h / 7 j / 14 j, actualisation, lien « Ouvrir dans Sentry ».
 * Sans jeton Sentry sur le serveur (`configured: false`) : un bandeau explique la variable à ajouter.
 */
import React, { useState } from "react";
import { ExternalLink, PartyPopper, RefreshCw } from "lucide-react";
import type { SiteErrorPeriod, SiteIssueDTO } from "@/services/api/contract/domains/admin";
import { Button, Card, CardHeader, Chips, DataTable, Notice, type DataTableAction, type TabItem } from "@/shared/ui";
import { useSiteErrors } from "../../../hooks/useSiteErrors";
import { siteIssueColumns } from "./columns";

const PERIODS: TabItem<SiteErrorPeriod>[] = [
  { id: "24h", label: "24 h" },
  { id: "7j", label: "7 j" },
  { id: "14j", label: "14 j" },
];

const PERIOD_TEXT: Record<SiteErrorPeriod, string> = {
  "24h": "les dernières 24 heures",
  "7j": "les 7 derniers jours",
  "14j": "les 14 derniers jours",
};

/** Lien externe (nouvel onglet, rel="noopener noreferrer" posé par DataTable) ; absent sans lien https. */
const OPEN_IN_SENTRY: DataTableAction<SiteIssueDTO>[] = [
  {
    label: "Ouvrir dans Sentry",
    icon: <ExternalLink className="h-4 w-4" />,
    tone: "primary",
    href: (i) => i.permalink,
    hidden: (i) => !i.permalink,
    onClick: () => undefined,
  },
];

const code = "rounded bg-white px-1 font-mono text-[12.5px] text-navy-900";

const NotConfigured: React.FC = () => (
  <Notice tone="warning" title="Sentry n'est pas encore relié au serveur">
    <p>
      Ajoutez la variable <code className={code}>SENTRY_API_TOKEN</code> (jeton Sentry, droits lecture) dans
      l'environnement du serveur (Render), puis redéployez l'API.
    </p>
    <p className="mt-1 text-ink-600">
      Facultatif : <code className={code}>SENTRY_ORG</code> (malick-dev-web) et{" "}
      <code className={code}>SENTRY_PROJECT</code> (sen-aura-tech-frontend) si l'organisation ou le projet changent.
    </p>
  </Notice>
);

export const AdminErrorsTab: React.FC = () => {
  const [period, setPeriod] = useState<SiteErrorPeriod>("24h");
  const { data, loading, error, reload } = useSiteErrors(period);
  const configured = data?.configured !== false;
  const issues = data?.issues ?? [];

  return (
    <Card padding="lg">
      <CardHeader
        title={data?.configured ? `Erreurs du site (${issues.length})` : "Erreurs du site"}
        action={
          <Button
            size="sm"
            variant="ghost"
            icon={<RefreshCw className="h-4 w-4" />}
            loading={loading}
            onClick={() => void reload()}
          >
            Actualiser
          </Button>
        }
      />
      <p className="-mt-2 mb-4 text-[13.5px] text-ink-600">
        Problèmes non résolus remontés par Sentry sur {PERIOD_TEXT[period]}, du plus récent au plus ancien.
      </p>
      {configured && <Chips<SiteErrorPeriod> items={PERIODS} value={period} onChange={setPeriod} className="mb-4" />}
      {error ? (
        <Notice
          tone="error"
          title="Lecture des erreurs impossible"
          action={
            <Button size="sm" variant="outline" onClick={() => void reload()}>
              Réessayer
            </Button>
          }
        >
          {error}
        </Notice>
      ) : !configured ? (
        <NotConfigured />
      ) : (
        <DataTable
          label="Erreurs du site"
          rows={issues}
          loading={loading && !data}
          rowKey={(i) => i.id}
          columns={siteIssueColumns}
          actions={OPEN_IN_SENTRY}
          actionsHeader="Sentry"
          pageSize={10}
          searchText={(i) => `${i.title} ${i.culprit} ${i.shortId}`}
          searchPlaceholder="Rechercher une erreur, une page…"
          frame="inset"
          empty={{
            icon: <PartyPopper className="h-5 w-5" />,
            title: "Aucune erreur sur la période 🎉",
            text: "Sentry n'a vu aucune erreur non résolue pendant cette période.",
          }}
        />
      )}
    </Card>
  );
};
