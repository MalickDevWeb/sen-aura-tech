import React from "react";
import { ChevronDown, Quote } from "lucide-react";
import { useSystemConfig } from "@/config/system-config";
import { useHomeSection } from "../../useHomeSection";
import { IconTile, RevealItem, cardClass } from "@/shared/ui";
import { FAQ, REASONS } from "../../content";
import { Section } from "./Section";

/* ---------------- Pourquoi SEN AURA TECH ? ---------------- */

export const HomeWhy: React.FC = () => {
  const sec = useHomeSection("why");
  if (!sec.enabled) return null;
  return (
    <Section
      id="home-why-title"
      title={
        sec.title || (
          <>
            Pourquoi choisir SEN <span className="text-gold-700">AURA</span> TECH ?
          </>
        )
      }
      subtitle={
        sec.subtitle || "Depuis le Sénégal, pour l'Afrique : des solutions pensées pour les réalités du terrain."
      }
      tinted
    >
      <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {REASONS.map((r, i) => (
          <RevealItem key={r.title} index={i} className="flex flex-col items-center px-2 text-center">
            <IconTile icon={r.icon} size="lg" tone="strong" />
            <p className="mt-4 text-[16.5px] font-bold text-navy-900">{r.title}</p>
            <p className="mt-1.5 text-[14px] leading-relaxed text-ink-600">{r.text}</p>
          </RevealItem>
        ))}
      </ul>
    </Section>
  );
};

/* ---------------- Témoignages (vrais avis saisis dans l'admin) ---------------- */

export const HomeTestimonials: React.FC = () => {
  const t = useSystemConfig().homeShowcase?.testimonials;
  const items = (t?.items ?? []).filter((x) => x.active !== false && x.quote?.trim() && x.name?.trim());
  if (t?.enabled === false || items.length === 0) return null;
  return (
    <Section id="home-testimonials-title" title={t?.title || "Ils nous font confiance"}>
      <ul className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {items.map((x, i) => (
          <RevealItem key={x.id} index={i} className={`${cardClass} flex flex-col p-6`}>
            <Quote className="h-7 w-7 -scale-x-100 fill-gold-500 text-gold-500" aria-hidden="true" />
            <blockquote className="mt-3 flex-1 text-[15px] leading-relaxed text-ink-700">{x.quote}</blockquote>
            <p className="mt-4 flex items-center gap-3">
              {x.avatar ? (
                // eslint-disable-next-line @next/next/no-img-element -- photo saisie dans l'administration
                <img src={x.avatar} alt="" className="h-10 w-10 rounded-full object-cover" />
              ) : (
                <span
                  aria-hidden="true"
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-navy-900 text-[14px] font-bold text-gold-500"
                >
                  {x.name.trim()[0]?.toUpperCase()}
                </span>
              )}
              <span>
                <span className="block text-[14.5px] font-bold text-navy-900">{x.name}</span>
                {x.role && <span className="block text-[13px] text-ink-600">{x.role}</span>}
              </span>
            </p>
          </RevealItem>
        ))}
      </ul>
    </Section>
  );
};

/* ---------------- Questions fréquentes ---------------- */

export const HomeFaq: React.FC = () => {
  const sec = useHomeSection("faq");
  if (!sec.enabled) return null;
  return (
    <Section
      id="home-faq-title"
      title={sec.title || "Questions fréquentes"}
      subtitle={sec.subtitle || "L'essentiel pour bien démarrer."}
    >
      <ul className="mx-auto mt-8 max-w-3xl space-y-3">
        {FAQ.map((f, i) => (
          <RevealItem key={f.q} index={i} distance={16}>
            <details className={`${cardClass} group px-5 py-4 [&_summary::-webkit-details-marker]:hidden`}>
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[15.5px] font-bold text-navy-900">
                {f.q}
                <ChevronDown
                  className="h-5 w-5 shrink-0 text-gold-600 transition-transform group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              <p className="mt-2 text-[14.5px] leading-relaxed text-ink-600">{f.a}</p>
            </details>
          </RevealItem>
        ))}
      </ul>
    </Section>
  );
};
