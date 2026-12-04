/**
 * Règles des médias téléversés (signature d'envoi direct POST /api/v1/techniques/medias/signatures, et
 * POST /api/upload conservé pour la compatibilité) — identiques côté client, faux serveur et backend.
 */
export const MEDIA_LIMITS = {
  image: 10 * 1024 * 1024,
  video: 50 * 1024 * 1024,
  raw: 20 * 1024 * 1024,
} as const;

export type MediaKind = keyof typeof MEDIA_LIMITS;

export const MEDIA_MIME_TYPES: Record<MediaKind, ReadonlySet<string>> = {
  image: new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]),
  video: new Set(["video/mp4", "video/webm", "video/quicktime"]),
  raw: new Set(["application/pdf"]),
};

export const MEDIA_FOLDERS: ReadonlySet<string> = new Set([
  "sen_aura_tech_uploads",
  "sen_aura_certificates",
  "sen_aura_formateur_avatars",
  "sen_aura_tech_leadership",
  "sen_aura_avatars",
  "sen_aura_boutique_logos",
  "sen_aura_tech_weekly",
  "sen_aura_academy_courses",
  "sen_aura_academy_attachments",
  "sen_aura_pro_portfolio",
  "sen_aura_pro_gallery",
  "sen_aura_vendor_products",
  "sen_aura_vendor_gallery",
  "cahiers_des_charges",
  "sen_aura_tech_branding",
  "sen_aura_tech_showcase",
  "senauratech_media",
  "community_cv",
  "sen_aura_pro_missions",
  "sen_aura_invoices",
  "sen_aura_academy_lessons",
  "sen_aura_academy_submissions",
]);

/**
 * Compte de stockage par dossier : le backend envoie les médias des formateurs vers le Cloudinary de l'Academy
 * et ceux des vendeurs vers le Cloudinary de la boutique, pour alléger le compte principal.
 * Variables serveur (le secret n'est jamais exposé au navigateur) : CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY,
 * CLOUDINARY_API_SECRET (principal), puis CLOUDINARY_ACADEMY_* et CLOUDINARY_COMMERCE_*. Un compte absent = le
 * compte principal est utilisé (voir api/.env.example).
 */
export type MediaStorage = "principal" | "academy" | "commerce";
export function storageForFolder(folder: string): MediaStorage {
  if (folder.startsWith("sen_aura_academy_") || folder === "sen_aura_formateur_avatars") return "academy";
  if (folder.startsWith("sen_aura_vendor_") || folder === "sen_aura_boutique_logos") return "commerce";
  return "principal";
}

export function mediaKindForMime(mime: string): MediaKind | null {
  const m = mime.toLowerCase();
  for (const kind of Object.keys(MEDIA_MIME_TYPES) as MediaKind[]) {
    if (MEDIA_MIME_TYPES[kind].has(m)) return kind;
  }
  return null;
}

const mb = (bytes: number) => Math.round(bytes / 1024 / 1024);

export const MEDIA_FOLDER_REFUSED = "Dossier de destination non autorisé.";
export const MEDIA_SIZE_INVALID = "Taille du fichier invalide.";

/** Envoi accepté (`kind`) ou refusé (`status` + `error`) ; tester avec `"error" in check`. */
export type MediaCheck = { kind: MediaKind } | { status: 400 | 413 | 415; error: string };

/** Contrôle d'un envoi (dossier, type, taille) : mêmes messages dans le navigateur, le faux serveur et le backend. */
export function checkMediaUpload(input: { folder: string; mimeType: string; size: number }): MediaCheck {
  if (!MEDIA_FOLDERS.has(input.folder)) return { status: 400, error: MEDIA_FOLDER_REFUSED };
  if (!Number.isInteger(input.size) || input.size < 1) return { status: 400, error: MEDIA_SIZE_INVALID };
  const kind = mediaKindForMime(input.mimeType);
  if (!kind) {
    const all = [...MEDIA_MIME_TYPES.image, ...MEDIA_MIME_TYPES.video, ...MEDIA_MIME_TYPES.raw].join(", ");
    return {
      status: 415,
      error: `Type de fichier non accepté (${input.mimeType.toLowerCase() || "inconnu"}). Formats : ${all}.`,
    };
  }
  if (input.size > MEDIA_LIMITS[kind]) {
    return { status: 413, error: `Fichier trop volumineux. Limite : ${mb(MEDIA_LIMITS[kind])} Mo.` };
  }
  return { kind };
}

/**
 * Dépôt public d'un CV (POST /api/v1/contenu/candidatures-cv/signatures, sans compte) : dossier imposé, PDF seul,
 * 10 Mo au plus. Mêmes messages dans le formulaire, le faux serveur et le backend.
 */
export const CV_FOLDER = "community_cv";
export const CV_MAX_BYTES = 10 * 1024 * 1024;
export const CV_PDF_ONLY = "Le CV doit être un fichier PDF.";

export function checkCvUpload(input: { mimeType: string; size: number }): MediaCheck {
  if (!Number.isInteger(input.size) || input.size < 1) return { status: 400, error: MEDIA_SIZE_INVALID };
  if (input.mimeType.toLowerCase() !== "application/pdf") return { status: 415, error: CV_PDF_ONLY };
  if (input.size > CV_MAX_BYTES) return { status: 413, error: `Fichier trop volumineux. Limite : ${mb(CV_MAX_BYTES)} Mo.` };
  return { kind: "raw" };
}
