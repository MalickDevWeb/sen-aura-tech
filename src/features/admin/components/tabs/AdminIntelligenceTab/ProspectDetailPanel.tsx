import React, { useEffect, useRef, useState } from "react";
import { CONFIDENCE_LABELS, EVIDENCE_STATUS_LABELS, RECORD_TYPE_LABELS, type SourceType } from "@/domains/intelligence";
import type {
  IntelligenceEvidenceDTO,
  IntelligenceProspectDTO,
  IntelligenceSourceDTO,
} from "@/services/api/contract/domains/intelligence";
import { intelligenceApi } from "@/services/api/endpoints/intelligence";
import { Badge, Card, CardHeader, Notice } from "@/shared/ui";
import { ProspectEvidenceForm } from "./ProspectEvidenceForm";
import { ProspectSourceForm } from "./ProspectSourceForm";
import { ProspectActionsPanel } from "./ProspectActionsPanel";
import { ProspectAnalysisPanel } from "./ProspectAnalysisPanel";
import { ProspectContactPlaybook } from "./ProspectContactPlaybook";
import { ProspectIdentityCard } from "./ProspectIdentityCard";
import { ProspectMonitoringPanel } from "./ProspectMonitoringPanel";
import { ProspectQuotePanel } from "./ProspectQuotePanel";

interface Props {
  prospect: IntelligenceProspectDTO;
  onClose: () => void;
}

const SOURCE_LABELS: Record<SourceType, string> = {
  OFFICIAL_SITE: "Site officiel",
  PUBLIC_DIRECTORY: "Annuaire public",
  NEWS: "Actualité",
  SOCIAL_NETWORK: "Réseau social",
  CSV_IMPORT: "Import CSV",
  MANUAL: "Saisie manuelle",
  GOOGLE_PLACES: "Google Places",
  OPENSTREETMAP: "OpenStreetMap",
  OTHER: "Autre",
};
const formatDate = (value: string) =>
  new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));

export const ProspectDetailPanel: React.FC<Props> = ({ prospect, onClose }) => {
  const [currentProspect, setCurrentProspect] = useState(prospect);
  const [sources, setSources] = useState<IntelligenceSourceDTO[]>([]);
  const [evidences, setEvidences] = useState<IntelligenceEvidenceDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [sourceError, setSourceError] = useState<string | null>(null);
  const [evidenceError, setEvidenceError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const requestId = useRef(0);

  useEffect(() => {
    const currentRequest = ++requestId.current;
    setLoading(true);
    setSourceError(null);
    setEvidenceError(null);
    void Promise.all([intelligenceApi.sources(prospect.id), intelligenceApi.evidences(prospect.id)]).then(
      ([sourceResult, evidenceResult]) => {
        if (currentRequest !== requestId.current) return;
        if (!sourceResult.ok || !sourceResult.data) {
          setSourceError(sourceResult.error ?? "Les sources n'ont pas pu être chargées.");
        } else {
          setSources(sourceResult.data.sources);
        }
        if (!evidenceResult.ok || !evidenceResult.data) {
          setEvidenceError(evidenceResult.error ?? "Les preuves n'ont pas pu être chargées.");
        } else {
          setEvidences(evidenceResult.data.evidences);
        }
        setLoading(false);
      },
    );
    return () => {
      requestId.current += 1;
    };
  }, [prospect.id, refreshKey]);

  const refresh = () => setRefreshKey((key) => key + 1);
  const sourceById = new Map(sources.map((source) => [source.id, source]));
  return (
    <div className="space-y-5">
      <ProspectIdentityCard prospect={currentProspect} loading={loading} onRefresh={refresh} onClose={onClose} />

      <ProspectActionsPanel prospect={currentProspect} onUpdated={(updated) => setCurrentProspect(updated)} />
      <ProspectContactPlaybook
        prospect={currentProspect}
        sources={sources}
        evidences={evidences}
        loading={loading}
        sourcesError={sourceError}
        evidenceError={evidenceError}
      />
      <ProspectMonitoringPanel prospect={currentProspect} />
      <ProspectQuotePanel prospect={currentProspect} />
      <ProspectAnalysisPanel
        prospect={currentProspect}
        sources={sources}
        evidences={evidences}
        sourcesLoading={loading}
        sourcesError={sourceError}
        evidenceError={evidenceError}
      />

      <div className="grid gap-5 xl:grid-cols-2">
        <Card padding="lg">
          <CardHeader title={`Sources (${sources.length})`} />
          {sourceError && <Notice tone="error">Impossible de charger les sources : {sourceError}</Notice>}
          {loading ? (
            <p className="text-sm text-ink-600">Chargement des sources…</p>
          ) : sources.length ? (
            <ul className="mb-4 space-y-3">
              {sources.map((source) => (
                <li key={source.id} className="rounded-xl border border-ink-100 p-3">
                  <p className="font-semibold text-navy-900">{source.title || SOURCE_LABELS[source.sourceType]}</p>
                  <p className="mt-1 text-xs text-ink-600">
                    {SOURCE_LABELS[source.sourceType]}
                    {source.publisher ? ` · ${source.publisher}` : ""}
                    {` · consultée le ${formatDate(source.accessedAt)}`}
                  </p>
                  {source.url && (
                    <a
                      href={source.url}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1 block break-all text-sm text-navy-800 underline"
                    >
                      {source.url}
                    </a>
                  )}
                  {source.excerpt && <p className="mt-2 whitespace-pre-wrap text-sm text-ink-700">{source.excerpt}</p>}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mb-4 text-sm text-ink-600">Aucune source enregistrée pour ce prospect.</p>
          )}
          <ProspectSourceForm prospectId={prospect.id} onCreated={refresh} />
        </Card>

        <Card padding="lg">
          <CardHeader title={`Informations et preuves (${evidences.length})`} />
          {evidenceError && <Notice tone="error">Impossible de charger les preuves : {evidenceError}</Notice>}
          {loading ? (
            <p className="text-sm text-ink-600">Chargement des preuves…</p>
          ) : evidences.length ? (
            <ul className="mb-4 space-y-3">
              {evidences.map((evidence) => {
                const source = sourceById.get(evidence.sourceId);
                const statusTone =
                  evidence.status === "VERIFIEE"
                    ? "success"
                    : evidence.status === "CONTRADICTOIRE"
                      ? "danger"
                      : "warning";
                return (
                  <li key={evidence.id} className="rounded-xl border border-ink-100 p-3">
                    <div className="flex flex-wrap gap-2">
                      <Badge tone={statusTone}>{EVIDENCE_STATUS_LABELS[evidence.status]}</Badge>
                      <Badge tone="neutral">{RECORD_TYPE_LABELS[evidence.claimType]}</Badge>
                      <Badge tone="neutral">Confiance : {CONFIDENCE_LABELS[evidence.confidence]}</Badge>
                    </div>
                    <p className="mt-2 whitespace-pre-wrap text-sm text-ink-800">{evidence.statement}</p>
                    <p className="mt-2 text-xs text-ink-600">
                      Source : {source?.title || source?.url || SOURCE_LABELS[source?.sourceType ?? "OTHER"]}
                    </p>
                    <p className="text-xs text-ink-600">Enregistrée le {formatDate(evidence.recordedAt)}</p>
                    {evidence.verifiedAt && (
                      <p className="mt-1 break-all text-xs text-ink-600">
                        Vérifiée le {formatDate(evidence.verifiedAt)}
                        {evidence.verifiedByUserId && (
                          <>
                            {" · Responsable (ID du compte) : "}
                            <span className="font-mono">{evidence.verifiedByUserId}</span>
                          </>
                        )}
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mb-4 text-sm text-ink-600">Aucune information rattachée à une source.</p>
          )}
          <ProspectEvidenceForm prospectId={prospect.id} sources={sources} onCreated={refresh} />
        </Card>
      </div>
    </div>
  );
};
