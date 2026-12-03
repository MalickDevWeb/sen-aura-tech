/** Facture officielle en PDF : services inclus, récapitulatif des totaux, montant en lettres et mentions légales. */
import type jsPDF from "jspdf";
import type { DocumentContextConfig } from "../../invoiceContext";
import { numberToFrenchWords } from "../../numberToFrenchWords";
import type { InvoiceAmounts } from "./items";
import type { PDFInvoiceData } from "./types";

export function drawInvoiceTotals(
  pdf: jsPDF,
  invoice: PDFInvoiceData,
  contextConfig: DocumentContextConfig,
  amounts: InvoiceAmounts,
  startY: number,
  newPage: () => void,
): void {
  const { totalFCFA, subtotalFCFA, hasVat } = amounts;
  let currentY = startY;

  // 6. SECTION 2: SERVICES & GARANTIES INCLUSES
  if (currentY > 225) {
    newPage();
    currentY = 20;
  }

  pdf.setFontSize(9.5);
  pdf.setFont("helvetica", "bold");
  pdf.setTextColor(15, 23, 42);
  pdf.text(contextConfig.section2Title, 14, currentY);
  currentY += 4.5;

  // Table Header (Gold/Amber)
  pdf.setFillColor(217, 119, 6);
  pdf.rect(14, currentY, 182, 6.5, "F");

  pdf.setFontSize(8);
  pdf.setFont("helvetica", "bold");
  pdf.setTextColor(255, 255, 255);
  pdf.text("Prestation / Garantie", 18, currentY + 4.5);
  pdf.text("Statut", 192, currentY + 4.5, { align: "right" });
  currentY += 6.5;

  contextConfig.section2Items.forEach((sItem, idx) => {
    if (idx % 2 === 1) {
      pdf.setFillColor(248, 250, 252);
      pdf.rect(14, currentY, 182, 6, "F");
    }
    pdf.setDrawColor(226, 232, 240);
    pdf.rect(14, currentY, 182, 6, "S");

    pdf.setFontSize(7.8);
    pdf.setFont("helvetica", "normal");
    pdf.setTextColor(51, 65, 85);
    pdf.text(sItem.label, 18, currentY + 4.2);
    pdf.setTextColor(180, 83, 9);
    pdf.setFont("helvetica", "bold");
    pdf.text(sItem.value, 192, currentY + 4.2, { align: "right" });
    currentY += 6;
  });

  currentY += 8;

  // 7. RECAP & TOTAL TABLE
  if (currentY > 225) {
    newPage();
    currentY = 20;
  }

  const recapHeight = invoice.vatFCFA && invoice.vatFCFA > 0 ? 28 : 22;
  pdf.setDrawColor(203, 213, 225);
  pdf.setFillColor(255, 255, 255);
  pdf.rect(14, currentY, 182, recapHeight, "S");

  pdf.line(14, currentY + 7, 196, currentY + 7);
  if (invoice.vatFCFA && invoice.vatFCFA > 0) {
    pdf.line(14, currentY + 14, 196, currentY + 14);
    pdf.line(14, currentY + 21, 196, currentY + 21);
  } else {
    pdf.line(14, currentY + 14, 196, currentY + 14);
  }

  pdf.setFontSize(8.2);
  pdf.setFont("helvetica", "normal");
  pdf.setTextColor(51, 65, 85);
  pdf.text(hasVat ? `${contextConfig.recapRow1Label} (HT)` : contextConfig.recapRow1Label, 18, currentY + 5);
  pdf.text(
    `${Math.round(subtotalFCFA)
      .toLocaleString("fr-FR")
      .replace(/[\u202f\u00a0]/g, " ")} FCFA`,
    192,
    currentY + 5,
    { align: "right" },
  );

  pdf.text(contextConfig.recapRow2Label, 18, currentY + 12);
  pdf.setFont("helvetica", "bold");
  pdf.setTextColor(180, 83, 9);
  pdf.text(contextConfig.recapRow2Value, 192, currentY + 12, { align: "right" });

  let finalRowY = currentY + 14;
  if (invoice.vatFCFA && invoice.vatFCFA > 0) {
    pdf.setFont("helvetica", "normal");
    pdf.setTextColor(51, 65, 85);
    pdf.text(`TVA (${invoice.vatRate || 18}%)`, 18, currentY + 19);
    pdf.text(
      `${Math.round(invoice.vatFCFA)
        .toLocaleString("fr-FR")
        .replace(/[\u202f\u00a0]/g, " ")} FCFA`,
      192,
      currentY + 19,
      { align: "right" },
    );
    finalRowY = currentY + 21;
  }

  pdf.setFillColor(241, 245, 249);
  pdf.rect(14, finalRowY, 182, 7.5, "F");

  pdf.setFontSize(8.8);
  pdf.setFont("helvetica", "bold");
  pdf.setTextColor(15, 23, 42);
  pdf.text(contextConfig.recapTotalLabel, 18, finalRowY + 5.2);
  pdf.setTextColor(217, 119, 6);
  pdf.text(
    `${Math.round(totalFCFA)
      .toLocaleString("fr-FR")
      .replace(/[\u202f\u00a0]/g, " ")} FCFA`,
    192,
    finalRowY + 5.2,
    { align: "right" },
  );

  currentY = finalRowY + 14;

  // 8. WRITTEN AMOUNT IN WORDS
  pdf.setFontSize(8.5);
  pdf.setFont("helvetica", "normal");
  pdf.setTextColor(15, 23, 42);
  pdf.text(`Arrêtée à la somme de : ${numberToFrenchWords(totalFCFA)}`, 14, currentY);

  currentY += 8;

  // 9. LEGAL FOOTNOTE & STAMP
  pdf.setFontSize(7.5);
  pdf.setFont("helvetica", "italic");
  pdf.setTextColor(100, 116, 139);
  pdf.text(contextConfig.footerLegalText, 14, currentY);
  pdf.text("NINEA: 0098452102Y2 • RCCM: SN.DKR.2025.B.14820 • SEN AURA TECH S.A.R.L.", 14, currentY + 4);
}
