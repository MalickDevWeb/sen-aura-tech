import React from "react";
import Image from "next/image";
import { ArrowRight, LayoutGrid, Rocket, Star, Users } from "lucide-react";
import { ICON_STROKE } from "@/shared/ui/IconTile";

export interface HeroStat {
  value: string;
  label: string;
  icon: "rocket" | "users" | "handshake" | "star";
}

// « Pôles d'expertise » : même icône que la rubrique « Nos services » (SECTION_ICONS.services)
const STAT_ICONS = { rocket: Rocket, users: Users, handshake: LayoutGrid, star: Star };

interface HomeHeroProps {
  titleLine: string;
  subtitle: string;
  stats: HeroStat[];
  onDiscoverServices: () => void;
  onContact: () => void;
  /** Libellé du second bouton : il doit dire ce qu'il ouvre (devis ou page Contact) */
  contactLabel?: string;
  /** Photo choisie dans l'administration (Pilotage du site) ; vide = photo de Dakar par défaut */
  imageUrl?: string;
}

// Mobile : photo en fond du bandeau marine (maquettes) ; bureau : bannière pleine largeur calée à droite (inchangé)
const HERO_IMG_CLASS = "h-full w-full object-cover object-[86%_45%] lg:object-[right_center]";

export const HomeHero: React.FC<HomeHeroProps> = ({
  titleLine,
  subtitle,
  stats,
  onDiscoverServices,
  onContact,
  contactLabel = "Nous contacter",
  imageUrl,
}) => (
  <section className="relative mx-4 mt-3 overflow-hidden rounded-[24px] bg-navy-900 shadow-raised sm:mx-6 lg:mx-0 lg:mt-0 lg:rounded-none lg:bg-white lg:shadow-none">
    {/* Visuel (Dakar — Monument de la Renaissance). La photo est une bannière complète :
        zone blanche à gauche (texte) et monument à droite. Bureau : pleine largeur, calée à droite.
        Mobile : sous le texte, cadrée sur le monument. */}
    <div className="pointer-events-none absolute inset-0">
      {imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- photo choisie dans l'administration (Cloudinary)
        <img src={imageUrl} alt="" className={HERO_IMG_CLASS} />
      ) : (
        <Image
          src="/images/hero-dakar.webp"
          alt="Dakar, Monument de la Renaissance africaine"
          width={1715}
          height={917}
          priority
          // Bandeau affiché seulement sur ordinateur : sous 1024 px, la plus petite version (presque rien à charger)
          sizes="(min-width: 1024px) 100vw, 1px"
          className={HERO_IMG_CLASS}
        />
      )}
      {/* Mobile : voile marine sur toute la photo, le texte blanc reste lisible */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-navy-950/95 via-navy-950/90 to-navy-950/70 lg:hidden"
      />
      {/* Mode sombre : la photo a une zone blanche à gauche → voile marine pour garder le texte lisible */}
      <div
        aria-hidden="true"
        className="absolute inset-0 hidden lg:dark:block lg:bg-gradient-to-r lg:from-navy-950 lg:via-navy-950/80 lg:to-transparent"
      />
    </div>

    <div className="relative mx-auto w-full max-w-[1240px] px-5 pb-7 pt-8 sm:px-8 sm:pt-12 lg:py-[72px]">
      <div className="lg:max-w-[560px]">
        <h1 className="font-display text-[27px] sm:text-[38px] lg:text-[48px] font-extrabold leading-[1.15] lg:leading-[1.12] tracking-[-0.01em] text-on-strong [text-shadow:0_2px_10px_rgba(0,0,0,0.45)] lg:text-navy-900 lg:[text-shadow:none]">
          {titleLine}{" "}
          <span className="whitespace-nowrap text-gold-400 lg:text-navy-900">
            SEN <span className="text-gold-400 lg:text-gold-500">AURA</span> TECH
          </span>
        </h1>

        <p className="mt-3 lg:mt-5 max-w-[420px] text-[14.5px] sm:text-[17px] lg:text-[21px] font-medium leading-snug text-on-strong [text-shadow:0_1px_8px_rgba(0,0,0,0.5)] lg:text-navy-900/80 lg:[text-shadow:none]">
          {subtitle}
        </p>

        <div className="mt-5 lg:mt-8 flex flex-row gap-3 sm:gap-4">
          <button
            type="button"
            onClick={onDiscoverServices}
            className="inline-flex h-11 items-center justify-center gap-2.5 whitespace-nowrap rounded-full bg-gold-500 px-6 text-[14.5px] font-semibold text-navy-950 transition-colors hover:bg-gold-400 lg:h-12 lg:bg-navy-900 lg:px-7 lg:text-[15px] lg:text-on-strong lg:hover:bg-navy-800"
          >
            Découvrir nos services <ArrowRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onContact}
            className="hidden lg:inline-flex h-12 items-center justify-center rounded-full border-2 border-navy-900 bg-white px-8 text-[15px] font-semibold text-navy-900 transition-colors hover:bg-ink-100"
          >
            {contactLabel}
          </button>
        </div>

        {/* Chiffres clés */}
        <ul className="mt-12 hidden lg:flex items-center">
          {stats.map((s, i) => {
            const Icon = STAT_ICONS[s.icon];
            return (
              <li
                key={s.label}
                className={`flex items-center gap-2.5 whitespace-nowrap ${i > 0 ? "ml-4 border-l border-ink-200 pl-4" : ""}`}
              >
                <Icon className="h-6 w-6 shrink-0 text-navy-900" strokeWidth={ICON_STROKE} aria-hidden="true" />
                <span className="leading-tight">
                  <span className="block text-[19px] font-extrabold text-navy-900">{s.value}</span>
                  <span className="block text-[12px] text-ink-600">{s.label}</span>
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  </section>
);
