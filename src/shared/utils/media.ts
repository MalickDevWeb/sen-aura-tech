/**
 * Médias (photos, vidéos) : reconnaître une vidéo et fabriquer sa miniature.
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
