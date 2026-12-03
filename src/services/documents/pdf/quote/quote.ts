/** Devis officiel en PDF : assemblage (en-tête, objet, prestations, infrastructure, récapitulatif). */
import jsPDF from "jspdf";
import { loadDocumentLogo } from "../logo";
import { splitQuoteBudget } from "./budget";
import { drawQuoteHeader } from "./header";
import { drawQuoteDevelopment } from "./development";
import { drawQuoteInfrastructure } from "./infrastructure";
import { drawQuoteSummary } from "./summary";
import type { PDFQuoteData } from "./types";

/**
 * Generates and downloads an executive-grade, vector PDF file for a Quote / Devis
 * matching official SEN AURA TECH branding with the company logo emblem.
 */
export async function exportQuotePDF(quote: PDFQuoteData, fileName?: string) {
  await loadDocumentLogo();
  try {
    const pdf = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
    });

    const quoteRef = quote.reference || quote.id || `SAT-2026-DEV-${Math.floor(100 + Math.random() * 900)}`;
    const outputFileName = fileName || `Devis_SENAURA_${quoteRef}.pdf`;
    let pageNum = 1;

    const addFooter = (p: number) => {
      pdf.setDrawColor(203, 213, 225);
      pdf.setLineWidth(0.3);
      pdf.line(14, 283, 196, 283);

      pdf.setFontSize(8);
      pdf.setFont("helvetica", "normal");
      pdf.setTextColor(100, 116, 139);
      pdf.text("SEN AURA TECH • Solutions numériques & ingénierie logicielle", 14, 288);
      pdf.text(`Page ${p}`, 196, 288, { align: "right" });
    };

    /** Saut de page : pied de page de la page courante, nouvelle page, numéro suivant. */
    const newPage = () => {
      addFooter(pageNum);
      pdf.addPage();
      pageNum++;
    };

    drawQuoteHeader(pdf, quote, quoteRef);

    // 4. OBJET SECTION
    let currentY = 79;
    pdf.setFontSize(10);
    pdf.setFont("helvetica", "bold");
    pdf.setTextColor(15, 23, 42);
    pdf.text("Objet", 14, currentY);
    currentY += 5;

    pdf.setFontSize(8.5);
    pdf.setFont("helvetica", "normal");
    pdf.setTextColor(51, 65, 85);

    const objetText =
      quote.description ||
      `Conception, développement et mise en ligne des solutions numériques pour ${quote.userName || "le client"}, avec accompagnement technique et déploiement de l'infrastructure de production.`;
    const wrappedObjet = pdf.splitTextToSize(objetText, 182);
    pdf.text(wrappedObjet, 14, currentY);
    currentY += wrappedObjet.length * 4.2 + 5;

    // Budget Calculations (développement / infrastructure)
    const budget = splitQuoteBudget(quote);

    currentY = drawQuoteDevelopment(pdf, quote, budget, currentY, newPage);
    currentY = drawQuoteInfrastructure(pdf, budget, currentY, newPage);
    drawQuoteSummary(pdf, budget, currentY, newPage);

    addFooter(pageNum);

    const safeName = outputFileName.endsWith(".pdf") ? outputFileName : `${outputFileName}.pdf`;
    pdf.save(safeName);
    return true;
  } catch (err) {
    console.error("Error exporting quote PDF:", err);
    console.error("Erreur lors de l'exportation du devis en PDF.");
    return false;
  }
}
