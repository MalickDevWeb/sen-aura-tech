import html2canvas from "html2canvas";
import { sanitizeClonedDocForCanvas, sanitizeMainDocumentStylesForHtml2Canvas } from "../colors";

let nextCaptureId = 0;

export async function capturePdfCanvas(
  element: HTMLElement,
  scale: number,
  customizeCaptureRoot?: (captureRoot: HTMLElement) => void,
) {
  const restoreStyles = sanitizeMainDocumentStylesForHtml2Canvas();
  const markerName = "data-sat-pdf-capture";
  const originalMarker = element.getAttribute(markerName);
  const captureId = String(++nextCaptureId);
  element.setAttribute(markerName, captureId);

  try {
    return await html2canvas(element, {
      scale,
      useCORS: true,
      allowTaint: true,
      backgroundColor: "#ffffff",
      logging: false,
      onclone: (clonedDoc) => {
        sanitizeClonedDocForCanvas(clonedDoc, true);
        const captureRoot = clonedDoc.querySelector<HTMLElement>(`[${markerName}="${captureId}"]`);
        if (captureRoot) customizeCaptureRoot?.(captureRoot);
      },
    });
  } finally {
    restoreStyles();
    if (originalMarker === null) {
      element.removeAttribute(markerName);
    } else {
      element.setAttribute(markerName, originalMarker);
    }
  }
}
