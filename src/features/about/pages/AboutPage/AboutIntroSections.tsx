import React from "react";
import { ArrowRight, Rocket } from "lucide-react";
import { IconTile, Reveal, RevealItem, SectionHeading, cardClass } from "@/shared/ui";
import { SECTION_ICONS } from "@/shared/layouts/public/site-nav";
import { ACTIVITIES, APPROACH, KEY_FACTS, MISSION_VISION } from "./content";

/** Qui sommes-nous, mission & vision, positionnement et approche. */
export const AboutIntroSections: React.FC<{ navigate: (tab: string) => void }> = ({ navigate }) => (
  <>
    {/* Qui sommes-nous */}
    <section
      aria-labelledby="about-who"
      className="grid items-center gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]"
    >
      <Reveal>
        <p className="text-[12.5px] font-bold uppercase tracking-eyebrow text-gold-700">Qui sommes-nous ?</p>
        <h2
          id="about-who"
          className="mt-2 font-display text-[26px] font-extrabold leading-tight text-navy-900 lg:text-[32px]"
        >
          Une technologie pensée pour résoudre de vrais problèmes.
        </h2>
        <p className="mt-4 text-[15.5px] leading-relaxed text-ink-700">
          SEN AURA TECH accompagne les entreprises, les institutions et les particuliers dans leur transformation
          numérique. Nous réunissons sur une seule plateforme ce qui est habituellement dispersé : la réalisation de
          projets, l'équipement, la formation et la mise en relation avec des professionnels vérifiés.
        </p>
      </Reveal>
      <ul className="grid grid-cols-3 gap-3">
        {KEY_FACTS.map((f, i) => (
          <RevealItem key={f.label} index={i} className={`${cardClass} p-4 text-center sm:p-5`}>
            <p className="font-display text-[30px] font-extrabold leading-none text-navy-900 sm:text-[36px]">
              {f.value}
            </p>
            <p className="mt-2 text-[12.5px] leading-snug text-ink-600 sm:text-[13.5px]">{f.label}</p>
          </RevealItem>
        ))}
      </ul>
    </section>

    {/* Mission & vision */}
    <ul className="grid gap-5 md:grid-cols-2">
      {MISSION_VISION.map(({ title, text, Icon }, i) => (
        <RevealItem key={title} index={i} className={`${cardClass} flex gap-4 p-6`}>
          <IconTile icon={Icon} tone="strong" />
          <span>
            <span className="block text-[18px] font-bold text-navy-900">{title}</span>
            <span className="mt-1 block text-[14.5px] leading-relaxed text-ink-600">{text}</span>
          </span>
        </RevealItem>
      ))}
    </ul>

    {/* Positionnement : deux activités */}
    <section aria-labelledby="about-activities">
      <Reveal>
        <SectionHeading
          title={<span id="about-activities">Plus qu'un prestataire : une plateforme</span>}
          subtitle="Deux activités qui se nourrissent l'une l'autre."
        />
      </Reveal>
      <ul className="mt-8 grid gap-5 md:grid-cols-2">
        {ACTIVITIES.map((a, i) => (
          <RevealItem key={a.n} index={i}>
            <button
              type="button"
              onClick={() => navigate(a.tab)}
              className={`${cardClass} group relative flex h-full w-full flex-col overflow-hidden p-6 text-left transition-all duration-300 hover:-translate-y-1 hover:border-gold-300 hover:shadow-raised lg:p-8`}
            >
              <span className="flex items-center gap-3">
                <IconTile icon={SECTION_ICONS[a.tab] || Rocket} />
                <span className="font-display text-[34px] font-extrabold leading-none text-navy-100">{a.n}</span>
              </span>
              <span className="mt-4 text-[19px] font-bold text-navy-900">{a.title}</span>
              <span className="mt-2 text-[14.5px] leading-relaxed text-ink-600">{a.text}</span>
              <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-[14px] font-semibold text-gold-700">
                {a.cta}{" "}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </span>
            </button>
          </RevealItem>
        ))}
      </ul>
    </section>

    {/* Approche */}
    <section aria-labelledby="about-approach">
      <Reveal>
        <SectionHeading
          title={<span id="about-approach">Notre approche : du besoin à l'impact</span>}
          subtitle="Une méthode simple, appliquée à chaque projet."
        />
      </Reveal>
      <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {APPROACH.map(({ title, text, Icon }, i) => (
          <RevealItem key={title} index={i} className={`${cardClass} relative flex gap-4 p-5`}>
            <IconTile icon={Icon} />
            <span>
              <span className="block text-[12px] font-bold text-gold-700">Étape {String(i + 1).padStart(2, "0")}</span>
              <span className="block text-[16px] font-bold text-navy-900">{title}</span>
              <span className="mt-0.5 block text-[14px] leading-relaxed text-ink-600">{text}</span>
            </span>
          </RevealItem>
        ))}
      </ol>
    </section>
  </>
);
