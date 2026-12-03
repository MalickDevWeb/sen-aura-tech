/** Capture d'un élément de la page en PNG (fichier à partager ou téléchargement). */
import html2canvas from "html2canvas";
import { toPng } from "html-to-image";
import { sanitizeClonedDocForCanvas, sanitizeMainDocumentStylesForHtml2Canvas } from "../colors";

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
