/**
 * Briques de mise en page des pages publiques : Container, PageHero, SectionHeading, CtaBand.
 */
import React from "react";
import Image from "next/image";
import { ChevronRight } from "lucide-react";

export const Container: React.FC<{ className?: string; children: React.ReactNode }> = ({
  className = "",
  children,
}) => <div className={`mx-auto w-full max-w-[1240px] px-5 sm:px-8 ${className}`}>{children}</div>;

export interface Crumb {
  label: string;
  tab?: string;
}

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
}

/** Bannière de page : marine profond, photo à droite, titre blanc, fil d'Ariane. */
export const PageHero: React.FC<PageHeroProps> = ({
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
        {breadcrumb && breadcrumb.length > 0 && (
          <nav
            aria-label="Fil d'Ariane"
            className="mt-6 flex flex-wrap items-center gap-1 text-[12.5px] text-on-strong/70"
          >
            {breadcrumb.map((c, i) => (
              <React.Fragment key={c.label}>
                {i > 0 && <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />}
                {c.tab && onNavigate ? (
                  <button type="button" onClick={() => onNavigate(c.tab!)} className="hover:text-on-strong">
                    {c.label}
                  </button>
                ) : (
                  <span className="font-semibold text-on-strong" aria-current="page">
                    {c.label}
                  </span>
                )}
              </React.Fragment>
            ))}
          </nav>
        )}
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
