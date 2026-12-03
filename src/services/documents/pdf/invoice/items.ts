/** Facture officielle en PDF : section 1, tableau des articles / prestations et sous-total. */
import type jsPDF from "jspdf";
import type { DocumentContextConfig } from "../../invoiceContext";
import type { PDFInvoiceData } from "./types";

/** Montants et disposition du tableau, calculés une fois pour toute la facture. */
export interface InvoiceAmounts {
  totalFCFA: number;
  subtotalFCFA: number;
  itemsTotalFCFA: number;
  hasVat: boolean;
  hasMultipleQuantities: boolean;
}

export function drawInvoiceItems(
  pdf: jsPDF,
  invoice: PDFInvoiceData,
  contextConfig: DocumentContextConfig,
  amounts: InvoiceAmounts,
  startY: number,
  newPage: () => void,
): number {
  const { totalFCFA, itemsTotalFCFA, hasMultipleQuantities } = amounts;
  let currentY = startY;

  pdf.setFontSize(9.5);
  pdf.setFont("helvetica", "bold");
  pdf.setTextColor(15, 23, 42);
  pdf.text(
    `${contextConfig.section1Title} — ${Math.round(totalFCFA)
      .toLocaleString("fr-FR")
      .replace(/[\u202f\u00a0]/g, " ")} FCFA`,
    14,
    currentY,
  );
  currentY += 4.5;

  // Table Header (Dark Navy)
  pdf.setFillColor(15, 23, 42);
  pdf.rect(14, currentY, 182, 6.5, "F");

  pdf.setFontSize(8);
  pdf.setFont("helvetica", "bold");
  pdf.setTextColor(255, 255, 255);
  pdf.text(contextConfig.col1Header, 18, currentY + 4.5);

  if (hasMultipleQuantities) {
    pdf.text(contextConfig.col2Header || "Qté", 125, currentY + 4.5, { align: "center" });
    pdf.text(contextConfig.col3Header || "P.U. (FCFA)", 158, currentY + 4.5, { align: "right" });
  }
  pdf.text(contextConfig.colTotalHeader, 192, currentY + 4.5, { align: "right" });
  currentY += 6.5;

  // Items Loop
  pdf.setFont("helvetica", "normal");
  pdf.setTextColor(30, 41, 59);

  invoice.items.forEach((item, idx) => {
    if (currentY > 255) {
      newPage();
      currentY = 20;
    }

    if (idx % 2 === 1) {
      pdf.setFillColor(248, 250, 252);
      pdf.rect(14, currentY, 182, 6.5, "F");
    }

    pdf.setDrawColor(226, 232, 240);
    pdf.rect(14, currentY, 182, 6.5, "S");

    pdf.setFontSize(8);
    const descMaxWidth = hasMultipleQuantities ? 100 : 135;
    const descLines = pdf.splitTextToSize(item.description, descMaxWidth);
    pdf.text(descLines[0], 18, currentY + 4.5);

    if (hasMultipleQuantities) {
      const qty = item.quantity || 1;
      const unitPrice = item.unitPriceFCFA || Math.round(item.totalFCFA / qty);
      pdf.text(String(qty), 125, currentY + 4.5, { align: "center" });
      pdf.text(
        `${Math.round(unitPrice)
          .toLocaleString("fr-FR")
          .replace(/[\u202f\u00a0]/g, " ")} FCFA`,
        158,
        currentY + 4.5,
        { align: "right" },
      );
    }

    pdf.text(
      `${Math.round(item.totalFCFA)
        .toLocaleString("fr-FR")
        .replace(/[\u202f\u00a0]/g, " ")} FCFA`,
      192,
      currentY + 4.5,
      { align: "right" },
    );

    currentY += 6.5;
  });

  // Subtotal Row
  pdf.setFillColor(241, 245, 249);
  pdf.rect(14, currentY, 182, 6.5, "F");
  pdf.setDrawColor(203, 213, 225);
  pdf.rect(14, currentY, 182, 6.5, "S");

  pdf.setFontSize(8);
  pdf.setFont("helvetica", "bold");
  pdf.setTextColor(15, 23, 42);
  pdf.text(contextConfig.totalSection1Label, 18, currentY + 4.5);
  pdf.text(
    `${Math.round(itemsTotalFCFA)
      .toLocaleString("fr-FR")
      .replace(/[\u202f\u00a0]/g, " ")} FCFA`,
    192,
    currentY + 4.5,
    { align: "right" },
  );
  currentY += 10;
  return currentY;
}
