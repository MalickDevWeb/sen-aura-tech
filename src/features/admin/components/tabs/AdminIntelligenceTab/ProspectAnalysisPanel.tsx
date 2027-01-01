import React, { useEffect, useState } from "react";
import { Check, RotateCcw, Sparkles } from "lucide-react";
import type {
  IntelligenceEvidenceDTO,
  IntelligenceProspectAnalysisDTO,
  IntelligenceProspectDTO,
  IntelligenceSourceDTO,
} from "@/services/api/contract/domains/intelligence";
import { intelligenceApi } from "@/services/api/endpoints/intelligence";
import { Badge, Button, Card, CardHeader, Notice } from "@/shared/ui";
import { ProspectDossierExportActions } from "./ProspectDossierExportActions";
import { ProspectOutcomeBenchmark } from "./ProspectOutcomeBenchmark";

interface Props {
  prospect: IntelligenceProspectDTO;
  sources: IntelligenceSourceDTO[];
  evidences: IntelligenceEvidenceDTO[];
  sourcesLoading: boolean;
  sourcesError: string | null;
  evidenceError: string | null;
}

export const ProspectAnalysisPanel: React.FC<Props> = ({
  prospect,
  sources,
  evidences,
  sourcesLoading,
  sourcesError,
  evidenceError,
}) => {
  const [analyses, setAnalyses] = useState<IntelligenceProspectAnalysisDTO[]>([]);
  const [generating, setGenerating] = useState(false);
  const [validating, setValidating] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const latest = analyses[0];

  const reload = async () => {
    const result = await intelligenceApi.analyses(prospect.id);
    if (!result.ok || !result.data) {
      setError(result.error ?? "Les analyses n'ont pas pu être chargées.");
      return;
    }
    setAnalyses(result.data.analyses);
  };

  useEffect(() => {
    void reload();
  }, [prospect.id]);

  const generate = async () => {
    setError(null);
    setGenerating(true);
    const result = await intelligenceApi.generateAnalysis(prospect.id);
    setGenerating(false);
    if (!result.ok || !result.data) {
      setError(result.error ?? "L'analyse n'a pas pu être générée.");
      return;
    }
    await reload();
  };

  const toggleValidation = async () => {
    if (!latest) return;
    setError(null);
    setValidating(true);
    const result = await intelligenceApi.validateAnalysis(prospect.id, latest.id, !latest.humanValidated);
    setValidating(false);
    if (!result.ok || !result.data) {
      setError(result.error ?? "La validation de l'analyse n'a pas pu être mise à jour.");
      return;
    }
    const updatedAnalysis = result.data.analysis;
    setAnalyses((current) =>
      current.map((analysis) => (analysis.id === updatedAnalysis.id ? updatedAnalysis : analysis)),
    );
  };

  return (
    <Card padding="lg">
      <CardHeader
        title="Analyse commerciale"
        action={
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              loading={generating}
              disabled={validating || downloading}
              icon={<Sparkles className="h-4 w-4" />}
              onClick={() => void generate()}
            >
              Générer une analyse
            </Button>
            <ProspectDossierExportActions
              prospect={prospect}
              analysis={latest}
              sources={sources}
              evidences={evidences}
              disabled={generating || validating || sourcesLoading || !!sourcesError || !!evidenceError}
              downloading={downloading}
              setDownloading={setDownloading}
              setError={setError}
            />
          </div>
        }
      />
      <ProspectOutcomeBenchmark sector={prospect.sector} city={prospect.city} />
      {error && (
        <Notice tone="error" className="mb-4">
          {error}
        </Notice>
      )}
      {!latest ? (
        <p className="text-sm text-ink-600">
          Aucune analyse préliminaire. Les résultats resteront à faire valider humainement.
        </p>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={latest.humanValidated ? "success" : "warning"}>
              {latest.humanValidated ? "Validée humainement" : "Hypothèses à valider"}
            </Badge>
            <Badge tone="neutral">Score heuristique indicatif : {latest.score}/100</Badge>
            {latest.reliabilityScore !== undefined && (
              <Badge tone="neutral">Couverture des preuves vérifiées : {latest.reliabilityScore}%</Badge>
            )}
            <Button
              size="sm"
              variant={latest.humanValidated ? "outline" : "soft"}
              loading={validating}
              disabled={generating || downloading}
              icon={latest.humanValidated ? <RotateCcw className="h-4 w-4" /> : <Check className="h-4 w-4" />}
              onClick={() => void toggleValidation()}
            >
              {latest.humanValidated ? "Retirer la validation" : "Valider l'analyse"}
            </Button>
          </div>
          <p className="text-xs text-ink-500">
            {latest.reliabilityScore !== undefined &&
            latest.verifiedEvidenceCount !== undefined &&
            latest.totalEvidenceCount !== undefined
              ? `${latest.verifiedEvidenceCount}/${latest.totalEvidenceCount} preuves enregistrées sont marquées vérifiées. Ce taux ne mesure ni leur exactitude absolue ni l'indépendance des sources.`
              : "La couverture des preuves n'a pas été calculée pour cette ancienne analyse."}{" "}
            Le potentiel commercial reste préliminaire.
          </p>
          <section aria-label="Détail du score commercial">
            <h3 className="mb-2 font-semibold text-navy-900">Comment le score est calculé</h3>
            {latest.scoreBreakdown.length === 0 ? (
              <p className="text-sm text-ink-600">
                Le détail du score n'est pas disponible pour cette ancienne analyse. Générez une nouvelle analyse pour
                consulter les facteurs.
              </p>
            ) : (
              <ul className="grid gap-3 md:grid-cols-2">
                {latest.scoreBreakdown.map((factor) => (
                  <li key={factor.name} className="rounded-lg border border-ink-100 p-3">
                    <div className="mb-1 flex items-center justify-between gap-2 text-sm">
                      <span className="font-medium text-navy-900">{factor.name}</span>
                      <span className="text-ink-600">
                        {factor.score}/100 · poids {factor.weight}%
                      </span>
                    </div>
                    <p className="text-sm text-ink-600">{factor.rationale}</p>
                  </li>
                ))}
              </ul>
            )}
            {latest.scoreBreakdown.length > 0 && (
              <p className="mt-2 text-xs text-ink-500">
                Le score repose sur des règles non calibrées sur les ventes; c'est une aide au tri, pas une probabilité
                de conversion. Les facteurs non vérifiés sont des hypothèses, pas des besoins confirmés.
              </p>
            )}
          </section>
          <p className="text-sm text-ink-800">{latest.summary}</p>
          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <h3 className="mb-2 font-semibold text-navy-900">Hypothèses de besoin à vérifier</h3>
              <ul className="space-y-1 text-sm text-ink-700">
                {latest.likelyNeeds.map((item) => (
                  <li key={item}>• {item}</li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="mb-2 font-semibold text-navy-900">Pistes d'offre à valider</h3>
              <ul className="space-y-1 text-sm text-ink-700">
                {latest.opportunities.map((item) => (
                  <li key={item}>• {item}</li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="mb-2 font-semibold text-navy-900">Risques / vérifications</h3>
              <ul className="space-y-1 text-sm text-ink-700">
                {latest.risks.map((item) => (
                  <li key={item}>• {item}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </Card>
  );
};
