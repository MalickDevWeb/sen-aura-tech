/**
 * Bandeau clair de « Rejoindre » (maquette) : fil d'Ariane, titre, accroche manuscrite, boutons ; photo de l'équipe à
 * droite, fondue dans le fond sur ordinateur, en tête sur mobile.
 */
import React from "react";
import { Briefcase, FileUser } from "lucide-react";
import { Button, Container, HeroBreadcrumb, buttonClass } from "@/shared/ui";
import { SiteVisualImage } from "@/shared/components/SiteVisualImage";

const PHOTO_FADE = "linear-gradient(to right, transparent 0%, #000 22%)";

export const JoinHero: React.FC<{ onNavigate: (tab: string) => void; onSpontaneous: () => void }> = ({
  onNavigate,
  onSpontaneous,
}) => (
  <section className="relative overflow-hidden border-b border-ink-100 bg-gradient-to-br from-white via-navy-50 to-gold-50">
    <div className="relative aspect-[16/9] w-full lg:absolute lg:inset-y-0 lg:right-0 lg:aspect-auto lg:w-[55%]">
      <SiteVisualImage
        slot="rejoindre.hero"
        alt="L'équipe SEN AURA TECH, en polos marine, réunie autour d'un projet."
        priority
        sizes="(min-width: 1024px) 55vw, 100vw"
        className="object-cover object-center lg:[mask-image:var(--join-fade)]"
        style={{ "--join-fade": PHOTO_FADE } as React.CSSProperties}
      />
    </div>
    <Container className="relative py-7 sm:py-9 lg:flex lg:min-h-[460px] lg:items-center lg:py-14">
      <div className="lg:max-w-[44%]">
        <HeroBreadcrumb
          light
          className="mb-4"
          items={[{ label: "Accueil", tab: "home" }, { label: "À propos", tab: "a_propos" }, { label: "Rejoindre" }]}
          onNavigate={onNavigate}
        />
        <h1 className="font-display text-[30px] font-extrabold leading-[1.08] tracking-[-0.01em] text-navy-900 sm:text-[38px] lg:text-[44px]">
          Rejoindre <span className="whitespace-nowrap text-gold-600">SEN AURA TECH</span>
        </h1>
        <p className="mt-3 text-[15.5px] leading-relaxed text-ink-700 sm:text-[17px]">
          Emplois, stages, missions freelance et engagements bénévoles publiés par l'équipe.
        </p>
        <p className="mt-4 font-script text-[24px] font-semibold italic leading-tight text-gold-700 sm:text-[28px]">
          Ensemble, bâtissons un avenir digital !
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <a href="#offres" className={buttonClass("primary", "lg")}>
            <Briefcase className="h-5 w-5" aria-hidden="true" /> Voir les offres
          </a>
          <Button variant="outline" size="lg" icon={<FileUser className="h-5 w-5" />} onClick={onSpontaneous}>
            Candidature spontanée
          </Button>
        </div>
      </div>
    </Container>
  </section>
);
