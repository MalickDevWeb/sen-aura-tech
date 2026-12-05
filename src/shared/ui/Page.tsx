/**
 * Briques de mise en page des pages publiques : Container, PageHero, SectionHeading, CtaBand.
 */
import React from "react";
import Image from "next/image";
import { BannerImage, HeroBreadcrumb, type Crumb, type HeroBanner } from "./PageHeroParts";

export { BannerImage, HeroBreadcrumb, type Crumb, type HeroBanner } from "./PageHeroParts";

export const Container: React.FC<{ className?: string; children: React.ReactNode }> = ({
  className = "",
  children,
}) => <div className={`mx-auto w-full max-w-[1240px] px-5 sm:px-8 ${className}`}>{children}</div>;

interface PageHeroProps {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  /** Photo à droite, fondue dans le marine */
  image?: string;
  imageAlt?: string;
  breadcrumb?: Crumb[];
  onNavigate?: (tab: string) => void;
  /** Bouton, barre de recherche… sous le sous-titre */
  children?: React.ReactNode;
  /**
   * Bannière illustrée qui porte déjà son texte : elle remplace le bandeau (photo, titre, sous-titre) :
   * pleine largeur, image entière, sans déformation (la hauteur suit le format du visuel).
   * Le titre et le sous-titre restent dans la page pour Google et les lecteurs d'écran ; boutons et fil
   * d'Ariane passent dans une bande marine sous l'image.
   */
  banner?: HeroBanner;
}

/**
 * Bannière de page, une seule mise en page pour tout le site (celle de l'Academy et de la Boutique) :
 * marine profond ; ordinateur : titre, sous-titre, actions et fil d'Ariane à gauche, visuel à droite fondu sur ses
 * côtés ; mobile : visuel en pleine largeur, puis le texte. Le visuel est la bannière de marque si elle existe,
 * sinon la photo de la page, cadrée au même format (3:1).
 */
export const PageHero: React.FC<PageHeroProps> = (props) => {
  if (props.banner) return <HeroLayout {...props} visual={{ kind: "banner", banner: props.banner }} />;
  if (props.image)
    return <HeroLayout {...props} visual={{ kind: "photo", src: props.image, alt: props.imageAlt ?? "" }} />;
  return <HeroLayout {...props} />;
};

/** Fondu du visuel sur ses deux côtés, vers le marine du bandeau. */
const SIDE_FADE = "linear-gradient(to right, transparent 0%, #000 16%, #000 97%, transparent 100%)";
const FADE_STYLE = { maskImage: SIDE_FADE, WebkitMaskImage: SIDE_FADE };

/**
 * Hauteur du bandeau avec visuel : celle du visuel (57 % de la largeur, à son vrai format) plus ses marges ; texte
 * centré. Le format vient de --hero-ratio (hauteur / largeur), posé sur la section.
 */
const HERO_MIN_HEIGHT = "lg:flex lg:min-h-[calc(57vw*var(--hero-ratio)+3rem)] lg:items-center";
const heroRatio = (v: HeroVisual) =>
  v.kind === "banner" ? (v.banner.height ?? 941) / (v.banner.width ?? 1672) : 1 / 3;

type HeroVisual = { kind: "banner"; banner: HeroBanner } | { kind: "photo"; src: string; alt: string };

/** Photo cadrée au format des bannières (3:1), sans déformation. */
const PhotoFrame: React.FC<{ src: string; alt: string; sizes: string; faded?: boolean }> = ({
  src,
  alt,
  sizes,
  faded,
}) => (
  <div className="relative aspect-[3/1] w-full" style={faded ? FADE_STYLE : undefined}>
    <Image src={src} alt={alt} fill priority sizes={sizes} className="object-cover" />
  </div>
);

const HeroLayout: React.FC<PageHeroProps & { visual?: HeroVisual }> = ({
  title,
  subtitle,
  visual,
  breadcrumb,
  onNavigate,
  children,
}) => {
  // Une bannière de marque porte déjà le titre : sur mobile, il reste pour Google et les lecteurs d'écran.
  const textInImage = visual?.kind === "banner";
  const mobileOnly = textInImage ? "sr-only lg:not-sr-only lg:block" : "";
  return (
    // Sur ordinateur, le visuel occupe la moitié droite sur toute sa largeur (format 3:1) : le bandeau prend sa hauteur.
    <section
      className={`relative overflow-hidden bg-navy-900 ${visual ? HERO_MIN_HEIGHT : ""}`}
      style={visual ? ({ "--hero-ratio": heroRatio(visual) } as React.CSSProperties) : undefined}
    >
      {visual && (
        <div className="lg:hidden">
          {visual.kind === "banner" ? (
            <BannerImage banner={visual.banner} />
          ) : (
            <PhotoFrame src={visual.src} alt={visual.alt} sizes="100vw" />
          )}
        </div>
      )}
      {visual && (
        <div className="absolute inset-y-0 right-0 hidden w-[57%] items-center py-6 lg:flex">
          {visual.kind === "banner" ? (
            <Image
              src={visual.banner.src}
              alt={visual.banner.alt}
              width={visual.banner.width ?? 1672}
              height={visual.banner.height ?? 941}
              priority
              unoptimized={visual.banner.unoptimized}
              sizes="(min-width: 1024px) 57vw, 100vw"
              className="h-auto w-full"
              style={FADE_STYLE}
            />
          ) : (
            <PhotoFrame src={visual.src} alt={visual.alt} sizes="(min-width: 1024px) 57vw, 100vw" faded />
          )}
        </div>
      )}
      <Container className={`relative py-6 sm:py-8 ${visual ? "lg:py-12" : "lg:py-20"}`}>
        <div className={visual ? "lg:max-w-[36%]" : "max-w-[640px]"}>
          <h1
            className={`${mobileOnly} font-display text-[28px] sm:text-[34px] lg:text-[40px] font-extrabold leading-[1.1] tracking-[-0.01em] text-on-strong`}
          >
            {title}
          </h1>
          {subtitle && (
            <p className={`${mobileOnly} mt-3 text-[15px] sm:text-[16px] leading-relaxed text-on-strong/85`}>
              {subtitle}
            </p>
          )}
          {children && <div className={textInImage ? "lg:mt-6" : "mt-5 lg:mt-6"}>{children}</div>}
          {breadcrumb && breadcrumb.length > 0 && (
            <HeroBreadcrumb
              items={breadcrumb}
              onNavigate={onNavigate}
              className={children || !textInImage ? "mt-5" : "lg:mt-6"}
            />
          )}
        </div>
      </Container>
    </section>
  );
};

export const SectionHeading: React.FC<{
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  align?: "center" | "left";
  action?: React.ReactNode;
  className?: string;
}> = ({ title, subtitle, align = "center", action, className = "" }) => (
  <div className={`${align === "center" ? "text-center" : "flex items-end justify-between gap-4"} ${className}`}>
    <div>
      <h2 className="font-display text-[24px] lg:text-[30px] font-extrabold tracking-[-0.01em] text-navy-900">
        {title}
      </h2>
      {subtitle && <p className="mt-1 text-[14.5px] lg:text-[16px] text-navy-900/70">{subtitle}</p>}
    </div>
    {align === "left" && action}
  </div>
);

/** Bandeau marine d'appel à l'action (fin de page). */
export const CtaBand: React.FC<{
  icon?: React.ReactNode;
  title: React.ReactNode;
  text?: React.ReactNode;
  action: React.ReactNode;
  className?: string;
}> = ({ icon, title, text, action, className = "" }) => (
  <div
    className={`flex flex-col items-start gap-4 rounded-[20px] bg-navy-900 px-6 py-6 sm:flex-row sm:items-center lg:px-10 ${className}`}
  >
    {icon && (
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white/10 text-gold-500">
        {icon}
      </span>
    )}
    <div className="flex-1">
      <p className="text-[19px] font-bold text-on-strong">{title}</p>
      {text && <p className="text-[14px] text-on-strong/75">{text}</p>}
    </div>
    {action}
  </div>
);
