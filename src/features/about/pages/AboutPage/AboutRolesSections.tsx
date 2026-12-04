import React from "react";
import { ArrowRight } from "lucide-react";
import { IconTile, Reveal, RevealItem, SectionHeading, cardClass } from "@/shared/ui";
import { ROLES } from "./content";
import { IMPACT, TRUST } from "./content-engagements";

/** Nos quatre rôles, la confiance comme fondation, notre impact. */
export const AboutRolesSections: React.FC<{ navigate: (tab: string) => void }> = ({ navigate }) => (
  <>
    {/* Quatre rôles */}
    <section aria-labelledby="about-roles">
      <Reveal>
        <SectionHeading
          title={<span id="about-roles">Quatre rôles, une seule plateforme</span>}
          subtitle="Les services créent la demande, l'Academy forme ceux qui y répondent, la place de marché les relie, la confiance sécurise le tout."
        />
      </Reveal>
      <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {ROLES.map(({ title, text, cta, tab, Icon }, i) => (
          <RevealItem key={title} index={i}>
            <button
              type="button"
              onClick={() => navigate(tab)}
              className={`${cardClass} group flex h-full w-full flex-col p-5 text-left transition-all duration-300 hover:-translate-y-1 hover:border-gold-300 hover:shadow-raised`}
            >
              <IconTile icon={Icon} tone="strong" />
              <span className="mt-4 text-[17px] font-bold text-navy-900">{title}</span>
              <span className="mt-1.5 text-[14px] leading-relaxed text-ink-600">{text}</span>
              <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-[13.5px] font-semibold text-gold-700">
                {cta}{" "}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </span>
            </button>
          </RevealItem>
        ))}
      </ul>
    </section>

    {/* Confiance */}
    <section aria-labelledby="about-trust">
      <Reveal>
        <SectionHeading
          title={<span id="about-trust">La confiance comme fondation</span>}
          subtitle="Notre vrai produit : tout ce qui se passe sur la plateforme laisse une preuve que chacun peut vérifier."
        />
      </Reveal>
      <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {TRUST.map(({ title, text, Icon }, i) => (
          <RevealItem key={title} index={i} className={`${cardClass} p-5`}>
            <IconTile icon={Icon} />
            <p className="mt-3 text-[15.5px] font-bold text-navy-900">{title}</p>
            <p className="mt-1 text-[13.5px] leading-relaxed text-ink-600">{text}</p>
          </RevealItem>
        ))}
      </ul>
    </section>

    {/* Impact */}
    <section aria-labelledby="about-impact">
      <Reveal>
        <SectionHeading
          title={<span id="about-impact">Notre impact, au-delà de nos clients</span>}
          subtitle="Notre réussite se mesure aussi à ce que gagnent les autres."
        />
      </Reveal>
      <ul className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-5">
        {IMPACT.map(({ title, text, Icon }, i) => (
          <RevealItem key={title} index={i} className={`${cardClass} flex flex-col items-center p-5 text-center`}>
            <IconTile icon={Icon} />
            <p className="mt-3 text-[15.5px] font-bold text-navy-900">{title}</p>
            <p className="mt-1 text-[13px] leading-relaxed text-ink-600">{text}</p>
          </RevealItem>
        ))}
      </ul>
    </section>
  </>
);
