/** Facture officielle en PDF : en-tête (logo, émetteur, titre, date) et cadre émetteur / client. */
import type jsPDF from "jspdf";
import type { DocumentContextConfig } from "../../invoiceContext";
import { documentLogoCache, drawDocumentLogo, getSenAuraLogoBase64 } from "../logo";
import type { PDFInvoiceData } from "./types";

export function drawInvoiceHeader(pdf: jsPDF, invoice: PDFInvoiceData, contextConfig: DocumentContextConfig): void {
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
}
