/**
 * Photo réduite avant l'envoi (3G prépayée) : une photo de téléphone de 12 à 50 Mpx part en 2000 px de côté au plus,
 * en JPEG qualité 0,85 (PNG gardé si l'image a de la transparence). Ne touche ni aux vidéos, ni aux PDF, ni aux GIF ou WebP.
 * Au moindre souci (format que le navigateur ne sait pas lire, comme le HEIC hors Safari), l'original part tel quel.
 */
const MAX_SIDE = 2000;
const MAX_BYTES = 2 * 1024 * 1024;
const QUALITY = 0.85;
/** JPEG et PNG seulement : un WebP peut être animé (visuels du site), la réduction n'en garderait qu'une image. */
const RESIZABLE = /^image\/(jpeg|jpg|png)$/i;

/** Taille cible : bornée à `max` px de côté, jamais agrandie. */
export function fitWithin(width: number, height: number, max = MAX_SIDE): { width: number; height: number } {
  const scale = Math.min(1, max / Math.max(width, height, 1));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

/** Vrai si l'image (réduite à 64 px pour aller vite) a au moins un pixel transparent. */
function hasTransparency(source: CanvasImageSource): boolean {
  const probe = document.createElement("canvas");
  probe.width = 64;
  probe.height = 64;
  const ctx = probe.getContext("2d");
  if (!ctx) return true;
  ctx.drawImage(source, 0, 0, 64, 64);
  const data = ctx.getImageData(0, 0, 64, 64).data;
  for (let i = 3; i < data.length; i += 4) if (data[i] < 255) return true;
  return false;
}

/** La photo réduite si elle dépasse 2000 px ou 2 Mo ; sinon (ou en cas d'échec) l'original. */
export async function shrinkImage(file: Blob): Promise<Blob> {
  if (!RESIZABLE.test(file.type) || typeof document === "undefined" || typeof createImageBitmap !== "function") {
    return file;
  }
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const target = fitWithin(bitmap.width, bitmap.height);
    if (target.width === bitmap.width && file.size <= MAX_BYTES) {
      bitmap.close();
      return file;
    }
    const keepPng = /png$/i.test(file.type) && hasTransparency(bitmap);
    const canvas = document.createElement("canvas");
    canvas.width = target.width;
    canvas.height = target.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, target.width, target.height);
    bitmap.close();
    const type = keepPng ? "image/png" : "image/jpeg";
    const out = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, QUALITY));
    return out && out.size < file.size ? out : file;
  } catch {
    return file;
  }
}
