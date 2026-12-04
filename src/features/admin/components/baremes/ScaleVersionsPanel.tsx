/**
 * Écran générique d'un barème daté : version en vigueur, versions à venir, historique complet (ajout seul) et
 * « Publier une nouvelle version à partir du … ». Branché pour chaque barème via sa ScaleDefinition (./scales/).
 */
import React from "react";
import { useCan } from "@/shared/shell";
import { CalendarClock, History, Plus, RefreshCw } from "lucide-react";
import type { ScaleVersionDTO } from "@/services/api/contract/domains/baremes.schemas";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  Chips,
  DataTable,
  Notice,
  type BadgeTone,
  type DataTableColumn,
} from "@/shared/ui";
import { formatDate } from "@/shared/utils/format";
import { PublishVersionDialog } from "./PublishVersionDialog";
import { usePublishVersion } from "./usePublishVersion";
import { useScaleVersions, versionState, type VersionState } from "./useScaleVersions";
import type { ScaleDefinition } from "./types";

const STATES: Record<VersionState, { label: string; tone: BadgeTone }> = {
  EN_VIGUEUR: { label: "En vigueur", tone: "success" },
  A_VENIR: { label: "À venir", tone: "gold" },
  TERMINEE: { label: "Terminée", tone: "neutral" },
};

const period = (v: ScaleVersionDTO) =>
  `Du ${formatDate(v.validFrom, { withTime: true })}${v.validTo ? ` au ${formatDate(v.validTo, { withTime: true })}` : ""}`;

export function ScaleVersionsPanel<V extends ScaleVersionDTO>({ def }: { def: ScaleDefinition<V> }) {
  const data = useScaleVersions(def);
  const publish = usePublishVersion(def, () => void data.reload());
  const scopeLabel = data.scopes.find((o) => o.id === data.scope)?.label;
  const canPublish = useCan(def.resource, "creer");

  const columns: DataTableColumn<V>[] = [
    { key: "period", header: "Période", primary: true, render: (v) => period(v) },
    {
      key: "state",
      header: "État",
      aside: true,
      render: (v) => <Badge tone={STATES[versionState(v)].tone}>{STATES[versionState(v)].label}</Badge>,
    },
    ...def.values.map((c, i) => ({ key: `value-${i}`, header: c.header, render: c.render })),
    { key: "by", header: "Publié par", hideOnMobile: true, render: (v) => v.publishedByName || "—" },
  ];

  return (
    <div className="space-y-4">
      <p className="text-[13.5px] text-ink-600">{def.description}</p>
      {data.scopes.length > 0 && data.scope && (
        <Chips items={data.scopes} value={data.scope} onChange={(id) => data.setScope(id)} />
      )}
      {data.error && (
        <Notice
          tone="error"
          action={
            <Button size="sm" variant="outline" onClick={() => void data.reload()}>
              Réessayer
            </Button>
          }
        >
          {data.error}
        </Notice>
      )}

      <Card padding="lg">
        <CardHeader
          title={`En vigueur${scopeLabel ? ` · ${scopeLabel}` : ""}`}
          action={
            canPublish && (
              <Button size="sm" icon={<Plus className="h-4 w-4" />} onClick={() => publish.start(data.current)}>
                Publier une nouvelle version
              </Button>
            )
          }
        />
        {data.current ? (
          <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {def.values.map((c) => (
              <div key={c.header} className="rounded-2xl bg-ink-50 px-4 py-3">
                <dt className="text-[12px] font-semibold uppercase tracking-wide text-ink-500">{c.header}</dt>
                <dd className="mt-1 text-[15px] font-semibold text-navy-900">{c.render(data.current!)}</dd>
              </div>
            ))}
          </dl>
        ) : (
          !data.loading && <Notice tone="warning">Aucune version en vigueur : publiez-en une.</Notice>
        )}
        {data.current && <p className="mt-3 text-[12.5px] text-ink-600">{period(data.current)}.</p>}
        {data.upcoming.map((v) => (
          <Notice key={v.id} tone="info" className="mt-3" title="Version à venir">
            <CalendarClock className="mr-1 inline h-4 w-4" aria-hidden="true" />
            Appliquée à partir du {formatDate(v.validFrom, { withTime: true })}.
          </Notice>
        ))}
      </Card>

      <Card padding="lg">
        <CardHeader
          title={
            <span className="inline-flex items-center gap-2">
              <History className="h-4 w-4" aria-hidden="true" /> Historique des versions
            </span>
          }
          action={
            <Button
              size="sm"
              variant="ghost"
              icon={<RefreshCw className="h-4 w-4" />}
              loading={data.loading}
              onClick={() => void data.reload()}
            >
              Actualiser
            </Button>
          }
        />
        <DataTable
          frame="inset"
          label={`Historique : ${def.label}`}
          rows={data.versions}
          rowKey={(v) => v.id}
          loading={data.loading && !data.versions.length}
          columns={columns}
          highlight={(v) => versionState(v) === "EN_VIGUEUR"}
          empty={{
            icon: <History className="h-5 w-5" />,
            title: "Aucune version",
            text: "Ce barème n'a encore aucune version.",
          }}
        />
      </Card>

      <PublishVersionDialog
        def={def}
        state={publish}
        scope={data.scope}
        scopeLabel={scopeLabel}
        onReload={() => void data.reload()}
      />
    </div>
  );
}
