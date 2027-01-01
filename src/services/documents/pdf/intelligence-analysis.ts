import jsPDF from "jspdf";
import { toWinAnsiText } from "./winAnsi";

export interface ProspectAnalysisPdfInput {
  prospectName: string;
  analysis: {
    id: string;
    summary: string;
    likelyNeeds: string[];
    opportunities: string[];
    risks: string[];
    score: number;
    reliabilityScore?: number;
    verifiedEvidenceCount?: number;
    totalEvidenceCount?: number;
    humanValidated: boolean;
    validatedAt?: string;
    createdAt: string;
  };
}

const formatDate = (value: string): string => {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? toWinAnsiText(value)
    : date.toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short" });
};

const safeFilePart = (value: string): string =>
  toWinAnsiText(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "prospect";

export function createProspectAnalysisPDF({ prospectName, analysis }: ProspectAnalysisPdfInput): jsPDF {
  const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4", compress: true });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 16;
  const contentWidth = pageWidth - margin * 2;
  const bodyLineHeight = 5.5;
  let y = 41;

  const drawHeader = () => {
    pdf.setFillColor(15, 23, 42);
    pdf.rect(0, 0, pageWidth, 30, "F");
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(15);
    pdf.setTextColor(245, 158, 11);
    pdf.text("SEN AURA TECH", margin, 13);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(9);
    pdf.setTextColor(226, 232, 240);
    pdf.text("RAPPORT D'ANALYSE COMMERCIALE", margin, 22);
  };

  const ensureSpace = (height: number) => {
    if (y + height > pageHeight - 18) {
      pdf.addPage();
      drawHeader();
      y = 41;
    }
  };

  const writeParagraph = (value: string, indent = 0) => {
    const lines = pdf.splitTextToSize(toWinAnsiText(value), contentWidth - indent);
    for (const line of lines) {
      ensureSpace(bodyLineHeight);
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(10);
      pdf.setTextColor(51, 65, 85);
      pdf.text(line, margin + indent, y);
      y += bodyLineHeight;
    }
  };

  const writeSection = (title: string, items: string[]) => {
    ensureSpace(15);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(12);
    pdf.setTextColor(180, 83, 9);
    pdf.text(toWinAnsiText(title), margin, y);
    y += 7;
    for (const item of items.length ? items : ["Aucun élément renseigné."]) {
      writeParagraph(`• ${item}`, 2);
    }
    y += 5;
  };

  drawHeader();
  const titleLines = pdf.splitTextToSize(toWinAnsiText(prospectName), contentWidth);
  for (const line of titleLines) {
    ensureSpace(9);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(17);
    pdf.setTextColor(15, 23, 42);
    pdf.text(line, margin, y);
    y += 8;
  }
  y += 3;

  pdf.setDrawColor(245, 158, 11);
  pdf.setLineWidth(0.7);
  pdf.line(margin, y, pageWidth - margin, y);
  y += 10;

  writeParagraph(`Analyse créée le ${formatDate(analysis.createdAt)}.`);
  writeParagraph(
    analysis.humanValidated
      ? `Validation humaine effectuée le ${formatDate(analysis.validatedAt ?? analysis.createdAt)}.`
      : "Hypothèses préliminaires — cette analyse n'a pas encore été validée humainement.",
  );
  writeParagraph(
    `Potentiel commercial indicatif : ${analysis.score}/100. Ce score ne constitue ni une garantie ni un engagement.`,
  );
  writeParagraph(
    analysis.reliabilityScore !== undefined &&
      analysis.verifiedEvidenceCount !== undefined &&
      analysis.totalEvidenceCount !== undefined
      ? `Couverture des preuves vérifiées : ${analysis.reliabilityScore}% (${analysis.verifiedEvidenceCount}/${analysis.totalEvidenceCount} preuves). Ce taux ne mesure ni l'exactitude absolue ni l'indépendance des sources.`
      : "Couverture des preuves non calculée pour cette ancienne analyse.",
  );
  y += 4;

  writeSection("Résumé", [analysis.summary]);
  writeSection("Besoins possibles", analysis.likelyNeeds);
  writeSection("Pistes d'offre", analysis.opportunities);
  writeSection("Risques et vérifications", analysis.risks);

  const pageCount = pdf.getNumberOfPages();
  for (let page = 1; page <= pageCount; page += 1) {
    pdf.setPage(page);
    pdf.setDrawColor(226, 232, 240);
    pdf.setLineWidth(0.3);
    pdf.line(margin, pageHeight - 13, pageWidth - margin, pageHeight - 13);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8);
    pdf.setTextColor(100, 116, 139);
    pdf.text("Rapport préliminaire — à confirmer avec le prospect", margin, pageHeight - 8);
    pdf.text(`${page}/${pageCount}`, pageWidth - margin, pageHeight - 8, { align: "right" });
  }

  pdf.setProperties({
    title: `Analyse commerciale — ${toWinAnsiText(prospectName)}`,
    subject: "Rapport d'analyse commerciale de prospect",
    author: "SEN AURA TECH",
    creator: "SEN AURA TECH",
  });
  return pdf;
}

export function exportProspectAnalysisPDF(input: ProspectAnalysisPdfInput): void {
  const pdf = createProspectAnalysisPDF(input);
  pdf.save(`rapport-analyse-${safeFilePart(input.prospectName)}-${input.analysis.id.slice(0, 8)}.pdf`);
}
