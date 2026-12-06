/** PDF générique (titre + sections de texte). */
import jsPDF from "jspdf";
import { toWinAnsiText } from "./winAnsi";

/**
 * Generates and downloads a clean, professional PDF file on demand for any document
 * (Course notes, diagnostic reports, contracts, deliverables, invoices).
 * Le texte fourni (saisie de l'utilisateur) est ramené au jeu WinAnsi des polices intégrées (voir winAnsi.ts).
 */
export function generateGenericPDF(
  fileName: string,
  docTitle: string,
  category: string,
  sections: { title: string; content: string }[],
) {
  try {
    const pdf = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
    });

    // Dark Navy Header
    pdf.setFillColor(15, 23, 42); // slate-900
    pdf.rect(0, 0, 210, 40, "F");

    pdf.setTextColor(245, 158, 11); // amber-500
    pdf.setFontSize(18);
    pdf.setFont("helvetica", "bold");
    pdf.text("SEN AURA TECH SÉNÉGAL", 15, 18);

    pdf.setTextColor(203, 213, 225); // slate-300
    pdf.setFontSize(10);
    pdf.setFont("helvetica", "normal");
    pdf.text(`${toWinAnsiText(category).toUpperCase()} • DOCUMENT OFFICIEL`, 15, 27);

    const formattedDate = new Date().toLocaleDateString("fr-FR", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
    pdf.text(`Dakar, le ${formattedDate}`, 150, 27);

    // Document Main Title
    pdf.setTextColor(15, 23, 42);
    pdf.setFontSize(16);
    pdf.setFont("helvetica", "bold");

    // Wrap title if long
    const titleLines = pdf.splitTextToSize(toWinAnsiText(docTitle), 180);
    pdf.text(titleLines, 15, 52);

    let currentY = 52 + titleLines.length * 8 + 5;

    // Divider Line
    pdf.setDrawColor(245, 158, 11);
    pdf.setLineWidth(0.8);
    pdf.line(15, currentY, 195, currentY);
    currentY += 12;

    // Sections
    sections.forEach((sec) => {
      if (currentY > 260) {
        pdf.addPage();
        currentY = 20;
      }

      pdf.setFontSize(12);
      pdf.setFont("helvetica", "bold");
      pdf.setTextColor(180, 83, 9); // amber-700
      pdf.text(toWinAnsiText(sec.title), 15, currentY);
      currentY += 7;

      pdf.setFontSize(10);
      pdf.setFont("helvetica", "normal");
      pdf.setTextColor(51, 65, 85); // slate-700

      const lines = pdf.splitTextToSize(toWinAnsiText(sec.content), 180);
      lines.forEach((line: string) => {
        if (currentY > 270) {
          pdf.addPage();
          currentY = 20;
        }
        pdf.text(line, 15, currentY);
        currentY += 5.5;
      });

      currentY += 6;
    });

    // Footer
    if (currentY > 265) {
      pdf.addPage();
      currentY = 250;
    } else {
      currentY = 270;
    }

    pdf.setDrawColor(226, 232, 240);
    pdf.setLineWidth(0.3);
    pdf.line(15, currentY, 195, currentY);

    pdf.setFontSize(8);
    pdf.setTextColor(148, 163, 184);
    pdf.text("SEN AURA TECH S.A.R.L. — Avenue Léopold Sédar Senghor, Thiès, Sénégal", 15, currentY + 6);
    pdf.text("Authentification & NINEA: 0098452102Y2 • www.senauratech.com", 15, currentY + 10);

    const safeFileName = fileName.endsWith(".pdf") ? fileName : `${fileName}.pdf`;
    pdf.save(safeFileName);
  } catch (err) {
    console.error("Error generating generic PDF:", err);
    console.error("Impossible de générer le fichier PDF. Veuillez réessayer.");
  }
}
