/** Capture d'un élément en PDF sur fond clair, avec document vectoriel de secours (s'il a des données). */
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import { EMPTY_IMAGE } from "../../emptyImage";
import { archivePdfInBackground } from "../archive";
import { sanitizeClonedDocForCanvas, sanitizeMainDocumentStylesForHtml2Canvas } from "../colors";
import { capturePdfPng } from "./lightPng";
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

  // Capture with the original html-to-image renderer, temporarily switching to the light theme.
  try {
    const dataUrl = await capturePdfPng(element, {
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
          sanitizeClonedDocForCanvas(clonedDoc, true);
        },
      });

      restoreStyles();
      restoreStyles = null;

      const imgData = canvas.toDataURL("image/png", 1.0);
      const imgHeight = (canvas.height * pdfWidth) / canvas.width;

      const pdf = new jsPDF({
        orientation,
        unit: "mm",
        format,
      });

      let heightLeft = imgHeight;
      let position = 0;

      pdf.addImage(imgData, "PNG", 0, position, pdfWidth, imgHeight);
      heightLeft -= pdfHeight;

      while (heightLeft > 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, "PNG", 0, position, pdfWidth, imgHeight);
        heightLeft -= pdfHeight;
      }

      saveAndArchive(pdf);
      return true;
    } catch (fallbackErr) {
      restoreStyles?.();
      if (!options?.fallbackData) {
        console.error("PDF capture failed:", fallbackErr);
        return false;
      }
      try {
        const pdf = buildFallbackPdf(orientation, format, options.fallbackData);
        saveAndArchive(pdf);
        return true;
      } catch (vectorFallbackErr) {
        console.error("Critical PDF Fallback error:", vectorFallbackErr);
        return false;
      }
    }
  }
}
