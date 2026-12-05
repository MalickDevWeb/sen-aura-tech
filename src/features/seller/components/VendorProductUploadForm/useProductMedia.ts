/**
 * Médias d'un produit dans le formulaire : la couverture (photo ou vidéo), 3 photos complémentaires, et la vidéo
 * gardée à part quand une photo est choisie comme couverture (comme la miniature d'une vidéo YouTube).
 * Le type photo/vidéo est reconnu d'après le fichier envoyé : plus de choix manuel qui pourrait contredire le fichier.
 */
import { useState } from "react";
import { isVideoUrl } from "@/shared/utils/media";
import { productMedia } from "../../hooks/useVendorSpace";

export const GALLERY_MAX = 3;

export function useProductMedia(product: any) {
  const initialMain = productMedia(product) || "";
  const [mainMediaUrl, setMain] = useState(initialMain);
  const [gallery, setGallery] = useState<string[]>(
    Array.isArray(product?.galleryImages) ? product.galleryImages.filter(Boolean).slice(0, GALLERY_MAX) : [],
  );
  // Vidéo à part : seulement quand elle n'est pas déjà la couverture.
  const [video, setVideo] = useState<string>(
    product?.videoUrl && product.videoUrl !== initialMain ? product.videoUrl : "",
  );
  const mediaType: "image" | "video" = isVideoUrl(mainMediaUrl) ? "video" : "image";

  /** Nouvelle couverture envoyée : une nouvelle vidéo remplace aussi la vidéo gardée à part (une seule vidéo). */
  const setMainMediaUrl = (url: string) => {
    if (isVideoUrl(url)) setVideo("");
    setMain(url);
  };

  /** La photo n° i devient la couverture ; l'ancienne couverture prend sa place (une vidéo est gardée à part). */
  const makeCover = (i: number) => {
    const photo = gallery[i];
    if (!photo) return;
    const next = [...gallery];
    if (mediaType === "video") {
      next.splice(i, 1);
      setVideo(mainMediaUrl);
    } else if (mainMediaUrl) next[i] = mainMediaUrl;
    else next.splice(i, 1);
    setGallery(next);
    setMain(photo);
  };

  /** Il faut une place parmi les photos pour y ranger la photo de couverture actuelle. */
  const canVideoBeCover = !!video && (!mainMediaUrl || gallery.length < GALLERY_MAX);

  /** La vidéo gardée à part redevient la couverture ; la photo de couverture rejoint les photos complémentaires. */
  const videoAsCover = () => {
    if (!canVideoBeCover) return;
    setGallery(mainMediaUrl ? [mainMediaUrl, ...gallery] : gallery);
    setMain(video);
    setVideo("");
  };

  /** Champs envoyés au serveur. `videoUrl` vide = vidéo retirée. */
  const payload = () => ({
    mediaType,
    galleryImages: gallery.filter(Boolean).slice(0, GALLERY_MAX),
    videoUrl: mediaType === "video" ? mainMediaUrl : video,
  });

  const reset = () => {
    setMain("");
    setGallery([]);
    setVideo("");
  };

  return {
    mainMediaUrl,
    setMainMediaUrl,
    gallery,
    setGallery,
    video,
    setVideo,
    mediaType,
    makeCover,
    canVideoBeCover,
    videoAsCover,
    mediaPayload: payload,
    resetMedia: reset,
  };
}
