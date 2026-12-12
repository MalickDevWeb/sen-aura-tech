/** Capture d'un élément en PDF sur fond clair, avec document vectoriel de secours (s'il a des données). */
import jsPDF from "jspdf";
import { archivePdfInBackground } from "../archive";
import { capturePdfCanvas } from "./lightCanvas";
import { buildFallbackPdf, type PdfFallbackData } from "./fallbackPdf";

/** Capture un élément HTML pour le PDF, puis utilise un document vectoriel si la capture échoue. */
export async function downloadElementAsPDF(
  element: HTMLElement,
  fileName: string,
  options?: {
    orientation?: "landscape" | "portrait";
    format?: "a4" | "letter";
    fallbackData?: PdfFallbackData;
    archive?: {
      folder: string;
      documentType: "certificate" | "invoice" | "quote";
      documentId: string;
    };
  },
): Promise<boolean> {
  const orientation = options?.orientation || "landscape";
  const format = options?.format || "a4";
  const pdfWidth = orientation === "landscape" ? 297 : 210;
  const pdfHeight = orientation === "landscape" ? 210 : 297;
  /** Téléchargement d'abord, archivage ensuite (en arrière-plan, jamais bloquant). */
  const saveAndArchive = (pdf: jsPDF) => {
    pdf.save(fileName.endsWith(".pdf") ? fileName : `${fileName}.pdf`);
    if (options?.archive)
      archivePdfInBackground(
        pdf.output("blob"),
        options.archive.folder,
        options.archive.documentType,
        options.archive.documentId,
      );
  };

  // Capture a light-themed clone so the PDF is independent of the application's theme.
  try {
    const canvas = await capturePdfCanvas(element, 2.0);
    const dataUrl = canvas.toDataURL("image/png", 1.0);
    const imgHeight = (canvas.height * pdfWidth) / canvas.width;

    const pdf = new jsPDF({
      orientation,
      unit: "mm",
      format,
    });

    let heightLeft = imgHeight;
    let position = 0;

    pdf.addImage(dataUrl, "PNG", 0, position, pdfWidth, imgHeight);
    heightLeft -= pdfHeight;

    while (heightLeft > 0) {
      position = heightLeft - imgHeight;
      pdf.addPage();
      pdf.addImage(dataUrl, "PNG", 0, position, pdfWidth, imgHeight);
      heightLeft -= pdfHeight;
    }

    saveAndArchive(pdf);
    return true;
  } catch {
    // Sans données de secours, produire une page générique serait un faux succès.
    if (!options?.fallbackData) return false;
    try {
      const pdf = buildFallbackPdf(orientation, format, options.fallbackData);

      saveAndArchive(pdf);
      return true;
    } catch (fallbackErr) {
      console.error("Critical PDF Fallback error:", fallbackErr);
      return false;
    }
  }
}
