/** Vignette photo/vidéo d'un produit ou d'une formation (tableaux, aperçus). Une vidéo montre sa miniature + ▶. */
import React from "react";
import { ImageOff, Play } from "lucide-react";
import { cloudinaryImage, isVideoUrl, videoPoster } from "@/shared/utils/media";

export { isVideoUrl };

export const MediaThumb: React.FC<{
  url?: string;
  type?: string;
  alt: string;
  size?: number;
  onClick?: () => void;
}> = ({ url, type, alt, size = 48, onClick }) => {
  const video = isVideoUrl(url, type);
  const poster = video ? videoPoster(url, 240) : "";
  const inner = !url ? (
    <ImageOff className="h-4 w-4 text-ink-400" aria-hidden="true" />
  ) : video ? (
    <span className="relative flex h-full w-full items-center justify-center">
      {poster && (
        <img
          src={poster}
          alt={alt}
          className="h-full w-full object-cover"
          loading="lazy"
          referrerPolicy="no-referrer"
        />
      )}
      <span className="absolute flex h-6 w-6 items-center justify-center rounded-full bg-white/90 text-navy-900 shadow-card">
        <Play className="h-3 w-3 fill-current" aria-hidden="true" />
      </span>
    </span>
  ) : (
    <img
      src={cloudinaryImage(url, Math.max(240, size * 3))}
      alt={alt}
      className="h-full w-full object-cover"
      loading="lazy"
      referrerPolicy="no-referrer"
    />
  );
  const cls = "flex shrink-0 items-center justify-center overflow-hidden rounded-xl border border-ink-100 bg-ink-50";
  return onClick ? (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Voir les médias de ${alt}`}
      className={`${cls} hover:border-gold-500`}
      style={{ width: size, height: size }}
    >
      {inner}
    </button>
  ) : (
    <span className={cls} style={{ width: size, height: size }}>
      {inner}
    </span>
  );
};
