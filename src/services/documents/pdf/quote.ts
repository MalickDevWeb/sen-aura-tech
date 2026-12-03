/** Devis officiel en PDF. */
import jsPDF from "jspdf";
import { numberToFrenchWords } from "../numberToFrenchWords";
import { documentLogoCache, drawDocumentLogo, getSenAuraLogoBase64, loadDocumentLogo } from "./logo";

export interface PDFQuoteData {
  id: string;
  reference?: string;
  pole: string;
  serviceTitle: string;
  description: string;
  region: string;
  budgetFCFA: number;
  userName?: string;
  userPhone?: string;
  userEmail?: string;
  status?: string;
  createdAt?: string;
  validityDays?: number;
  items?: { description: string; totalFCFA: number }[];
  infrastructureItems?: { description: string; totalFCFA: number | string }[];
}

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

    // 1. TOP HEADER (White clean layout with logo + company details)
    const logoBase64 = drawDocumentLogo(pdf, 13, 10.5, 19.5, 17.5) ? "" : getSenAuraLogoBase64(320);
    if (logoBase64) {
      try {
        pdf.addImage(logoBase64, "PNG", 14, 10.5, 17.5, 17.5);
      } catch {
        pdf.setFillColor(15, 23, 42);
        pdf.roundedRect(14, 12, 16, 16, 2, 2, "F");
        pdf.setTextColor(245, 158, 11);
        pdf.setFontSize(11);
        pdf.setFont("helvetica", "bold");
        pdf.text("SA", 18.5, 22.5);
      }
    } else if (!documentLogoCache) {
      pdf.setFillColor(15, 23, 42);
      pdf.roundedRect(14, 12, 16, 16, 2, 2, "F");
      pdf.setTextColor(245, 158, 11);
      pdf.setFontSize(11);
      pdf.setFont("helvetica", "bold");
      pdf.text("SA", 18.5, 22.5);
    }

    // Company Information
    pdf.setTextColor(15, 23, 42);
    pdf.setFontSize(14);
    pdf.setFont("helvetica", "bold");
    pdf.text("SEN AURA TECH", 35, 16.5);

    pdf.setFontSize(8.5);
    pdf.setFont("helvetica", "normal");
    pdf.setTextColor(71, 85, 105);
    pdf.text("Solutions numériques & ingénierie logicielle", 35, 21.5);
    pdf.text("Tél. : +221 70 533 46 11", 35, 25.5);
    pdf.text("Site : papa-malick-teuw-dev-ia.vercel.app", 35, 29.5);

    // Right Header Section (Title, Ref, Date, Category)
    pdf.setFontSize(22);
    pdf.setFont("helvetica", "bold");
    pdf.setTextColor(15, 23, 42);
    pdf.text("DEVIS", 196, 18, { align: "right" });

    pdf.setFontSize(9);
    pdf.setFont("helvetica", "normal");
    pdf.setTextColor(71, 85, 105);
    pdf.text(`N° ${quoteRef.startsWith("SAT-") ? quoteRef : `SAT-${quoteRef}`}`, 196, 24, { align: "right" });

    const quoteDate = quote.createdAt ? new Date(quote.createdAt) : new Date();
    const formattedDate = quoteDate.toLocaleDateString("fr-FR", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
    pdf.text(formattedDate, 196, 29, { align: "right" });

    const shortTitle =
      quote.serviceTitle?.length > 32
        ? quote.serviceTitle.slice(0, 30) + "..."
        : quote.serviceTitle || "Solutions Digitales";
    pdf.text(shortTitle, 196, 34, { align: "right" });

    // 2. GOLD / AMBER ACCENT DIVIDER BAR
    pdf.setFillColor(217, 119, 6);
    pdf.rect(14, 38, 182, 2.8, "F");

    // 3. PRESTATAIRE / CLIENT DUAL BOX
    pdf.setDrawColor(203, 213, 225);
    pdf.setLineWidth(0.3);
    pdf.rect(14, 44, 182, 29, "S");

    // Header sub-bar
    pdf.setFillColor(241, 245, 249);
    pdf.rect(14, 44, 182, 6.5, "F");
    pdf.line(14, 50.5, 196, 50.5);
    pdf.line(105, 44, 105, 73);

    pdf.setFontSize(8);
    pdf.setFont("helvetica", "bold");
    pdf.setTextColor(71, 85, 105);
    pdf.text("PRESTATAIRE", 18, 48.5);
    pdf.text("CLIENT", 109, 48.5);

    // Left Column: Prestataire details
    pdf.setFontSize(8.5);
    pdf.setFont("helvetica", "bold");
    pdf.setTextColor(15, 23, 42);
    pdf.text("SEN AURA TECH", 18, 55.5);

    pdf.setFontSize(8);
    pdf.setFont("helvetica", "normal");
    pdf.setTextColor(51, 65, 85);
    pdf.text("Tél. : +221 70 533 46 11", 18, 60);
    pdf.text("Sénégal", 18, 64.5);
    pdf.text("papa-malick-teuw-dev-ia.vercel.app", 18, 69);

    // Right Column: Client details
    pdf.setFontSize(8.5);
    pdf.setFont("helvetica", "bold");
    pdf.setTextColor(15, 23, 42);
    pdf.text(quote.userName || "Client B2B / Particulier", 109, 55.5);

    pdf.setFontSize(8);
    pdf.setFont("helvetica", "normal");
    pdf.setTextColor(51, 65, 85);
    pdf.text(`${quote.region || "Dakar"}, Sénégal`, 109, 60);
    pdf.text(`Tél. : ${quote.userPhone || "+221 77 000 00 00"}`, 109, 64.5);
    pdf.text(quote.userEmail || "contact@client.sn", 109, 69);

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

    // Budget Calculations
    const totalBudget = Math.round(quote.budgetFCFA) || 560000;

    // Divide intelligently into Development & Infrastructure
    let devBudget = totalBudget;
    let infraBudget = 0;
    let infraIsIncluded = false;

    if (totalBudget >= 300000) {
      infraBudget = 60000;
      devBudget = totalBudget - infraBudget;
    } else if (totalBudget >= 150000) {
      infraBudget = 30000;
      devBudget = totalBudget - infraBudget;
    } else {
      infraIsIncluded = true;
      devBudget = totalBudget;
    }

    // 5. SECTION 1: PRESTATIONS & MAIN-D'ŒUVRE
    if (currentY > 220) {
      addFooter(pageNum);
      pdf.addPage();
      pageNum++;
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
        addFooter(pageNum);
        pdf.addPage();
        pageNum++;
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

    // 6. SECTION 2: INFRASTRUCTURE & SERVICES
    if (currentY > 220) {
      addFooter(pageNum);
      pdf.addPage();
      pageNum++;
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
        addFooter(pageNum);
        pdf.addPage();
        pageNum++;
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

    // 7. SUMMARY & TOTAL À PAYER TABLE
    if (currentY > 225) {
      addFooter(pageNum);
      pdf.addPage();
      pageNum++;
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
      addFooter(pageNum);
      pdf.addPage();
      pageNum++;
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
