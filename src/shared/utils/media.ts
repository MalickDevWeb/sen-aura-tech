/**
 * Médias (photos, vidéos) : reconnaître une vidéo, fabriquer sa miniature, alléger une photo Cloudinary.
 * Une seule source pour la boutique, les espaces vendeur/admin et les aperçus.
 */

/** Vrai si l'adresse désigne une vidéo (extension, ou dossier « video » de Cloudinary). */
export const isVideoUrl = (url?: string | null, type?: string | null): boolean =>
  type === "video" || /\.(mp4|webm|mov)(\?|$)/i.test(url || "") || (url || "").includes("/video/upload/");

const CLOUDINARY_VIDEO = /^https:\/\/res\.cloudinary\.com\/[^/]+\/video\/upload\//;

/**
 * Miniature d'une vidéo hébergée chez Cloudinary, comme sur YouTube : Cloudinary choisit lui-même une image
 * représentative de la vidéo (`so_auto`) et la sert en JPG. Adresse vide si la vidéo n'est pas chez Cloudinary.
 */
export function videoPoster(url?: string | null, width = 800): string {
  if (!url || !CLOUDINARY_VIDEO.test(url)) return "";
  const sansParametres = url.split("?")[0];
  const sansExtension = sansParametres.replace(/\.[a-z0-9]+$/i, "");
  return `${sansExtension.replace("/video/upload/", `/video/upload/so_auto,w_${width},c_limit/`)}.jpg`;
}

/** Image fixe d'un média : la miniature pour une vidéo (vide si elle n'est pas chez Cloudinary), l'adresse sinon. */
export const stillImage = (url?: string | null, type?: string | null): string =>
  !url ? "" : isVideoUrl(url, type) ? videoPoster(url) : url;

const CLOUDINARY_IMAGE = /^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(.+)$/;
/** Paramètres de transformation Cloudinary : un premier segment fait seulement de ces paramètres est déjà transformé. */
const TRANSFORM_PARAM = /^(w|h|c|f|q|e|g|ar|dpr|so|t|x|y|z|r|a|b|bo|l|o|fl|du|eo|pg|u|ac|br|d|cs|dn|if)_[^/]*$/;

/**
 * Photo Cloudinary allégée pour l'affichage (3G prépayée) : format choisi par le navigateur (WebP/AVIF), qualité
 * automatique, largeur bornée à `width` px (jamais agrandie). Les autres adresses (site, data:, blob:, vidéos, GIF
 * animés, photos déjà transformées) sont rendues telles quelles. Jamais pour les captures PNG/PDF (carte, factures).
 */
export function cloudinaryImage(url: string | null | undefined, width: number): string {
  if (!url) return "";
  const match = CLOUDINARY_IMAGE.exec(url);
  if (!match || /\.gif(\?|$)/i.test(url)) return url;
  const [, prefix, rest] = match;
  const first = rest.split("/")[0];
  if (first.split(",").every((part) => TRANSFORM_PARAM.test(part))) return url;
  return `${prefix}f_auto,q_auto,w_${Math.round(width)},c_limit/${rest}`;
}
