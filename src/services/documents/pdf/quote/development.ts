/** Devis officiel en PDF : section 1, prestations et main-d'œuvre. */
import type jsPDF from "jspdf";
import type { QuoteBudget } from "./budget";
import type { PDFQuoteData } from "./types";

export function drawQuoteDevelopment(
  pdf: jsPDF,
  quote: PDFQuoteData,
  budget: QuoteBudget,
  startY: number,
  newPage: () => void,
): number {
  const { devBudget } = budget;
  let currentY = startY;

  // 5. SECTION 1: PRESTATIONS & MAIN-D'ŒUVRE
  if (currentY > 220) {
    newPage();
    currentY = 20;
  }

  pdf.setFontSize(10);
  pdf.setFont("helvetica", "bold");
  pdf.setTextColor(15, 23, 42);
  pdf.text(
    `1. Développement & Prestations — ${devBudget.toLocaleString("fr-FR").replace(/[\u202f\u00a0]/g, " ")} FCFA`,
    14,
    currentY,
  );
  currentY += 5;

  // Prestations Table Header (Dark Navy)
  pdf.setFillColor(15, 23, 42);
  pdf.rect(14, currentY, 182, 6.5, "F");

  pdf.setFontSize(8.5);
  pdf.setFont("helvetica", "bold");
  pdf.setTextColor(255, 255, 255);
  pdf.text("Prestation", 18, currentY + 4.5);
  pdf.text("Montant", 192, currentY + 4.5, { align: "right" });
  currentY += 6.5;

  // Items calculation
  const part1 = Math.round((devBudget * 0.15) / 1000) * 1000;
  const part2 = Math.round((devBudget * 0.2) / 1000) * 1000;
  const part3 = Math.round((devBudget * 0.45) / 1000) * 1000;
  const part4 = devBudget - (part1 + part2 + part3);

  const devItems: { name: string; amount: number }[] =
    quote.items && quote.items.length > 0
      ? quote.items.map((it) => ({ name: it.description, amount: it.totalFCFA }))
      : [
          { name: "Cadrage technique, spécifications & architecture de la solution", amount: part1 },
          { name: "Design d'interface UI/UX moderne, ergonomique et responsive", amount: part2 },
          { name: "Développement technique, intégration frontend/backend & sécurité", amount: part3 },
          { name: "Tests complets, recette fonctionnelle, mise en ligne & formation", amount: part4 },
        ];

  pdf.setFont("helvetica", "normal");
  devItems.forEach((item, idx) => {
    if (currentY > 255) {
      newPage();
      currentY = 20;
    }

    if (idx % 2 === 1) {
      pdf.setFillColor(248, 250, 252);
      pdf.rect(14, currentY, 182, 6.2, "F");
    }
    pdf.setDrawColor(226, 232, 240);
    pdf.rect(14, currentY, 182, 6.2, "S");

    pdf.setFontSize(8);
    pdf.setTextColor(51, 65, 85);
    const descLines = pdf.splitTextToSize(item.name, 130);
    pdf.text(descLines[0], 18, currentY + 4.2);
    pdf.text(`${item.amount.toLocaleString("fr-FR").replace(/[\u202f\u00a0]/g, " ")} FCFA`, 192, currentY + 4.2, {
      align: "right",
    });
    currentY += 6.2;
  });

  // Subtotal Row
  pdf.setFillColor(241, 245, 249);
  pdf.rect(14, currentY, 182, 6.5, "F");
  pdf.setDrawColor(203, 213, 225);
  pdf.rect(14, currentY, 182, 6.5, "S");

  pdf.setFontSize(8.5);
  pdf.setFont("helvetica", "bold");
  pdf.setTextColor(15, 23, 42);
  pdf.text("Total prestations", 18, currentY + 4.5);
  pdf.text(`${devBudget.toLocaleString("fr-FR").replace(/[\u202f\u00a0]/g, " ")} FCFA`, 192, currentY + 4.5, {
    align: "right",
  });
  currentY += 10;
  return currentY;
}
