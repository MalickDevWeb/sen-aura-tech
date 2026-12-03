/** Capture d'un élément de la page en PNG ou en PDF (cartes, badges, certificats). */
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import { toPng } from "html-to-image";
import { archivePdfInBackground } from "./archive";
import { sanitizeClonedDocForCanvas, sanitizeMainDocumentStylesForHtml2Canvas } from "./colors";

/**
 * Renders an HTML element to a File object (image/png) for Web Share API or download.
 */
export async function getElementAsPngFile(
  element: HTMLElement,
  fileName: string,
  options?: { backgroundColor?: string; pixelRatio?: number },
): Promise<File | null> {
  const bg = options?.backgroundColor || "#0b0f19";
  const ratio = options?.pixelRatio || 3.0;

  try {
    const dataUrl = await toPng(element, {
      quality: 1.0,
      pixelRatio: ratio,
      backgroundColor: bg,
      imagePlaceholder: "data:image/png;base64,iVBORw0KGgoAAAANSU5ErkJggg==",
      skipFonts: false,
    });

    const res = await fetch(dataUrl);
    const blob = await res.blob();
    return new File([blob], fileName.endsWith(".png") ? fileName : `${fileName}.png`, { type: "image/png" });
  } catch (err) {
    console.warn("Primary toPng failed for getElementAsPngFile, trying html2canvas fallback:", err);
    try {
      const restoreStyles = sanitizeMainDocumentStylesForHtml2Canvas();
      const canvas = await html2canvas(element, {
        scale: ratio,
        useCORS: true,
        allowTaint: true,
        backgroundColor: bg,
        logging: false,
        onclone: (clonedDoc) => {
          sanitizeClonedDocForCanvas(clonedDoc);
        },
      });
      if (restoreStyles) restoreStyles();

      const dataUrl = canvas.toDataURL("image/png", 1.0);
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      return new File([blob], fileName.endsWith(".png") ? fileName : `${fileName}.png`, { type: "image/png" });
    } catch (fallbackErr) {
      console.error("Failed to get element as PNG file:", fallbackErr);
      return null;
    }
  }
}

/**
 * Renders an HTML element to a high-resolution PNG image file and triggers a browser download.
 */
export async function downloadElementAsPNG(
  element: HTMLElement,
  fileName: string,
  options?: { backgroundColor?: string; pixelRatio?: number },
): Promise<boolean> {
  const bg = options?.backgroundColor || "#0b0f19";
  const ratio = options?.pixelRatio || 3.0;

  try {
    const dataUrl = await toPng(element, {
      quality: 1.0,
      pixelRatio: ratio,
      backgroundColor: bg,
      imagePlaceholder: "data:image/png;base64,iVBORw0KGgoAAAANSU5ErkJggg==",
      skipFonts: false,
    });

    const link = document.createElement("a");
    link.download = fileName.endsWith(".png") ? fileName : `${fileName}.png`;
    link.href = dataUrl;
    link.click();
    return true;
  } catch (err) {
    console.warn("Primary toPng failed for PNG download, trying html2canvas fallback:", err);
    try {
      const restoreStyles = sanitizeMainDocumentStylesForHtml2Canvas();
      const canvas = await html2canvas(element, {
        scale: ratio,
        useCORS: true,
        allowTaint: true,
        backgroundColor: bg,
        logging: false,
        onclone: (clonedDoc) => {
          sanitizeClonedDocForCanvas(clonedDoc);
        },
      });
      if (restoreStyles) restoreStyles();

      const imgData = canvas.toDataURL("image/png", 1.0);
      const link = document.createElement("a");
      link.download = fileName.endsWith(".png") ? fileName : `${fileName}.png`;
      link.href = imgData;
      link.click();
      return true;
    } catch (fallbackErr) {
      console.error("Failed to download element as PNG:", fallbackErr);
      console.error("Erreur lors de la génération de l'image PNG.");
      return false;
    }
  }
}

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
    fallbackData?: {
      title: string;
      studentName?: string;
      id?: string;
      details?: string[];
    };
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
      imagePlaceholder: "data:image/png;base64,iVBORw0KGgoAAAANSU5ErkJggg==",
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

      // 3. Fallback Strategy: Direct jsPDF Vector Document
      try {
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

        if (options?.fallbackData?.id) {
          pdf.text(`Réf: ${options.fallbackData.id}`, width - 60, 26);
        }

        // Title
        pdf.setTextColor(15, 23, 42);
        pdf.setFontSize(22);
        pdf.setFont("helvetica", "bold");
        pdf.text(options?.fallbackData?.title || "Document Officiel", 15, 55);

        if (options?.fallbackData?.studentName) {
          pdf.setFontSize(16);
          pdf.setTextColor(180, 83, 9); // amber-700
          pdf.text(`Délivré à : ${options.fallbackData.studentName}`, 15, 70);
        }

        // Details
        let y = 85;
        pdf.setFontSize(11);
        pdf.setTextColor(51, 65, 85);
        pdf.setFont("helvetica", "normal");

        if (options?.fallbackData?.details) {
          options.fallbackData.details.forEach((line) => {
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

        saveAndArchive(pdf);
        return true;
      } catch (fallbackErr) {
        console.error("Critical PDF Fallback error:", fallbackErr);
        return false;
      }
    }
  }
}
