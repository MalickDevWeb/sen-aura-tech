import jsPDF from "jspdf";
import {
  CONFIDENCE_LABELS,
  EVIDENCE_STATUS_LABELS,
  PROSPECT_STATUS_LABELS,
  RECORD_TYPE_LABELS,
} from "@/domains/intelligence";
import {
  ACTIVITY_LABELS,
  formatDate,
  safeFilePart,
  SOURCE_LABELS,
  type ProspectDossierPdfInput,
} from "./intelligence-dossier-utils";
import { toWinAnsiText } from "./winAnsi";

export function createProspectDossierPDF({
  prospect,
  analysis,
  sources,
  evidences,
  activities,
}: ProspectDossierPdfInput): jsPDF {
  const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4", compress: true });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 16;
  const contentWidth = pageWidth - margin * 2;
  const lineHeight = 5.5;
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
    pdf.text("DOSSIER D'INTELLIGENCE COMMERCIALE", margin, 22);
  };

  const ensureSpace = (height: number) => {
    if (y + height > pageHeight - 18) {
      pdf.addPage();
      drawHeader();
      y = 41;
    }
  };

  const writeParagraph = (value: string, url?: string) => {
    const lines = pdf.splitTextToSize(toWinAnsiText(value), contentWidth);
    for (const line of lines) {
      ensureSpace(lineHeight);
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(10);
      pdf.setTextColor(51, 65, 85);
      pdf.text(line, margin, y);
      if (url)
        pdf.link(margin, y - lineHeight + 1, Math.min(pdf.getTextWidth(line), contentWidth), lineHeight, { url });
      y += lineHeight;
    }
  };

  const writeSectionTitle = (title: string) => {
    ensureSpace(14);
    y += 3;
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(12);
    pdf.setTextColor(180, 83, 9);
    pdf.text(toWinAnsiText(title), margin, y);
    y += 7;
  };

  const sourceById = new Map(sources.map((source) => [source.id, source]));

  drawHeader();
  const titleLines = pdf.splitTextToSize(toWinAnsiText(prospect.name), contentWidth);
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
  y += 7;

  writeParagraph(`Dossier exporté le ${formatDate(new Date().toISOString())}.`);
  writeParagraph(`Statut commercial : ${PROSPECT_STATUS_LABELS[prospect.status]}.`);
  writeParagraph(`Secteur : ${prospect.sector || "Non renseigné"} · Ville : ${prospect.city || "Non renseignée"}.`);
  if (prospect.address) writeParagraph(`Adresse : ${prospect.address}.`);
  if (prospect.phone) writeParagraph(`Téléphone professionnel enregistré : ${prospect.phone}.`);
  if (prospect.websiteUrl) writeParagraph(`Site web enregistré : ${prospect.websiteUrl}`, prospect.websiteUrl);
  writeParagraph(
    `Fiche créée le ${formatDate(prospect.createdAt)} · mise à jour le ${formatDate(prospect.updatedAt)}.`,
  );
  if (prospect.nextAction) {
    writeParagraph(`Prochaine action : ${prospect.nextAction} · échéance : ${formatDate(prospect.nextActionAt)}.`);
  }

  writeSectionTitle("Analyse préliminaire");
  writeParagraph(`Analyse créée le ${formatDate(analysis.createdAt)}.`);
  writeParagraph(
    analysis.humanValidated
      ? `Analyse validée humainement le ${formatDate(analysis.validatedAt)}.`
      : "Hypothèses préliminaires — analyse non validée humainement.",
  );
  writeParagraph(`Potentiel commercial indicatif : ${analysis.score}/100; ce score ne garantit aucun résultat.`);
  writeParagraph(
    analysis.reliabilityScore !== undefined &&
      analysis.verifiedEvidenceCount !== undefined &&
      analysis.totalEvidenceCount !== undefined
      ? `Couverture des preuves vérifiées : ${analysis.reliabilityScore}% (${analysis.verifiedEvidenceCount}/${analysis.totalEvidenceCount}). Ce taux ne mesure ni l'exactitude absolue ni l'indépendance des sources.`
      : "Couverture des preuves non calculée pour cette ancienne analyse.",
  );
  writeParagraph(`Résumé : ${analysis.summary}`);
  writeParagraph(`Besoins possibles : ${analysis.likelyNeeds.join(" · ") || "Aucun renseigné"}.`);
  writeParagraph(`Pistes d'offre : ${analysis.opportunities.join(" · ") || "Aucune renseignée"}.`);
  writeParagraph(`Risques et vérifications : ${analysis.risks.join(" · ") || "Aucun renseigné"}.`);

  writeSectionTitle(`Sources enregistrées (${sources.length})`);
  if (!sources.length) {
    writeParagraph("Aucune source enregistrée.");
  }
  sources.forEach((source, index) => {
    writeParagraph(
      `${index + 1}. ${source.title || SOURCE_LABELS[source.sourceType]} · ${SOURCE_LABELS[source.sourceType]}`,
    );
    if (source.publisher) writeParagraph(`Éditeur : ${source.publisher}.`);
    writeParagraph(`Publiée le ${formatDate(source.publishedAt)} · consultée le ${formatDate(source.accessedAt)}.`);
    if (source.url) writeParagraph(source.url, source.url);
    if (source.excerpt) writeParagraph(`Extrait enregistré : ${source.excerpt}`);
  });

  writeSectionTitle(`Informations et preuves (${evidences.length})`);
  if (!evidences.length) {
    writeParagraph("Aucune preuve enregistrée.");
  }
  evidences.forEach((evidence, index) => {
    const source = sourceById.get(evidence.sourceId);
    writeParagraph(
      `${index + 1}. ${EVIDENCE_STATUS_LABELS[evidence.status]} · ${RECORD_TYPE_LABELS[evidence.claimType]} · confiance ${CONFIDENCE_LABELS[evidence.confidence]}.`,
    );
    writeParagraph(evidence.statement);
    writeParagraph(
      `Source : ${source?.title || source?.url || SOURCE_LABELS[source?.sourceType ?? "OTHER"]}.`,
      source?.url,
    );
    writeParagraph(`Enregistrée le ${formatDate(evidence.recordedAt)}.`);
    if (evidence.verifiedAt) {
      writeParagraph(
        `Vérifiée le ${formatDate(evidence.verifiedAt)} · responsable (ID du compte) : ${evidence.verifiedByUserId || "non renseigné"}.`,
      );
    }
  });

  writeSectionTitle(`Journal de suivi (${activities.length})`);
  if (!activities.length) {
    writeParagraph("Aucune activité enregistrée.");
  }
  activities.forEach((activity) => {
    writeParagraph(
      `${formatDate(activity.occurredAt)} · ${ACTIVITY_LABELS[activity.activityType]} · ${activity.title}`,
    );
    if (activity.detail) writeParagraph(activity.detail);
  });

  writeSectionTitle("Limites d'interprétation");
  writeParagraph(
    "Ce dossier rassemble les données enregistrées dans SEN AURA Intelligence. Les besoins et pistes d'offre restent préliminaires; les informations publiques ne constituent pas une autorisation de prospection.",
  );

  const pageCount = pdf.getNumberOfPages();
  for (let page = 1; page <= pageCount; page += 1) {
    pdf.setPage(page);
    pdf.setDrawColor(226, 232, 240);
    pdf.setLineWidth(0.3);
    pdf.line(margin, pageHeight - 13, pageWidth - margin, pageHeight - 13);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8);
    pdf.setTextColor(100, 116, 139);
    pdf.text("Dossier préliminaire — informations à vérifier avant toute décision commerciale", margin, pageHeight - 8);
    pdf.text(`${page}/${pageCount}`, pageWidth - margin, pageHeight - 8, { align: "right" });
  }

  pdf.setProperties({
    title: `Dossier commercial — ${toWinAnsiText(prospect.name)}`,
    subject: "Dossier d'intelligence commerciale de prospect",
    author: "SEN AURA TECH",
    creator: "SEN AURA TECH",
  });
  return pdf;
}

export function exportProspectDossierPDF(input: ProspectDossierPdfInput): void {
  const pdf = createProspectDossierPDF(input);
  pdf.save(`dossier-commercial-${safeFilePart(input.prospect.name)}-${input.prospect.id.slice(0, 8)}.pdf`);
}
