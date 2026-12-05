/** Médias d'un produit dans l'ordre de la fiche : couverture, photos, puis la vidéo gardée à part. */
import type { ProductDTO } from "@/services/api/contract/types";
import { isVideoUrl } from "@/shared/utils/media";

export type Media = { url: string; type: "image" | "video" };

export function mediaOf(p: ProductDTO): Media[] {
  const list: Media[] = [];
  if (p.mainMediaUrl)
    list.push({ url: p.mainMediaUrl, type: isVideoUrl(p.mainMediaUrl, p.mediaType) ? "video" : "image" });
  if (p.image && p.image !== p.mainMediaUrl) list.push({ url: p.image, type: "image" });
  (p.galleryImages || []).filter(Boolean).forEach((url) => list.push({ url, type: "image" }));
  if (p.videoUrl && p.videoUrl !== p.mainMediaUrl) list.push({ url: p.videoUrl, type: "video" });
  return list;
}
