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

/** Bannière de page : marine profond, photo à droite, titre blanc, fil d'Ariane. */
export const PageHero: React.FC<PageHeroProps> = (props) =>
  props.banner ? <BannerHero {...props} banner={props.banner} /> : <PhotoHero {...props} />;

/** Fondu de la bannière sur ses deux côtés, vers le marine du bandeau. */
const SIDE_FADE = "linear-gradient(to right, transparent 0%, #000 16%, #000 97%, transparent 100%)";

/**
 * Variante « bannière illustrée », à la taille du bandeau standard.
 * Ordinateur : titre, sous-titre, actions et fil d'Ariane à gauche ; la bannière entière à droite (ni rognée ni
 * déformée). Mobile : la bannière en pleine largeur, puis les actions et le fil d'Ariane (le titre reste pour Google
 * et les lecteurs d'écran, l'image le porte déjà).
 */
const BannerHero: React.FC<PageHeroProps & { banner: HeroBanner }> = ({
  title,
  subtitle,
  banner,
  breadcrumb,
  onNavigate,
  children,
}) => (
  <section className="relative overflow-hidden bg-navy-900">
    <div className="lg:hidden">
      <BannerImage banner={banner} />
    </div>
    <div className="absolute inset-y-0 right-0 hidden w-[60%] items-center justify-end py-6 lg:flex">
      <Image
        src={banner.src}
        alt={banner.alt}
        width={banner.width ?? 1672}
        height={banner.height ?? 941}
        priority
        sizes="(min-width: 1024px) 60vw, 100vw"
        className="h-auto max-h-full w-auto max-w-full"
        style={{ maskImage: SIDE_FADE, WebkitMaskImage: SIDE_FADE }}
      />
    </div>
    <Container className="relative py-5 sm:py-7 lg:py-20">
      <div className="lg:max-w-[38%]">
        <h1 className="sr-only lg:not-sr-only lg:block font-display lg:text-[40px] font-extrabold leading-[1.1] tracking-[-0.01em] text-on-strong">
          {title}
        </h1>
        {subtitle && (
          <p className="sr-only lg:not-sr-only lg:mt-3 lg:block text-[16px] leading-relaxed text-on-strong/85">
            {subtitle}
          </p>
        )}
        {children && <div className="lg:mt-6">{children}</div>}
        {breadcrumb && breadcrumb.length > 0 && (
          <HeroBreadcrumb items={breadcrumb} onNavigate={onNavigate} className={children ? "mt-5" : "lg:mt-6"} />
        )}
      </div>
    </Container>
  </section>
);

const PhotoHero: React.FC<PageHeroProps> = ({
  title,
  subtitle,
  image,
  imageAlt = "",
  breadcrumb,
  onNavigate,
  children,
}) => (
  <section className="relative overflow-hidden bg-navy-900">
    {image && (
      <div className="absolute inset-y-0 right-0 w-full sm:w-[62%]">
        <Image
          src={image}
          alt={imageAlt}
          fill
          priority
          sizes="(min-width: 640px) 62vw, 100vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-navy-900 via-navy-900/75 to-navy-900/10" />
        <div className="absolute inset-0 bg-navy-900/40 sm:hidden" />
      </div>
    )}
    <span
      aria-hidden="true"
      className="absolute -right-10 -top-10 hidden h-56 w-6 rotate-[35deg] bg-gold-500/90 sm:block"
    />

    <Container className="relative py-8 sm:py-16 lg:py-20">
      <div className="max-w-[580px]">
        <h1 className="font-display text-[30px] sm:text-[38px] lg:text-[44px] font-extrabold leading-[1.1] tracking-[-0.01em] text-on-strong">
          {title}
        </h1>
        {subtitle && <p className="mt-3 text-[15.5px] sm:text-[17px] leading-relaxed text-on-strong/85">{subtitle}</p>}
        {children && <div className="mt-6">{children}</div>}
        {breadcrumb && breadcrumb.length > 0 && <HeroBreadcrumb items={breadcrumb} onNavigate={onNavigate} />}
      </div>
    </Container>
  </section>
);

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
