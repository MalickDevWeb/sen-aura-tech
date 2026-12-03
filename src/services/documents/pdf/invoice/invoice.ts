/** Facture officielle en PDF : assemblage (en-tête, objet, articles, services, totaux, pied de page). */
import jsPDF from "jspdf";
import { detectDocumentContext } from "../../invoiceContext";
import { archivePdfInBackground } from "../archive";
import { loadDocumentLogo } from "../logo";
import { drawInvoiceHeader } from "./header";
import { drawInvoiceItems } from "./items";
import { drawInvoiceTotals } from "./totals";
import type { PDFInvoiceData } from "./types";

/**
 * Generates and downloads an official vector PDF invoice/receipt/devis matching context and SEN AURA TECH branding
 */
export async function exportInvoicePDF(invoice: PDFInvoiceData, fileName?: string) {
  await loadDocumentLogo();
  try {
    const pdf = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
    });

    const contextConfig = detectDocumentContext(invoice);
    const defaultDocTitle = `${contextConfig.headerTitle.replace(/\s+/g, "_")}_SENAURA_${invoice.invoiceNumber || "DOC"}.pdf`;
    const outputFileName = fileName || defaultDocTitle;
    let pageNum = 1;

    const addFooter = (p: number) => {
      pdf.setDrawColor(203, 213, 225);
      pdf.setLineWidth(0.3);
      pdf.line(14, 283, 196, 283);

      pdf.setFontSize(8);
      pdf.setFont("helvetica", "normal");
      pdf.setTextColor(100, 116, 139);
      pdf.text(`SEN AURA TECH • ${contextConfig.sellerDivision}`, 14, 288);
      pdf.text(`Page ${p}`, 196, 288, { align: "right" });
    };
    /** Saut de page : pied de page de la page courante, nouvelle page, numéro suivant. */
    const newPage = () => {
      addFooter(pageNum);
      pdf.addPage();
      pageNum++;
    };

    drawInvoiceHeader(pdf, invoice, contextConfig);

    // 4. OBJET SECTION
    let currentY = 80;
    pdf.setFontSize(9.5);
    pdf.setFont("helvetica", "bold");
    pdf.setTextColor(15, 23, 42);
    pdf.text("Objet", 14, currentY);
    currentY += 4.5;

    pdf.setFontSize(8);
    pdf.setFont("helvetica", "normal");
    pdf.setTextColor(51, 65, 85);

    const objetText = invoice.notes || contextConfig.defaultObjet;
    const wrappedObjet = pdf.splitTextToSize(objetText, 182);
    pdf.text(wrappedObjet, 14, currentY);
    currentY += wrappedObjet.length * 4.2 + 5;

    const totalFCFA = invoice.totalFCFA || invoice.subtotalFCFA || 0;
    const subtotalFCFA = invoice.subtotalFCFA || totalFCFA;
    // Les lignes sont exprimées TTC : le total du tableau = somme des lignes ; le récapitulatif détaille HT + TVA.
    const itemsTotalFCFA = (invoice.items || []).reduce((sum, it) => sum + (Number(it.totalFCFA) || 0), 0) || totalFCFA;
    const hasVat = (invoice.vatFCFA || 0) > 0;

    const hasMultipleQuantities =
      (invoice.items || []).some(
        (it) => (it.quantity && it.quantity > 1) || (it.unitPriceFCFA && it.unitPriceFCFA > 0),
      ) ||
      contextConfig.type === "BOUTIQUE" ||
      contextConfig.type === "INFRASTRUCTURES_TECHNIQUES";
    const amounts = { totalFCFA, subtotalFCFA, itemsTotalFCFA, hasVat, hasMultipleQuantities };

    // 5. SECTION 1: ITEMS TABLE
    currentY = drawInvoiceItems(pdf, invoice, contextConfig, amounts, currentY, newPage);

    // 6 à 9. SERVICES INCLUS, RÉCAPITULATIF, MONTANT EN LETTRES, MENTIONS LÉGALES
    drawInvoiceTotals(pdf, invoice, contextConfig, amounts, currentY, newPage);

    addFooter(pageNum);

    const safeName = outputFileName.endsWith(".pdf") ? outputFileName : `${outputFileName}.pdf`;
    pdf.save(safeName);
    archivePdfInBackground(pdf.output("blob"), "sen_aura_invoices", "invoice", invoice.invoiceNumber || "invoice");
    return true;
  } catch (err) {
    console.error("Error exporting invoice PDF:", err);
    console.error("Erreur lors de l'exportation du document en PDF.");
    return false;
  }
}
