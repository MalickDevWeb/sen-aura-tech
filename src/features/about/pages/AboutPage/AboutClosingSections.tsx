import React from "react";
import { ArrowRight, FileText, Users } from "lucide-react";
import { Button, IconTile, Reveal, RevealItem, SectionHeading, cardClass } from "@/shared/ui";
import { SECTION_ICONS } from "@/shared/layouts/public/site-nav";
import { PartnersCofounders } from "@/features/partners";
import { HORIZONS, PROGRAMS, PROJECT_STEPS, VALUES } from "./content-engagements";

interface AboutClosingSectionsProps {
  navigate: (tab: string) => void;
  openQuote: () => void;
}

/** Valeurs, équipe, ambitions, programmes et appel « Vous avez un projet ? ». */
export const AboutClosingSections: React.FC<AboutClosingSectionsProps> = ({ navigate, openQuote }) => (
  <>
    {/* Valeurs */}
    <section aria-labelledby="about-values">
      <Reveal>
        <SectionHeading
          title={<span id="about-values">Nos valeurs</span>}
          subtitle="Ce qui guide notre travail au quotidien."
        />
      </Reveal>
      <ul className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {VALUES.map(({ title, text, Icon }, i) => (
          <RevealItem key={title} index={i} className={`${cardClass} flex flex-col items-center p-5 text-center`}>
            <IconTile icon={Icon} />
            <p className="mt-3 text-[15.5px] font-bold text-navy-900">{title}</p>
            <p className="mt-1 text-[13px] text-ink-600">{text}</p>
          </RevealItem>
        ))}
      </ul>
    </section>

    {/* Équipe */}
    <PartnersCofounders />

    {/* Ambitions */}
    <section aria-labelledby="about-horizons">
      <Reveal>
        <SectionHeading
          title={<span id="about-horizons">Nos ambitions en trois horizons</span>}
          subtitle="Chaque étape s'appuie sur la précédente : un réseau qui fonctionne avant de nouvelles régions."
        />
      </Reveal>
      <ol className="mt-8 grid gap-4 md:grid-cols-3">
        {HORIZONS.map(({ n, title, text, Icon }, i) => (
          <RevealItem key={n} index={i} className={`${cardClass} relative p-6`}>
            <span
              className="absolute right-5 top-4 font-display text-[30px] font-extrabold leading-none text-navy-100"
              aria-hidden="true"
            >
              {n}
            </span>
            <IconTile icon={Icon} tone={i === 0 ? "strong" : "light"} />
            <p className="mt-4 text-[17px] font-bold text-navy-900">
              <span className="sr-only">Horizon {i + 1} : </span>
              {title}
            </p>
            <p className="mt-1.5 text-[14px] leading-relaxed text-ink-600">{text}</p>
          </RevealItem>
        ))}
      </ol>
    </section>

    {/* Programmes */}
    <section aria-labelledby="about-programs">
      <Reveal>
        <SectionHeading
          title={<span id="about-programs">Nos programmes</span>}
          subtitle="Trois façons de rejoindre l'aventure SEN AURA TECH."
        />
      </Reveal>
      <ul className="mt-8 grid gap-4 md:grid-cols-3">
        {PROGRAMS.map((p, i) => (
          <RevealItem key={p.tab} index={i}>
            <button
              type="button"
              onClick={() => navigate(p.tab)}
              className={`${cardClass} group block h-full w-full p-6 text-left transition-all duration-300 hover:-translate-y-1 hover:border-gold-300 hover:shadow-raised`}
            >
              {SECTION_ICONS[p.tab] && <IconTile icon={SECTION_ICONS[p.tab]} />}
              <span className="mt-4 block text-[16px] font-bold text-navy-900">{p.title}</span>
              <span className="mt-1 block text-[14px] text-ink-600">{p.text}</span>
              <span className="mt-3 inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-gold-700">
                Découvrir{" "}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </span>
            </button>
          </RevealItem>
        ))}
      </ul>
    </section>

    {/* Vous avez un projet ? */}
    <section aria-labelledby="about-project" className="rounded-[24px] bg-navy-900 px-6 py-10 sm:px-10 lg:px-14">
      <Reveal>
        <h2
          id="about-project"
          className="text-center font-display text-[26px] font-extrabold text-on-strong lg:text-[32px]"
        >
          Vous avez un <span className="text-gold-500">projet</span> ?
        </h2>
        <p className="mt-2 text-center text-[15px] text-on-strong/75">Quatre étapes, un seul interlocuteur.</p>
      </Reveal>
      <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {PROJECT_STEPS.map(({ title, Icon }, i) => (
          <RevealItem
            key={title}
            index={i}
            className="flex items-center gap-3 rounded-2xl bg-white/5 p-4 ring-1 ring-white/10"
          >
            <span className="font-display text-[26px] font-extrabold text-gold-500">
              {String(i + 1).padStart(2, "0")}
            </span>
            <Icon className="h-5 w-5 shrink-0 text-on-strong/70" strokeWidth={1.8} aria-hidden="true" />
            <span className="text-[14.5px] font-semibold text-on-strong">{title}</span>
          </RevealItem>
        ))}
      </ol>
      <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
        <Button variant="secondary" size="lg" icon={<FileText className="h-5 w-5" />} onClick={() => openQuote()}>
          Demander un devis
        </Button>
        <button
          type="button"
          onClick={() => navigate("contact")}
          className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-on-strong/40 px-6 text-[15px] font-semibold text-on-strong transition-colors hover:bg-on-strong/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500"
        >
          <Users className="h-5 w-5" aria-hidden="true" /> Nous contacter
        </button>
      </div>
    </section>
  </>
);
