/** Facture officielle en PDF. */
import jsPDF from "jspdf";
import { detectDocumentContext, DocumentContextType } from "../invoiceContext";
import { numberToFrenchWords } from "../numberToFrenchWords";
import { archivePdfInBackground } from "./archive";
import { documentLogoCache, drawDocumentLogo, getSenAuraLogoBase64, loadDocumentLogo } from "./logo";

export interface PDFInvoiceItem {
  description: string;
  quantity?: number;
  unitPriceFCFA?: number;
  totalFCFA: number;
}

export interface PDFInvoiceData {
  invoiceNumber?: string;
  transactionRef?: string;
  issueDate?: string;
  paymentStatus?: "PAYEE" | "EN_ATTENTE" | "ANNULEE" | string;
  documentType?: DocumentContextType | string;
  sellerInfo?: {
    companyName?: string;
    tagline?: string;
    address?: string;
    phone?: string;
    email?: string;
    website?: string;
    ninea?: string;
    rccm?: string;
  };
  clientInfo: {
    name: string;
    phone?: string;
    email?: string;
    address?: string;
  };
  items: PDFInvoiceItem[];
  subtotalFCFA?: number;
  vatRate?: number;
  vatFCFA?: number;
  totalFCFA: number;
  totalEUR?: number;
  totalUSD?: number;
  paymentMethod?: string;
  notes?: string;
}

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

    // Seller Info
    pdf.setTextColor(15, 23, 42);
    pdf.setFontSize(13);
    pdf.setFont("helvetica", "bold");
    pdf.text(invoice.sellerInfo?.companyName || "SEN AURA TECH", 35, 16.5);

    pdf.setFontSize(8.5);
    pdf.setFont("helvetica", "normal");
    pdf.setTextColor(71, 85, 105);
    pdf.text(contextConfig.sellerDivision, 35, 21.5);
    pdf.text(`Tél. : ${invoice.sellerInfo?.phone || "+221 70 533 46 11"}`, 35, 25.5);
    pdf.text(`Site : ${invoice.sellerInfo?.website || "www.senauratech.com"}`, 35, 29.5);

    // Right Header Section
    pdf.setFontSize(18);
    pdf.setFont("helvetica", "bold");
    pdf.setTextColor(15, 23, 42);
    pdf.text(contextConfig.headerTitle, 196, 17, { align: "right" });

    pdf.setFontSize(9);
    pdf.setFont("helvetica", "normal");
    pdf.setTextColor(71, 85, 105);
    pdf.text(`N° ${invoice.invoiceNumber || "SAT-2026-001"}`, 196, 23, { align: "right" });

    const formattedDate = new Date(invoice.issueDate || Date.now()).toLocaleDateString("fr-FR", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
    pdf.text(formattedDate, 196, 28, { align: "right" });
    pdf.setTextColor(180, 83, 9); // Amber-700
    pdf.setFont("helvetica", "bold");
    pdf.text(contextConfig.headerSubtitle, 196, 33, { align: "right" });

    // 2. GOLD DIVIDER BAR
    pdf.setFillColor(217, 119, 6); // gold/amber
    pdf.rect(14, 38, 182, 2.5, "F");

    // 3. SELLER / CLIENT BOX
    pdf.setDrawColor(203, 213, 225);
    pdf.setLineWidth(0.3);
    pdf.rect(14, 44, 182, 30, "S");

    // Table Header Bar
    pdf.setFillColor(241, 245, 249);
    pdf.rect(14, 44, 182, 6.5, "F");
    pdf.line(14, 50.5, 196, 50.5);
    pdf.line(105, 44, 105, 74);

    pdf.setFontSize(8);
    pdf.setFont("helvetica", "bold");
    pdf.setTextColor(71, 85, 105);
    pdf.text(contextConfig.sellerRoleLabel, 18, 48.5);
    pdf.text(contextConfig.clientRoleLabel, 109, 48.5);

    // Prestataire Details
    pdf.setFontSize(8.5);
    pdf.setFont("helvetica", "bold");
    pdf.setTextColor(15, 23, 42);
    pdf.text("SEN AURA TECH", 18, 55.5);

    pdf.setFontSize(8);
    pdf.setFont("helvetica", "normal");
    pdf.setTextColor(51, 65, 85);
    pdf.text(`Tél. : ${invoice.sellerInfo?.phone || "+221 70 533 46 11"}`, 18, 60);
    pdf.text("Sénégal", 18, 64.5);
    pdf.text(invoice.sellerInfo?.website || "www.senauratech.com", 18, 69);

    // Client Details
    pdf.setFontSize(8.5);
    pdf.setFont("helvetica", "bold");
    pdf.setTextColor(15, 23, 42);
    pdf.text(invoice.clientInfo.name || "Client Honoré", 109, 55.5);

    pdf.setFontSize(8);
    pdf.setFont("helvetica", "normal");
    pdf.setTextColor(51, 65, 85);
    pdf.text(invoice.clientInfo.address || "Dakar, Sénégal", 109, 60);
    pdf.text(`Tél. : ${invoice.clientInfo.phone || "+221 77 000 00 00"}`, 109, 64.5);
    if (invoice.clientInfo.email) {
      pdf.text(invoice.clientInfo.email, 109, 69);
    }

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

    // 5. SECTION 1: ITEMS TABLE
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
        addFooter(pageNum);
        pdf.addPage();
        pageNum++;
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

    // 6. SECTION 2: SERVICES & GARANTIES INCLUSES
    if (currentY > 225) {
      addFooter(pageNum);
      pdf.addPage();
      pageNum++;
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
      addFooter(pageNum);
      pdf.addPage();
      pageNum++;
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
