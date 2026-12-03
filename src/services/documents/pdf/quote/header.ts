/** Devis officiel en PDF : en-tête (logo, émetteur, titre, référence, date) et cadre prestataire / client. */
import type jsPDF from "jspdf";
import { documentLogoCache, drawDocumentLogo, getSenAuraLogoBase64 } from "../logo";
import type { PDFQuoteData } from "./types";

export function drawQuoteHeader(pdf: jsPDF, quote: PDFQuoteData, quoteRef: string): void {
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
}
