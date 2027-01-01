import React, { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import type { IntelligenceProspectAnalysisDTO } from "@/services/api/contract/domains/intelligence";
import { intelligenceApi } from "@/services/api/endpoints/intelligence";
import { Badge, Button, Card, CardHeader, Notice } from "@/shared/ui";

interface Props {
  prospectId: string;
}

export const ProspectAnalysisPanel: React.FC<Props> = ({ prospectId }) => {
  const [analyses, setAnalyses] = useState<IntelligenceProspectAnalysisDTO[]>([]);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  const latest = analyses[0];

  return (
    <Card padding="lg">
      <CardHeader
        title="Analyse commerciale"
        action={
          <Button
            size="sm"
            loading={generating}
            icon={<Sparkles className="h-4 w-4" />}
            onClick={() => void generate()}
          >
            Générer une analyse
          </Button>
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
            <Badge tone="neutral">Score indicatif : {latest.score}/100</Badge>
          </div>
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
