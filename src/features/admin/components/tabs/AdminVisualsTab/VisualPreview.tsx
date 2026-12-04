/** Aperçu d'un visuel au format de son emplacement (16:9 ou 3:1) ; un GIF reste animé. */
import React from "react";
import Image from "next/image";

export const VisualPreview: React.FC<{ src: string; ratio: "16:9" | "3:1"; alt?: string; className?: string }> = ({
  src,
  ratio,
  alt = "",
  className = "",
}) => (
  <div
    className={`relative w-full overflow-hidden bg-ink-100 ${ratio === "3:1" ? "aspect-[3/1]" : "aspect-video"} ${className}`}
  >
    {src && (
      <Image src={src} alt={alt} fill unoptimized sizes="(min-width: 1024px) 400px, 100vw" className="object-cover" />
    )}
  </div>
);
