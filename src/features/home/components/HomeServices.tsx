import React from "react";
import { ArrowRight, Check } from "lucide-react";
import { SERVICE_VISUALS, useOpenServiceLinks } from "@/shared/layouts/public/site-nav";
import { IconTile, Reveal, RevealItem, SectionHeading, cardClass } from "@/shared/ui";
import { SiteVisualImage } from "@/shared/components/SiteVisualImage";
import { SERVICE_DETAILS } from "../content";
import { useHomeSection } from "../useHomeSection";

/**
 * Les 6 pôles : icône et libellé viennent de SERVICE_LINKS (source unique, mêmes icônes que le menu et les pages),
 * description et avantages de ../content.
 */
export const HomeServices: React.FC<{ onNavigate: (tab: string) => void }> = ({ onNavigate }) => {
  const services = useOpenServiceLinks();
  const sec = useHomeSection("services");
  if (!sec.enabled || services.length === 0) return null;
  return (
    <section
      id="services"
      aria-labelledby="home-services-title"
      className="mx-auto hidden max-w-[1240px] scroll-mt-24 px-5 pt-12 sm:px-8 lg:block lg:pt-16"
    >
      <Reveal>
        <SectionHeading
          title={
            <span id="home-services-title">
              {sec.title || (services.length === 6 ? "Nos 6 pôles d'expertise" : "Nos pôles d'expertise")}
            </span>
          }
          subtitle={
            sec.subtitle ||
            "Projet numérique, installation technique, conseil, formation, professionnels et matériel : tout au même endroit."
          }
        />
      </Reveal>

      <ul className="mt-8 grid auto-rows-fr gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
        {services.map((s, i) => {
          const detail = SERVICE_DETAILS[s.tab];
          return (
            <RevealItem key={s.tab} index={i}>
              <button
                type="button"
                onClick={() => onNavigate(s.tab)}
                className={`${cardClass} group relative flex h-full w-full flex-col overflow-hidden text-left transition-all duration-300 hover:-translate-y-1 hover:border-gold-300 hover:shadow-raised`}
              >
                {SERVICE_VISUALS[s.tab] && (
                  <span className="relative block aspect-[16/9] w-full overflow-hidden">
                    <SiteVisualImage
                      slot={`services.carte.${s.tab}`}
                      fallback={SERVICE_VISUALS[s.tab]}
                      unoptimized
                      sizes="(min-width: 1024px) 380px, 50vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none"
                    />
                  </span>
                )}
                <span className="flex flex-1 flex-col p-5 sm:p-6">
                  <span className="flex items-center gap-3">
                    {s.icon && <IconTile icon={s.icon} />}
                    <span className="text-[17px] font-bold leading-snug text-navy-900">{s.label}</span>
                  </span>
                  {detail && (
                    <>
                      <span className="mt-3 block text-[14px] leading-relaxed text-ink-600">{detail.text}</span>
                      <ul className="mt-3 space-y-1.5">
                        {detail.benefits.map((b) => (
                          <li key={b} className="flex items-center gap-2 text-[13.5px] font-medium text-navy-900">
                            <Check className="h-4 w-4 shrink-0 text-gold-600" strokeWidth={2.4} aria-hidden="true" />{" "}
                            {b}
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                  <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-[13.5px] font-semibold text-gold-700">
                    Découvrir{" "}
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                  </span>
                </span>
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-1 origin-left scale-x-0 bg-gold-500 transition-transform duration-500 group-hover:scale-x-100 motion-reduce:transition-none"
                />
              </button>
            </RevealItem>
          );
        })}
      </ul>
    </section>
  );
};
