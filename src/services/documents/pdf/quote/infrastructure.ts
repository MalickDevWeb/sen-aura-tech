/** Devis officiel en PDF : section 2, infrastructure et services. */
import type jsPDF from "jspdf";
import type { QuoteBudget } from "./budget";

export function drawQuoteInfrastructure(pdf: jsPDF, budget: QuoteBudget, startY: number, newPage: () => void): number {
  const { infraBudget, infraIsIncluded } = budget;
  let currentY = startY;

  // 6. SECTION 2: INFRASTRUCTURE & SERVICES
  if (currentY > 220) {
    newPage();
    currentY = 20;
  }

  pdf.setFontSize(10);
  pdf.setFont("helvetica", "bold");
  pdf.setTextColor(15, 23, 42);
  const infraSectionTitle = infraIsIncluded
    ? "2. Infrastructure — incluse"
    : `2. Infrastructure — ${infraBudget.toLocaleString("fr-FR").replace(/[\u202f\u00a0]/g, " ")} FCFA`;
  pdf.text(infraSectionTitle, 14, currentY);
  currentY += 5;

  // Table Header (Amber / Gold)
  pdf.setFillColor(217, 119, 6);
  pdf.rect(14, currentY, 182, 6.5, "F");

  pdf.setFontSize(8.5);
  pdf.setFont("helvetica", "bold");
  pdf.setTextColor(255, 255, 255);
  pdf.text("Poste", 18, currentY + 4.5);
  pdf.text("Montant", 192, currentY + 4.5, { align: "right" });
  currentY += 6.5;

  const infraItems = [
    { name: "Nom de domaine — 1 an", cost: infraIsIncluded ? "Inclus" : "15 000 FCFA" },
    { name: "Hébergement / environnement production — 1 an", cost: infraIsIncluded ? "Inclus" : "20 000 FCFA" },
    { name: "Base PostgreSQL & Stockage fichiers / médias — 1 an", cost: infraIsIncluded ? "Inclus" : "10 000 FCFA" },
    { name: "Emails transactionnels & configuration SSL / HTTPS", cost: "Inclus" },
    { name: "Sauvegardes & sécurité de base", cost: infraIsIncluded ? "Inclus" : "5 000 FCFA" },
    { name: "Monitoring / logs de base & CI/CD production", cost: infraIsIncluded ? "Inclus" : "10 000 FCFA" },
  ];

  infraItems.forEach((infra, idx) => {
    if (currentY > 255) {
      newPage();
      currentY = 20;
    }

    if (idx % 2 === 1) {
      pdf.setFillColor(248, 250, 252);
      pdf.rect(14, currentY, 182, 6.0, "F");
    }
    pdf.setDrawColor(226, 232, 240);
    pdf.rect(14, currentY, 182, 6.0, "S");

    pdf.setFontSize(8);
    pdf.setFont("helvetica", "normal");
    pdf.setTextColor(51, 65, 85);
    pdf.text(infra.name, 18, currentY + 4.1);
    pdf.text(infra.cost, 192, currentY + 4.1, { align: "right" });
    currentY += 6.0;
  });

  if (!infraIsIncluded) {
    pdf.setFillColor(241, 245, 249);
    pdf.rect(14, currentY, 182, 6.5, "F");
    pdf.setDrawColor(203, 213, 225);
    pdf.rect(14, currentY, 182, 6.5, "S");

    pdf.setFontSize(8.5);
    pdf.setFont("helvetica", "bold");
    pdf.setTextColor(15, 23, 42);
    pdf.text("Total infrastructure", 18, currentY + 4.5);
    pdf.text(`${infraBudget.toLocaleString("fr-FR").replace(/[\u202f\u00a0]/g, " ")} FCFA`, 192, currentY + 4.5, {
      align: "right",
    });
    currentY += 6.5;
  }

  currentY += 6;
  return currentY;
}
