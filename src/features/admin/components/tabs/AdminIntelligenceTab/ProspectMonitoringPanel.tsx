import React, { useEffect, useState } from "react";
import { Check } from "lucide-react";
import type {
  IntelligenceProspectDTO,
  IntelligenceProspectMonitoringDTO,
} from "@/services/api/contract/domains/intelligence";
import { intelligenceApi } from "@/services/api/endpoints/intelligence";
import { Badge, Button, Card, CardHeader, Notice } from "@/shared/ui";

interface Props {
  prospect: IntelligenceProspectDTO;
}

const formatDate = (value: string) =>
  new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));

const CHANGE_LABELS: Record<string, string> = {
  address: "Adresse",
  phone: "Téléphone",
  websiteUrl: "Site web",
};

const statusMessage: Record<IntelligenceProspectMonitoringDTO["status"], string> = {
  MATCHED: "Correspondance exacte trouvée dans une source publique.",
  NO_MATCH: "Aucune correspondance exacte lors de cette recherche. Cela ne prouve pas une fermeture.",
  UNAVAILABLE: "OpenStreetMap et Wikidata n'ont pas répondu lors de cette vérification.",
  UNSUPPORTED: "La ville ou le secteur de cette fiche n'est pas pris en charge par la veille.",
};

export const ProspectMonitoringPanel: React.FC<Props> = ({ prospect }) => {
  const [monitoring, setMonitoring] = useState<IntelligenceProspectMonitoringDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [reviewing, setReviewing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    void intelligenceApi.monitoring(prospect.id).then((result) => {
      if (!active) return;
      if (!result.ok || !result.data) {
        setError(result.error ?? "L'état de la veille n'a pas pu être chargé.");
      } else {
        setMonitoring(result.data.monitoring);
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [prospect.id]);

  const review = async () => {
    setError(null);
    setReviewing(true);
    const result = await intelligenceApi.reviewMonitoring(prospect.id);
    setReviewing(false);
    if (!result.ok || !result.data) {
      setError(result.error ?? "Le relevé n'a pas pu être marqué comme consulté.");
      return;
    }
    setMonitoring(result.data.monitoring);
  };

  return (
    <Card padding="lg">
      <CardHeader
        title="Veille quotidienne gratuite"
        action={
          monitoring?.changes.length && !monitoring.reviewedAt ? (
            <Button
              size="sm"
              variant="outline"
              loading={reviewing}
              disabled={loading}
              icon={<Check className="h-4 w-4" />}
              onClick={() => void review()}
            >
              Marquer comme consulté
            </Button>
          ) : undefined
        }
      />
      {error && (
        <Notice tone="error" className="mb-3">
          {error}
        </Notice>
      )}
      {loading ? (
        <p className="text-sm text-ink-600">Chargement de l'état de veille…</p>
      ) : !monitoring ? (
        <p className="text-sm text-ink-600">
          Aucun relevé quotidien enregistré pour l'instant. La veille compare les fiches publiques OpenStreetMap et
          Wikidata; elle ne modifie jamais automatiquement les données du prospect.
        </p>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={monitoring.status === "MATCHED" ? "success" : "neutral"}>
              {monitoring.status === "MATCHED" ? "Correspondance exacte" : monitoring.status}
            </Badge>
            <span className="text-xs text-ink-500">Dernier contrôle : {formatDate(monitoring.lastCheckedAt)}</span>
          </div>
          <p className="text-sm text-ink-700">{statusMessage[monitoring.status]}</p>
          {!!monitoring.sources.length && (
            <p className="text-xs text-ink-500">
              Sources :{" "}
              {monitoring.sources
                .map(
                  (source) => `${source.sourceName} (${source.status === "AVAILABLE" ? "disponible" : "indisponible"})`,
                )
                .join(" · ")}
            </p>
          )}
          {monitoring.candidate?.sourceUrl && (
            <a
              href={monitoring.candidate.sourceUrl}
              target="_blank"
              rel="noreferrer"
              className="break-all text-sm text-navy-800 underline"
            >
              Ouvrir la fiche publique de référence
            </a>
          )}
          {monitoring.changes.length ? (
            <div className="space-y-2">
              <h3 className="font-semibold text-navy-900">Changements publics à vérifier</h3>
              <ul className="space-y-2">
                {monitoring.changes.map((change) => (
                  <li key={change.field} className="rounded-lg border border-ink-100 p-3 text-sm">
                    <p className="font-medium text-navy-900">{CHANGE_LABELS[change.field] ?? change.field}</p>
                    <p className="mt-1 break-words text-ink-600">
                      {change.previousValue ?? "Non renseigné"} → {change.currentValue ?? "Non renseigné"}
                    </p>
                  </li>
                ))}
              </ul>
              {monitoring.reviewedAt && (
                <p className="text-xs text-ink-500">
                  Changement marqué comme consulté le {formatDate(monitoring.reviewedAt)}.
                </p>
              )}
            </div>
          ) : monitoring.status === "MATCHED" ? (
            <p className="text-sm text-ink-600">Aucun changement détecté depuis le relevé précédent.</p>
          ) : null}
          <p className="text-xs text-ink-500">
            Les informations publiques peuvent être incomplètes ou obsolètes. Vérifie-les avant tout contact ou
            modification manuelle du prospect.
          </p>
        </div>
      )}
    </Card>
  );
};
