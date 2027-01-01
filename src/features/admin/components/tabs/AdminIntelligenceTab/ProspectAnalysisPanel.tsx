import React, { useEffect, useState } from "react";
import { Check, Download, RotateCcw, Sparkles } from "lucide-react";
import type { IntelligenceProspectAnalysisDTO } from "@/services/api/contract/domains/intelligence";
import { intelligenceApi } from "@/services/api/endpoints/intelligence";
import { Badge, Button, Card, CardHeader, Notice } from "@/shared/ui";

interface Props {
  prospectId: string;
  prospectName: string;
}

export const ProspectAnalysisPanel: React.FC<Props> = ({ prospectId, prospectName }) => {
  const [analyses, setAnalyses] = useState<IntelligenceProspectAnalysisDTO[]>([]);
  const [generating, setGenerating] = useState(false);
  const [validating, setValidating] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const latest = analyses[0];

  const reload = async () => {
    const result = await intelligenceApi.analyses(prospectId);
    if (!result.ok || !result.data) {
      setError(result.error ?? "Les analyses n'ont pas pu être chargées.");
      return;
    }
    setAnalyses(result.data.analyses);
  };

  useEffect(() => {
    void reload();
  }, [prospectId]);

  const generate = async () => {
    setError(null);
    setGenerating(true);
    const result = await intelligenceApi.generateAnalysis(prospectId);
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
    const result = await intelligenceApi.validateAnalysis(prospectId, latest.id, !latest.humanValidated);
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

  const downloadReport = async () => {
    if (!latest) return;
    setError(null);
    setDownloading(true);
    try {
      const { exportProspectAnalysisPDF } = await import("@/services/documents/pdfGenerator");
      exportProspectAnalysisPDF({ prospectName, analysis: latest });
    } catch (downloadError) {
      setError(
        downloadError instanceof Error
          ? downloadError.message
          : "Le rapport PDF n'a pas pu être téléchargé. Réessayez.",
      );
    } finally {
      setDownloading(false);
    }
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
            <Button
              size="sm"
              variant="outline"
              loading={downloading}
              disabled={!latest || generating || validating}
              icon={<Download className="h-4 w-4" />}
              onClick={() => void downloadReport()}
            >
              Télécharger le PDF
            </Button>
          </div>
        }
      />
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
            <Badge tone="neutral">Potentiel commercial indicatif : {latest.score}/100</Badge>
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
          <p className="text-sm text-ink-800">{latest.summary}</p>
          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <h3 className="mb-2 font-semibold text-navy-900">Besoin possible</h3>
              <ul className="space-y-1 text-sm text-ink-700">
                {latest.likelyNeeds.map((item) => (
                  <li key={item}>• {item}</li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="mb-2 font-semibold text-navy-900">Pistes d'offre</h3>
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
