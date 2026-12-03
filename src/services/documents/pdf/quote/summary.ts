/** Devis officiel en PDF : récapitulatif, total, montant en lettres, signatures et cachet. */
import type jsPDF from "jspdf";
import { numberToFrenchWords } from "../../numberToFrenchWords";
import type { QuoteBudget } from "./budget";

export function drawQuoteSummary(pdf: jsPDF, budget: QuoteBudget, startY: number, newPage: () => void): void {
  const { totalBudget, devBudget, infraBudget, infraIsIncluded } = budget;
  let currentY = startY;

  // 7. SUMMARY & TOTAL À PAYER TABLE
  if (currentY > 225) {
    newPage();
    currentY = 20;
  }

  pdf.setDrawColor(203, 213, 225);
  pdf.setFillColor(255, 255, 255);
  pdf.rect(14, currentY, 182, 21, "S");

  pdf.line(14, currentY + 7, 196, currentY + 7);
  pdf.line(14, currentY + 14, 196, currentY + 14);

  pdf.setFontSize(8.5);
  pdf.setFont("helvetica", "normal");
  pdf.setTextColor(51, 65, 85);
  pdf.text("Développement / prestations techniques", 18, currentY + 4.8);
  pdf.text(`${devBudget.toLocaleString("fr-FR").replace(/[\u202f\u00a0]/g, " ")} FCFA`, 192, currentY + 4.8, {
    align: "right",
  });

  pdf.text("Infrastructure / mise en production", 18, currentY + 11.8);
  pdf.text(
    infraIsIncluded ? "Inclus" : `${infraBudget.toLocaleString("fr-FR").replace(/[\u202f\u00a0]/g, " ")} FCFA`,
    192,
    currentY + 11.8,
    { align: "right" },
  );

  pdf.setFillColor(241, 245, 249);
  pdf.rect(14, currentY + 14, 182, 7, "F");

  pdf.setFontSize(9);
  pdf.setFont("helvetica", "bold");
  pdf.setTextColor(15, 23, 42);
  pdf.text("TOTAL DU DEVIS (TTC)", 18, currentY + 19);
  pdf.text(`${totalBudget.toLocaleString("fr-FR").replace(/[\u202f\u00a0]/g, " ")} FCFA`, 192, currentY + 19, {
    align: "right",
  });

  currentY += 27;

  // 8. WRITTEN AMOUNT IN WORDS
  pdf.setFontSize(9);
  pdf.setFont("helvetica", "normal");
  pdf.setTextColor(15, 23, 42);
  pdf.text(`Arrêtée à la somme de : ${numberToFrenchWords(totalBudget)}`, 14, currentY);

  currentY += 8;

  // 9. SIGNATURES & STAMPS
  if (currentY > 235) {
    newPage();
    currentY = 20;
  }

  pdf.setFontSize(8.5);
  pdf.setFont("helvetica", "bold");
  pdf.setTextColor(15, 23, 42);
  pdf.text("Bon pour accord et validation client :", 14, currentY);
  pdf.text("Pour SEN AURA TECH S.A.R.L. :", 110, currentY);

  currentY += 4.5;

  pdf.setDrawColor(203, 213, 225);
  pdf.roundedRect(14, currentY, 84, 26, 2, 2, "S");
  pdf.roundedRect(110, currentY, 86, 26, 2, 2, "S");

  pdf.setFontSize(7);
  pdf.setFont("helvetica", "normal");
  pdf.setTextColor(148, 163, 184);
  pdf.text("Date, Nom & Signature précédée de 'Lu et approuvé'", 17, currentY + 5);
  pdf.text("Cachet officiel Direction Technique Dakar", 113, currentY + 5);

  // Cachet text inside stamp box
  pdf.setFontSize(7.5);
  pdf.setTextColor(100, 116, 139);
  pdf.setFont("helvetica", "bold");
  pdf.text("SEN AURA TECH S.A.R.L.", 113, currentY + 14);
  pdf.setFont("helvetica", "normal");
  pdf.text("Direction des Projets & Ingénierie", 113, currentY + 18.5);
  pdf.text("Avenue Léopold Sédar Senghor, Thiès", 113, currentY + 22.5);
}
