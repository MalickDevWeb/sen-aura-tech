import React from "react";
import { Building2, CircleCheck, CircleX, Clock3, Users } from "lucide-react";
import { PROSPECT_STATUS_LABELS, type ProspectStatus } from "@/domains/intelligence";
import type { IntelligenceProspectStatisticsDTO } from "@/services/api/contract/domains/intelligence";
import { Button, StatCard } from "@/shared/ui";

const PIPELINE_STATUSES: ProspectStatus[] = [
  "NOUVEAU",
  "QUALIFIE",
  "CONTACTE",
  "RENDEZ_VOUS",
  "DEVIS",
  "GAGNE",
  "PERDU",
];
const STATUS_BAR_COLORS: Record<ProspectStatus, string> = {
  NOUVEAU: "bg-navy-700",
  QUALIFIE: "bg-blue-600",
  CONTACTE: "bg-sky-600",
  RENDEZ_VOUS: "bg-indigo-600",
  DEVIS: "bg-gold-500",
  GAGNE: "bg-green-600",
  PERDU: "bg-red-600",
};

interface ProspectPipelineStatisticsProps {
  loading: boolean;
  statistics: IntelligenceProspectStatisticsDTO | null;
  overdueCount: number | null;
  onShowAll: () => void;
  onShowPipeline: () => void;
  onShowStatus: (status: ProspectStatus) => void;
  onShowOverdue: () => void;
}

export const ProspectPipelineStatistics: React.FC<ProspectPipelineStatisticsProps> = ({
  loading,
  statistics,
  overdueCount,
  onShowAll,
  onShowPipeline,
  onShowStatus,
  onShowOverdue,
}) => (
  <section className="mb-5" aria-label="Indicateurs globaux du pipeline commercial">
    <p className="mb-2 text-xs text-ink-500">Indicateurs globaux, indépendants des filtres de la liste</p>
    {loading && !statistics ? (
      <p role="status" className="text-sm text-ink-600">
        Chargement des indicateurs…
      </p>
    ) : statistics ? (
      <>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
          <StatCard
            icon={<Users className="h-5 w-5" />}
            value={statistics.total}
            label="Total prospects"
            onClick={onShowAll}
          />
          <StatCard
            icon={<Building2 className="h-5 w-5" />}
            value={statistics.total - statistics.byStatus.GAGNE - statistics.byStatus.PERDU}
            label="Dans le pipeline"
            tone="info"
            onClick={onShowPipeline}
          />
          <StatCard
            icon={<CircleCheck className="h-5 w-5" />}
            value={statistics.byStatus.GAGNE}
            label="Gagnés"
            tone="success"
            onClick={() => onShowStatus("GAGNE")}
          />
          <StatCard
            icon={<CircleX className="h-5 w-5" />}
            value={statistics.byStatus.PERDU}
            label="Perdus"
            tone="gold"
            onClick={() => onShowStatus("PERDU")}
          />
          {overdueCount !== null && (
            <StatCard
              icon={<Clock3 className="h-5 w-5" />}
              value={overdueCount}
              label="Actions en retard"
              tone="gold"
              onClick={onShowOverdue}
            />
          )}
        </div>
        {overdueCount !== null && overdueCount > 0 && (
          <div className="mt-3">
            <Button size="sm" variant="outline" onClick={onShowOverdue}>
              Voir les actions en retard
            </Button>
          </div>
        )}
        <div className="mt-4 rounded-xl border border-ink-100 bg-white p-4">
          <h3 className="mb-3 text-sm font-semibold text-navy-900">Répartition par statut</h3>
          <div className="grid gap-x-5 gap-y-3 sm:grid-cols-2 xl:grid-cols-4">
            {PIPELINE_STATUSES.map((status) => {
              const count = statistics.byStatus[status];
              const share = statistics.total ? (count / statistics.total) * 100 : 0;
              return (
                <div key={status} aria-label={`${PROSPECT_STATUS_LABELS[status]} : ${count}`}>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="text-ink-700">{PROSPECT_STATUS_LABELS[status]}</span>
                    <span className="font-semibold text-navy-900">{count}</span>
                  </div>
                  <div
                    className="h-1.5 overflow-hidden rounded-full bg-ink-100"
                    role="progressbar"
                    aria-label={`Part des ${PROSPECT_STATUS_LABELS[status].toLowerCase()}`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(share)}
                  >
                    <div
                      className={`h-full rounded-full ${STATUS_BAR_COLORS[status]}`}
                      style={{ width: `${share}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </>
    ) : null}
  </section>
);
