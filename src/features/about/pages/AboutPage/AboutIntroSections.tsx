import React from "react";
import { ArrowRight } from "lucide-react";
import { IconTile, Reveal, RevealItem, SectionHeading, cardClass } from "@/shared/ui";
import { AUDIENCES, KEY_FACTS, MISSION_VISION, PROMISE } from "./content";

/** Qui sommes-nous, ce que nous apportons à chacun, mission et vision. */
export const AboutIntroSections: React.FC = () => (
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
          Plus qu'une entreprise tech : un écosystème d'opportunités et de confiance.
        </h2>
        <p className="mt-4 text-[15.5px] leading-relaxed text-ink-700">{PROMISE}</p>
        <p className="mt-3 text-[15.5px] leading-relaxed text-ink-700">
          La technologie est notre outil, pas notre finalité : chaque personne qui rejoint l'écosystème doit en
          ressortir plus compétente, mieux payée et plus crédible.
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

    {/* Pour qui : besoin → réponse */}
    <section aria-labelledby="about-audiences">
      <Reveal>
        <SectionHeading
          title={<span id="about-audiences">Ce que nous apportons à chacun</span>}
          subtitle="Au Sénégal, le talent et la demande existent : il manquait la confiance et les ponts entre eux."
        />
      </Reveal>
      <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {AUDIENCES.map(({ who, need, answer, Icon }, i) => (
          <RevealItem key={who} index={i} className={`${cardClass} flex flex-col p-5`}>
            <IconTile icon={Icon} />
            <p className="mt-4 text-[16px] font-bold text-navy-900">{who}</p>
            <p className="mt-2 text-[12px] font-bold uppercase tracking-eyebrow text-ink-500">Son besoin</p>
            <p className="text-[14px] leading-relaxed text-ink-600">{need}</p>
            <p className="mt-3 flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-eyebrow text-gold-700">
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" /> Notre réponse
            </p>
            <p className="text-[14px] font-medium leading-relaxed text-navy-900">{answer}</p>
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
  </>
);
