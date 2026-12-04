/**
 * Pièces de la bannière de page : fil d'Ariane et image de bannière illustrée (visuel 16:9 qui porte déjà
 * son propre texte : titre, logo, liste des offres).
 */
import React from "react";
import Image from "next/image";
import { ChevronRight } from "lucide-react";

export interface Crumb {
  label: string;
  tab?: string;
}

/** Visuel de bannière fourni par la marque. */
export interface HeroBanner {
  src: string;
  /** Texte de l'image, lu par les lecteurs d'écran et Google (l'image porte le texte). */
  alt: string;
  /** Taille réelle du visuel, pour réserver la place sans saut de page (par défaut 1672 × 941, format 16:9). */
  width?: number;
  height?: number;
  /** Visuel servi tel quel (image distante, GIF animé) */
  unoptimized?: boolean;
}

/** Fil d'Ariane blanc, sur fond marine. */
export const HeroBreadcrumb: React.FC<{
  items: Crumb[];
  onNavigate?: (tab: string) => void;
  className?: string;
  /** Sur fond clair (bandeau blanc) plutôt que marine */
  light?: boolean;
}> = ({ items, onNavigate, className = "mt-6", light }) => (
  <nav
    aria-label="Fil d'Ariane"
    className={`flex flex-wrap items-center gap-1 text-[12.5px] ${light ? "text-ink-600" : "text-on-strong/70"} ${className}`}
  >
    {items.map((c, i) => (
      <React.Fragment key={c.label}>
        {i > 0 && <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />}
        {c.tab && onNavigate ? (
          <button
            type="button"
            onClick={() => onNavigate(c.tab!)}
            className={light ? "hover:text-navy-900" : "hover:text-on-strong"}
          >
            {c.label}
          </button>
        ) : (
          <span className={`font-semibold ${light ? "text-navy-900" : "text-on-strong"}`} aria-current="page">
            {c.label}
          </span>
        )}
      </React.Fragment>
    ))}
  </nav>
);

/**
 * Bannière pleine largeur : l'image s'affiche en entier, sans déformation ni rognage ;
 * sa hauteur suit la largeur de l'écran.
 */
export const BannerImage: React.FC<{ banner: HeroBanner }> = ({ banner }) => (
  <Image
    src={banner.src}
    alt={banner.alt}
    width={banner.width ?? 1672}
    height={banner.height ?? 941}
    priority
    unoptimized={banner.unoptimized}
    sizes="100vw"
    className="block h-auto w-full"
  />
);
