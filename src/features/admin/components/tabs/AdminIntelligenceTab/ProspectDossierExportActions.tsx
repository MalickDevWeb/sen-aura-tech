"use client";

import React from "react";
import { Download } from "lucide-react";
import type {
  IntelligenceEvidenceDTO,
  IntelligenceProspectAnalysisDTO,
  IntelligenceProspectDTO,
  IntelligenceSourceDTO,
} from "@/services/api/contract/domains/intelligence";
import { intelligenceApi } from "@/services/api/endpoints/intelligence";
import { Button } from "@/shared/ui";

interface Props {
  prospect: IntelligenceProspectDTO;
  analysis: IntelligenceProspectAnalysisDTO | undefined;
  sources: IntelligenceSourceDTO[];
  evidences: IntelligenceEvidenceDTO[];
  disabled: boolean;
  downloading: boolean;
  setDownloading: (downloading: boolean) => void;
  setError: (error: string | null) => void;
}

export const ProspectDossierExportActions: React.FC<Props> = ({
  prospect,
  analysis,
  sources,
  evidences,
  disabled,
  downloading,
  setDownloading,
  setError,
}) => {
  const download = async (format: "PDF" | "JSON") => {
    if (!analysis) return;
    setError(null);
    setDownloading(true);
    try {
      const activitiesResult = await intelligenceApi.activities(prospect.id);
      if (!activitiesResult.ok || !activitiesResult.data) {
        setError(activitiesResult.error ?? "Le journal d'activités n'a pas pu être chargé pour le dossier.");
        return;
      }
      const input = {
        prospect,
        analysis,
        sources,
        evidences,
        activities: activitiesResult.data.activities,
      };
      const { exportProspectDossierJSON, exportProspectDossierPDF } = await import("@/services/documents/pdfGenerator");
      if (format === "PDF") exportProspectDossierPDF(input);
      else exportProspectDossierJSON(input);
    } catch (downloadError) {
      setError(
        downloadError instanceof Error ? downloadError.message : "Le dossier n'a pas pu être exporté. Réessayez.",
      );
    } finally {
      setDownloading(false);
    }
  };

  const isDisabled = disabled || !analysis || downloading;
  return (
    <>
      <Button
        size="sm"
        variant="outline"
        loading={downloading}
        disabled={isDisabled}
        icon={<Download className="h-4 w-4" />}
        onClick={() => void download("PDF")}
      >
        Télécharger le dossier PDF
      </Button>
      <Button
        size="sm"
        variant="outline"
        loading={downloading}
        disabled={isDisabled}
        icon={<Download className="h-4 w-4" />}
        onClick={() => void download("JSON")}
      >
        Exporter le dossier JSON
      </Button>
    </>
  );
};
