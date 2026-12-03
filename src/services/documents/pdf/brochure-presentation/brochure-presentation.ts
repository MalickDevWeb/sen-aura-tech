/** Présentation officielle de SEN AURA TECH (PDF multi-pages) : assemblage des 3 pages. */
import jsPDF from "jspdf";
import { drawCoverPage } from "./coverPage";
import { drawCompanyPage } from "./companyPage";
import { drawOffersPage } from "./offersPage";

/**
 * Generates an executive-grade, multi-page Official Presentation PDF for SEN AURA TECH.
 */
export function generateOfficialPresentationPDF(fileName = "presentation-officielle-sen-aura-tech.pdf"): boolean {
  try {
    const pdf = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
    });

    const pageWidth = 210;
    const pageHeight = 297;

    drawCoverPage(pdf, pageWidth, pageHeight);
    drawCompanyPage(pdf, pageWidth);
    drawOffersPage(pdf, pageWidth);

    // Save PDF
    const cleanFileName = fileName.endsWith(".pdf") ? fileName : `${fileName}.pdf`;
    pdf.save(cleanFileName);
    return true;
  } catch (err) {
    console.error("Error generating official presentation PDF:", err);
    console.error("Erreur lors de la génération de la présentation officielle PDF.");
    return false;
  }
}
