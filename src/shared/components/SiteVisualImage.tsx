/**
 * Image d'un emplacement du site (Administration → Visuels du site) : visuel publié, sinon celui livré avec le site.
 * Remplit son parent (next/image `fill`) ; photo distante ou GIF animé servis tels quels.
 */
import React from "react";
import Image from "next/image";
import { useSiteVisual } from "@/shared/state/site-visuals";
import { cloudinaryImage } from "@/shared/utils/media";

export const SiteVisualImage: React.FC<{
  slot: string | undefined;
  /** Visuel par défaut (sinon celui de l'emplacement) */
  fallback?: string;
  /** Texte alternatif ; vide = image décorative */
  alt?: string;
  sizes: string;
  className?: string;
  style?: React.CSSProperties;
  priority?: boolean;
  /** Toujours servi tel quel (visuels par défaut déjà animés, ex. WebP des cartes) */
  unoptimized?: boolean;
}> = ({ slot, fallback, alt = "", sizes, className, style, priority, unoptimized }) => {
  const v = useSiteVisual(slot, fallback);
  if (!v.src) return null;
  return (
    <Image
      src={cloudinaryImage(v.src, 1600)}
      alt={alt && v.alt ? v.alt : alt}
      fill
      sizes={sizes}
      priority={priority}
      unoptimized={unoptimized || v.unoptimized}
      className={className}
      style={style}
    />
  );
};
