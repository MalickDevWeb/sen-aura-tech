import React from "react";
import { ChevronDown, ShieldCheck } from "lucide-react";
import { SectionHeading, cardClass } from "@/shared/ui";
import { BENEFITS, FAQ } from "./content";

/** Sections « Ce que vous obtenez », protection des prospects et questions fréquentes. */
export const InfoSections: React.FC = () => (
  <>
  {/* Avantages */}
  <section aria-labelledby="amb-benefits">
    <SectionHeading title={<span id="amb-benefits">Ce que vous obtenez</span>} subtitle="Tous les outils pour recommander nos solutions en toute confiance." />
    <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {BENEFITS.map(({ title, text, Icon }) => (
        <li key={title} className={`${cardClass} flex gap-4 p-5`}>
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gold-50 text-gold-600">
            <Icon className="h-5 w-5" aria-hidden="true" />
          </span>
          <span>
            <span className="block text-[15.5px] font-bold text-navy-900">{title}</span>
            <span className="mt-1 block text-[13.5px] leading-relaxed text-ink-600">{text}</span>
          </span>
        </li>
      ))}
    </ul>
  </section>

  {/* Règle du premier déclarant */}
  <div className="flex flex-col gap-5 rounded-[20px] border border-navy-100 bg-navy-50 p-6 sm:flex-row sm:items-center lg:p-8">
    <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-navy-900 text-gold-500">
      <ShieldCheck className="h-7 w-7" aria-hidden="true" />
    </span>
    <div className="flex-1">
      <h2 className="text-[18px] font-bold text-navy-900">Vos prospects sont protégés</h2>
      <p className="mt-1 text-[14.5px] leading-relaxed text-ink-700">
        Chaque prospect déclaré reçoit un code unique horodaté. Il reste attribué au premier ambassadeur qui l'a enregistré : déclarez-le avant toute démarche commerciale.
      </p>
    </div>
  </div>

  {/* FAQ */}
  <section aria-labelledby="amb-faq" className="mx-auto max-w-3xl">
    <SectionHeading title={<span id="amb-faq">Questions fréquentes</span>} />
    <div className="mt-8 space-y-3">
      {FAQ.map(({ q, a }) => (
        <details key={q} className={`${cardClass} group px-5 py-4`}>
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[15px] font-semibold text-navy-900 [&::-webkit-details-marker]:hidden">
            {q}
            <ChevronDown className="h-5 w-5 shrink-0 text-gold-600 transition-transform group-open:rotate-180" aria-hidden="true" />
          </summary>
          <p className="mt-3 text-[14px] leading-relaxed text-ink-600">{a}</p>
        </details>
      ))}
    </div>
  </section>
  </>
);
