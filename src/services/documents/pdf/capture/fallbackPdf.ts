/** Capture en PDF, 3e stratégie : document vectoriel jsPDF direct (sans capture de l'élément). */
import jsPDF from "jspdf";

/** Contenu du document de secours (titre, bénéficiaire, référence, lignes de détail). */
export interface PdfFallbackData {
  title: string;
  studentName?: string;
  id?: string;
  details?: string[];
}

export function buildFallbackPdf(
  orientation: "landscape" | "portrait",
  format: "a4" | "letter",
  fallbackData?: PdfFallbackData,
): jsPDF {
  const pdf = new jsPDF({
    orientation,
    unit: "mm",
    format,
  });

  const width = orientation === "landscape" ? 297 : 210;

  // Header Banner
  pdf.setFillColor(15, 23, 42); // slate-900
  pdf.rect(0, 0, width, 35, "F");

  pdf.setTextColor(245, 158, 11); // amber-500
  pdf.setFontSize(20);
  pdf.setFont("helvetica", "bold");
  pdf.text("SEN AURA TECH SÉNÉGAL", 15, 18);

  pdf.setTextColor(255, 255, 255);
  pdf.setFontSize(10);
  pdf.setFont("helvetica", "normal");
  pdf.text("DOCUMENT OFFICIEL HOMOLOGUÉ", 15, 26);

  if (fallbackData?.id) {
    pdf.text(`Réf: ${fallbackData.id}`, width - 60, 26);
  }

  // Title
  pdf.setTextColor(15, 23, 42);
  pdf.setFontSize(22);
  pdf.setFont("helvetica", "bold");
  pdf.text(fallbackData?.title || "Document Officiel", 15, 55);

  if (fallbackData?.studentName) {
    pdf.setFontSize(16);
    pdf.setTextColor(180, 83, 9); // amber-700
    pdf.text(`Délivré à : ${fallbackData.studentName}`, 15, 70);
  }

  // Details
  let y = 85;
  pdf.setFontSize(11);
  pdf.setTextColor(51, 65, 85);
  pdf.setFont("helvetica", "normal");

  if (fallbackData?.details) {
    fallbackData.details.forEach((line) => {
      pdf.text(`• ${line}`, 15, y);
      y += 10;
    });
  } else {
    pdf.text("Ce document atteste de l'authenticité des données de l'écosystème SEN AURA TECH.", 15, y);
    y += 10;
    pdf.text(`Date d'émission : ${new Date().toLocaleDateString("fr-FR")}`, 15, y);
  }

  // Footer
  pdf.setDrawColor(203, 213, 225);
  pdf.line(15, 180, width - 15, 180);

  pdf.setFontSize(9);
  pdf.setTextColor(100, 116, 139);
  pdf.text("SEN AURA TECH S.A.R.L. • Dakar, Sénégal • www.senauratech.com", 15, 190);

  return pdf;
}
