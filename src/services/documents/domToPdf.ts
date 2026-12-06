/**
 * PDF fidèle à l'écran : le document affiché (facture, certificat…) est photographié en haute définition
 * puis posé sur des pages A4. Ce que l'utilisateur télécharge est exactement ce qu'il voit.
 */
import { EMPTY_IMAGE } from "./emptyImage";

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
  const [{ toPng }, { jsPDF }] = await Promise.all([import("html-to-image"), import("jspdf")]);
  // Taille réelle du document (fixe) : l'aperçu réduit à l'écran n'influence jamais le PDF.
  const width = node.offsetWidth;
  const height = node.offsetHeight;
  // Polices du document chargées avant la photo (sinon une police de secours pourrait apparaître).
  await document.fonts?.ready;
  const options = {
    pixelRatio: 2.5,
    cacheBust: true,
    backgroundColor: "#ffffff",
    // Image illisible (logo hors ligne…) : remplacée par une image vide, le document s'exporte quand même
    imagePlaceholder: EMPTY_IMAGE,
    width,
    height,
    style: { boxShadow: "none", borderRadius: "0", margin: "0", transform: "none" },
  };
  // Safari (iPhone, iPad, Mac) omet parfois polices et images au premier passage : un passage à blanc les prépare.
  if (/^((?!chrome|android).)*safari/i.test(navigator.userAgent)) await toPng(node, options).catch(() => undefined);
  const dataUrl = await toPng(node, options);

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
