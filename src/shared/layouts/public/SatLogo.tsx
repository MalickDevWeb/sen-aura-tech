import React from "react";
import Image from "next/image";

/**
 * Logo officiel SEN AURA TECH — fichiers extraits du logo fourni (public/brand).
 * Un seul composant pour tout le site : ne jamais retaper « SEN AURA TECH » en texte.
 *
 * tone :
 *  - "auto"  (défaut) : version marine en thème clair, version claire en thème sombre ;
 *  - "light" : toujours la version claire (fonds marine : pied de page, barre latérale, volet de connexion) ;
 *  - "dark"  : toujours la version marine (documents imprimés, fonds blancs forcés).
 */
type Tone = "auto" | "light" | "dark";

const FILES = {
  horizontal: { dark: "/brand/logo-horizontal.png", light: "/brand/logo-horizontal-light.png", w: 1311, h: 170 },
  stacked: { dark: "/brand/logo-stacked.png", light: "/brand/logo-stacked-light.png", w: 938, h: 635 },
  mark: { dark: "/brand/logo-mark.png", light: "/brand/logo-mark-light.png", w: 500, h: 390 },
} as const;

interface LogoImageProps {
  variant: keyof typeof FILES;
  tone?: Tone;
  className?: string;
  priority?: boolean;
  alt?: string;
}

const LogoImage: React.FC<LogoImageProps> = ({ variant, tone = "auto", className = "h-9 w-auto", priority, alt = "SEN AURA TECH" }) => {
  const f = FILES[variant];
  if (tone !== "auto") {
    return <Image src={tone === "light" ? f.light : f.dark} alt={alt} width={f.w} height={f.h} priority={priority} className={className} />;
  }
  return (
    <>
      <Image src={f.dark} alt={alt} width={f.w} height={f.h} priority={priority} className={`${className} dark:hidden`} />
      <Image src={f.light} alt={alt} width={f.w} height={f.h} priority={priority} className={`${className} hidden dark:block`} />
    </>
  );
};

/** Symbole « A » seul (petits formats, icône). */
export const SatLogoMark: React.FC<{ className?: string; priority?: boolean; tone?: Tone }> = ({ className = "h-10 w-auto", priority, tone }) => (
  <LogoImage variant="mark" tone={tone} className={className} priority={priority} alt="" />
);

/** Logo horizontal : symbole + « SEN AURA TECH » + devise (en-tête, pied de page, barres latérales). */
export const SatLogo: React.FC<{ className?: string; priority?: boolean; tone?: Tone; size?: "sm" | "md"; withTagline?: boolean }> = ({
  className,
  priority,
  tone,
  size = "md",
}) => (
  <LogoImage variant="horizontal" tone={tone} priority={priority} className={className ?? (size === "sm" ? "h-7 w-auto sm:h-8" : "h-8 w-auto sm:h-10")} />
);

/** Logo empilé : symbole au-dessus, logotype et devise dessous (connexion, maintenance, documents). */
export const SatLogoStacked: React.FC<{ className?: string; priority?: boolean; tone?: Tone }> = ({ className = "h-24 w-auto", priority, tone }) => (
  <LogoImage variant="stacked" tone={tone} priority={priority} className={className} />
);
