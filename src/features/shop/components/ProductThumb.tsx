import React, { useState } from "react";
import { Package } from "lucide-react";
import type { ProductDTO } from "@/services/api/contract/types";
import { cloudinaryImage, isVideoUrl, stillImage, videoPoster } from "@/shared/utils/media";

/** Vrai si la couverture du produit (média principal) est une vidéo. */
export const coverIsVideo = (p: ProductDTO) => !!p.mainMediaUrl && isVideoUrl(p.mainMediaUrl, p.mediaType);

/**
 * Image de couverture d'un produit : sa photo principale ; pour une vidéo, sa miniature (comme sur YouTube) ;
 * sinon la première photo de la galerie.
 */
export const productImage = (p: ProductDTO) => {
  const main = coverIsVideo(p) ? videoPoster(p.mainMediaUrl) : p.mainMediaUrl || "";
  return main || stillImage(p.image) || p.galleryImages?.[0] || "";
};

/** Pixel de coin transparent ou presque blanc : l'image est un détourage. */
const isCutoutPixel = ([r, g, b, a]: Uint8ClampedArray) => a < 250 || (r > 240 && g > 240 && b > 240);

/**
 * Détourage (produit sur fond transparent ou blanc) → affiché en entier ; photo → recadrée pour remplir la vignette.
 * On regarde les quatre coins de l'image ; si le navigateur l'interdit (image d'un autre site), on se fie au format.
 */
function detectFit(img: HTMLImageElement): "contain" | "cover" {
  try {
    const canvas = document.createElement("canvas");
    canvas.width = 8;
    canvas.height = 8;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("canvas");
    ctx.drawImage(img, 0, 0, 8, 8);
    const corners = [
      [0, 0],
      [7, 0],
      [0, 7],
      [7, 7],
    ].map(([x, y]) => ctx.getImageData(x, y, 1, 1).data);
    return corners.filter(isCutoutPixel).length >= 3 ? "contain" : "cover";
  } catch {
    return /\.(png|svg|gif)(\?|$)/i.test(img.currentSrc || img.src) ? "contain" : "cover";
  }
}

/**
 * Vignette d'un produit. `fit="auto"` (cartes de la boutique) : détourage en entier, photo en plein cadre ;
 * par défaut l'image est toujours affichée en entier (détail, commande express). `width` : largeur servie par
 * Cloudinary (environ 2× la taille affichée).
 */
export const ProductThumb: React.FC<{
  product: ProductDTO;
  className?: string;
  fit?: "contain" | "auto";
  width?: number;
}> = ({ product, className = "", fit = "contain", width = 640 }) => {
  const src = cloudinaryImage(productImage(product), width);
  const [detected, setDetected] = useState<"contain" | "cover" | null>(null);
  const fitClass = fit !== "auto" ? "object-contain" : detected === "cover" ? "object-cover" : "object-contain p-3";
  return src ? (
    <img
      src={src}
      alt={product.name}
      loading="lazy"
      referrerPolicy="no-referrer"
      onLoad={fit === "auto" ? (e) => setDetected(detectFit(e.currentTarget)) : undefined}
      className={`${fitClass} ${className}`}
    />
  ) : (
    <span className={`flex items-center justify-center text-ink-300 ${className}`} aria-hidden="true">
      <Package className="h-1/3 w-1/3" />
    </span>
  );
};
