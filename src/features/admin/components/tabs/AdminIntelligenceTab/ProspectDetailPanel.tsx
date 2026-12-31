import React, { useEffect, useRef, useState } from "react";
import { ArrowLeft, ExternalLink, RefreshCw } from "lucide-react";
import {
  CONFIDENCE_LABELS,
  EVIDENCE_STATUS_LABELS,
  PROSPECT_STATUS_LABELS,
  RECORD_TYPE_LABELS,
  type ProspectStatus,
  type SourceType,
} from "@/domains/intelligence";
import type {
  IntelligenceEvidenceDTO,
  IntelligenceProspectDTO,
  IntelligenceSourceDTO,
} from "@/services/api/contract/domains/intelligence";
import { intelligenceApi } from "@/services/api/endpoints/intelligence";
import { Badge, Button, Card, CardHeader, Notice } from "@/shared/ui";
import { ProspectEvidenceForm } from "./ProspectEvidenceForm";
import { ProspectSourceForm } from "./ProspectSourceForm";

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
  OTHER: "Autre",
};
const STATUS_TONES: Record<ProspectStatus, "gold" | "info" | "navy" | "warning" | "success" | "danger"> = {
  NOUVEAU: "gold",
  QUALIFIE: "info",
  CONTACTE: "navy",
  RENDEZ_VOUS: "navy",
  DEVIS: "warning",
  GAGNE: "success",
  PERDU: "danger",
};

const formatDate = (value: string) =>
  new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));

export const ProspectDetailPanel: React.FC<Props> = ({ prospect, onClose }) => {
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
      <Card padding="lg">
        <CardHeader
          title={prospect.name}
          action={
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="ghost"
                icon={<RefreshCw className="h-4 w-4" />}
                loading={loading}
                onClick={refresh}
              >
                Actualiser
              </Button>
              <Button size="sm" variant="outline" icon={<ArrowLeft className="h-4 w-4" />} onClick={onClose}>
                Retour
              </Button>
            </div>
          }
        />
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={STATUS_TONES[prospect.status]}>{PROSPECT_STATUS_LABELS[prospect.status]}</Badge>
          {prospect.sector && <Badge tone="neutral">{prospect.sector}</Badge>}
          {prospect.city && <Badge tone="neutral">{prospect.city}</Badge>}
        </div>
        <div className="mt-4 grid gap-2 text-sm text-ink-700 md:grid-cols-2">
          {prospect.address && <p>Adresse : {prospect.address}</p>}
          {prospect.phone && <p>Téléphone : {prospect.phone}</p>}
          {prospect.nextAction && <p>Prochaine action : {prospect.nextAction}</p>}
          {prospect.nextActionAt && <p>Échéance : {formatDate(prospect.nextActionAt)}</p>}
          {prospect.websiteUrl && (
            <a
              href={prospect.websiteUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-navy-800 underline"
            >
              Site web <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
          )}
        </div>
      </Card>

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
