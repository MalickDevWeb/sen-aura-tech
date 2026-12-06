/** Capture d'un élément en PDF : html-to-image, puis html2canvas, puis document vectoriel de secours (s'il a des données). */
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import { toPng } from "html-to-image";
import { archivePdfInBackground } from "../archive";
import { EMPTY_IMAGE } from "../../emptyImage";
import { sanitizeClonedDocForCanvas, sanitizeMainDocumentStylesForHtml2Canvas } from "../colors";
import { buildFallbackPdf, type PdfFallbackData } from "./fallbackPdf";

/**
 * Robustly renders an HTML element to a PDF document using html2canvas with full color sanitization
 * and direct jsPDF fallback if html2canvas encounters rendering limitations.
 */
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

  // 1. Primary Strategy: html-to-image (Native SVG foreignObject rendering - 100% Tailwind v4 & oklch compatible)
  try {
    const dataUrl = await toPng(element, {
      quality: 0.98,
      pixelRatio: 2.0,
      backgroundColor: "#ffffff",
      imagePlaceholder: EMPTY_IMAGE,
      skipFonts: false,
    });

    const imgWidth = pdfWidth;
    const elemWidth = element.offsetWidth || 800;
    const elemHeight = element.offsetHeight || 600;
    const imgHeight = (elemHeight * pdfWidth) / elemWidth;

    const pdf = new jsPDF({
      orientation,
      unit: "mm",
      format,
    });

    let heightLeft = imgHeight;
    let position = 0;

    pdf.addImage(dataUrl, "PNG", 0, position, imgWidth, imgHeight);
    heightLeft -= pdfHeight;

    while (heightLeft > 0) {
      position = heightLeft - imgHeight;
      pdf.addPage();
      pdf.addImage(dataUrl, "PNG", 0, position, imgWidth, imgHeight);
      heightLeft -= pdfHeight;
    }

    saveAndArchive(pdf);
    return true;
  } catch {
    // 2. Secondary Strategy: html2canvas with full color sanitization
    let restoreStyles: (() => void) | null = null;
    try {
      restoreStyles = sanitizeMainDocumentStylesForHtml2Canvas();

      const canvas = await html2canvas(element, {
        scale: 2.0,
        useCORS: true,
        allowTaint: true,
        backgroundColor: "#ffffff",
        logging: false,
        onclone: (clonedDoc) => {
          sanitizeClonedDocForCanvas(clonedDoc);
        },
      });

      if (restoreStyles) restoreStyles();

      const imgData = canvas.toDataURL("image/png", 1.0);
      const imgWidth = pdfWidth;
      const imgHeight = (canvas.height * pdfWidth) / canvas.width;

      const pdf = new jsPDF({
        orientation,
        unit: "mm",
        format,
      });

      let heightLeft = imgHeight;
      let position = 0;

      pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
      heightLeft -= pdfHeight;

      while (heightLeft > 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
        heightLeft -= pdfHeight;
      }

      saveAndArchive(pdf);
      return true;
    } catch {
      if (restoreStyles) restoreStyles();

      // 3. Fallback Strategy: Direct jsPDF Vector Document — seulement avec des données à y mettre.
      // Sans elles, ce serait une page générique sans le document : un faux succès. On dit l'échec.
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
}
