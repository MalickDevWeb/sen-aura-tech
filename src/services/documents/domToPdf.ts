/**
 * PDF fidèle au document : la copie capturée force le thème clair, quel que soit celui de l'application.
 */
import { capturePdfCanvas } from "./pdf/capture/lightCanvas";

export interface DomPdfOptions {
  fileName: string;
  title?: string;
  subject?: string;
  /** "auto" : paysage si le document est plus large que haut (certificat), sinon portrait. */
  orientation?: "portrait" | "landscape" | "auto";
  /** Marge en mm */
  margin?: number;
}

export async function exportElementToPdf(node: HTMLElement, opts: DomPdfOptions): Promise<Blob> {
  const { jsPDF } = await import("jspdf");
  // Taille réelle du document (fixe) : l'aperçu réduit à l'écran n'influence jamais le PDF.
  const width = node.offsetWidth;
  const height = node.offsetHeight;
  // Polices du document chargées avant la photo (sinon une police de secours pourrait apparaître).
  await document.fonts?.ready;
  const canvas = await capturePdfCanvas(node, 2.5, (captureRoot) => {
    captureRoot.style.boxShadow = "none";
    captureRoot.style.borderRadius = "0";
    captureRoot.style.margin = "0";
    captureRoot.style.transform = "none";
  });
  const dataUrl = canvas.toDataURL("image/png", 1.0);

  const orientation =
    opts.orientation === "auto" || !opts.orientation ? (width >= height ? "landscape" : "portrait") : opts.orientation;
  const pdf = new jsPDF({ orientation, unit: "mm", format: "a4", compress: true });
  const margin = opts.margin ?? 8;
  const pw = pdf.internal.pageSize.getWidth();
  const ph = pdf.internal.pageSize.getHeight();
  const usableW = pw - margin * 2;
  const usableH = ph - margin * 2;

  // Largeur pleine page ; si le document est plus haut qu'une page, il continue sur les pages suivantes.
  let w = usableW;
  let h = (height * usableW) / width;
  // Un document à peine plus haut qu'une page (≤ 30 %) est légèrement réduit pour tenir sur une seule page.
  if (h <= usableH * 1.3 || orientation === "landscape") {
    if (h > usableH) {
      h = usableH;
      w = (width * usableH) / height;
    }
    const top = orientation === "landscape" ? margin + (usableH - h) / 2 : margin;
    pdf.addImage(dataUrl, "PNG", (pw - w) / 2, top, w, h, undefined, "FAST");
  } else {
    const pages = Math.ceil(h / usableH);
    for (let i = 0; i < pages; i++) {
      if (i > 0) pdf.addPage();
      pdf.addImage(dataUrl, "PNG", margin, margin - i * usableH, w, h, undefined, "FAST");
      // masque le débordement dans les marges haute et basse
      pdf.setFillColor(255, 255, 255);
      pdf.rect(0, 0, pw, margin, "F");
      pdf.rect(0, ph - margin, pw, margin, "F");
    }
  }

  pdf.setProperties({
    title: opts.title || opts.fileName,
    subject: opts.subject || "",
    author: "SEN AURA TECH",
    creator: "SEN AURA TECH",
  });
  pdf.save(opts.fileName.endsWith(".pdf") ? opts.fileName : `${opts.fileName}.pdf`);
  return pdf.output("blob");
}
