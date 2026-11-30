/**
 * Règles des médias téléversés (POST /api/upload) — identiques côté client, faux serveur et backend.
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
]);

export function mediaKindForMime(mime: string): MediaKind | null {
  const m = mime.toLowerCase();
  for (const kind of Object.keys(MEDIA_MIME_TYPES) as MediaKind[]) {
    if (MEDIA_MIME_TYPES[kind].has(m)) return kind;
  }
  return null;
}
