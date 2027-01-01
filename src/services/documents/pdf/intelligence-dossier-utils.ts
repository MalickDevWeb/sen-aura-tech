import {
  type SourceType,
  CONFIDENCE_LABELS,
  EVIDENCE_STATUS_LABELS,
  PROSPECT_STATUS_LABELS,
  RECORD_TYPE_LABELS,
} from "@/domains/intelligence";
import type {
  IntelligenceEvidenceDTO,
  IntelligenceProspectActivityDTO,
  IntelligenceProspectAnalysisDTO,
  IntelligenceProspectDTO,
  IntelligenceSourceDTO,
} from "@/services/api/contract/domains/intelligence";
import { toWinAnsiText } from "./winAnsi";

export interface ProspectDossierPdfInput {
  prospect: IntelligenceProspectDTO;
  analysis: IntelligenceProspectAnalysisDTO;
  sources: IntelligenceSourceDTO[];
  evidences: IntelligenceEvidenceDTO[];
  activities: IntelligenceProspectActivityDTO[];
}

export const SOURCE_LABELS: Record<SourceType, string> = {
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

export const ACTIVITY_LABELS: Record<IntelligenceProspectActivityDTO["activityType"], string> = {
  STATUS_CHANGE: "Changement de statut",
  NEXT_ACTION: "Prochaine action",
  CALL: "Appel",
  EMAIL: "E-mail",
  MEETING: "Rendez-vous",
  NOTE: "Note",
  QUOTE: "Devis",
  PAYMENT: "Paiement",
};

export const formatDate = (value?: string): string => {
  if (!value) return "Non renseignée";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? toWinAnsiText(value)
    : date.toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short" });
};

export const safeFilePart = (value: string): string =>
  toWinAnsiText(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "prospect";

export function exportProspectDossierJSON(input: ProspectDossierPdfInput): void {
  const data = {
    exportedAt: new Date().toISOString(),
    ...input,
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `dossier-commercial-${safeFilePart(input.prospect.name)}-${input.prospect.id.slice(0, 8)}.json`;
  document.body.append(anchor);
  try {
    anchor.click();
  } finally {
    anchor.remove();
    URL.revokeObjectURL(url);
  }
}
