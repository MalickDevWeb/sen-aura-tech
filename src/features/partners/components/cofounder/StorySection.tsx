/** Page cofondateur : Parcours (frise), Domaines d'expertise et Vision. */
import { useState } from "react";
import { ArrowRight, Eye, GraduationCap, Settings2 } from "lucide-react";
import { AfricaOutline } from "../AfricaOutline";
import { domainIcon, type splitStep } from "./helpers";

interface StorySectionProps {
  steps: ReturnType<typeof splitStep>[];
  domains: string[];
  extraExpertises: string[];
  vision?: string;
}

/** « Voir tout son parcours » : état propre à la section (remis à zéro par `key` quand le cofondateur change). */
export function StorySection({ steps, domains, extraExpertises, vision }: StorySectionProps) {
  const [showAllSteps, setShowAllSteps] = useState(false);
  const visibleSteps = showAllSteps ? steps : steps.slice(0, 3);
  return (
    <section className="mx-auto mt-6 grid max-w-7xl gap-5 px-4 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.45fr)_minmax(0,1fr)] lg:px-8">
      {/* Parcours */}
      <article className="rounded-[24px] bg-white p-6 shadow-card ring-1 ring-ink-100">
        <header className="flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-navy-900 text-on-strong">
            <GraduationCap className="h-6 w-6" aria-hidden="true" />
          </span>
          <h2 className="font-display text-[21px] font-extrabold text-navy-900">Son Parcours</h2>
        </header>
        {steps.length ? (
          <ol className="relative mt-5 space-y-4 border-l-2 border-gold-500/50 pl-6">
            {visibleSteps.map((s, i) => (
              <li key={i} className="relative">
                <span
                  className="absolute -left-[31px] top-1 h-3.5 w-3.5 rounded-full border-2 border-white bg-gold-500 shadow"
                  aria-hidden="true"
                />
                <p className="text-[14.5px] font-bold text-navy-900">{s.title}</p>
                {s.detail && <p className="text-[13px] text-ink-600">{s.detail}</p>}
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-4 text-[14px] text-ink-600">Parcours bientôt disponible.</p>
        )}
        {steps.length > 3 && (
          <button
            type="button"
            onClick={() => setShowAllSteps((v) => !v)}
            aria-expanded={showAllSteps}
            className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-ink-50 px-4 py-2 text-[13px] font-semibold text-navy-900 hover:bg-navy-50"
          >
            {showAllSteps ? "Réduire" : "Voir tout son parcours"}{" "}
            <ArrowRight className={`h-3.5 w-3.5 transition-transform ${showAllSteps ? "-rotate-90" : ""}`} />
          </button>
        )}
      </article>

      {/* Domaines d'expertise */}
      <article className="rounded-[24px] bg-navy-900 p-6 text-on-strong shadow-raised">
        <header className="flex items-center gap-3">
          <Settings2 className="h-8 w-8 text-gold-500" aria-hidden="true" />
          <h2 className="font-display text-[21px] font-extrabold">Ses Domaines d'Expertise</h2>
        </header>
        <ul
          className={`mt-6 grid gap-y-6 ${domains.length >= 4 ? "grid-cols-2 sm:grid-cols-4" : domains.length === 3 ? "grid-cols-3" : "grid-cols-2"} sm:divide-x sm:divide-white/15`}
        >
          {domains.map((d) => {
            const Icon = domainIcon(d);
            return (
              <li key={d} className="flex flex-col items-center px-2 text-center">
                <span className="flex h-16 w-16 items-center justify-center rounded-full bg-navy-700 ring-1 ring-white/10">
                  <Icon className="h-7 w-7 text-gold-500" aria-hidden="true" />
                </span>
                <span className="mt-3 text-[14px] font-semibold leading-snug">{d}</span>
              </li>
            );
          })}
        </ul>
        {extraExpertises.length > 0 ? (
          <ul className="mt-6 flex flex-wrap gap-1.5 border-t border-white/10 pt-5">
            {extraExpertises.map((e) => (
              <li key={e} className="rounded-full bg-white/10 px-2.5 py-1 text-[12px] font-medium text-on-strong/90">
                {e}
              </li>
            ))}
          </ul>
        ) : null}
      </article>

      {/* Vision */}
      <article className="relative overflow-hidden rounded-[24px] bg-white p-6 shadow-card ring-1 ring-ink-100">
        <header className="flex items-center gap-3">
          <Eye className="h-9 w-9 text-gold-500" aria-hidden="true" />
          <h2 className="font-display text-[21px] font-extrabold text-navy-900">Sa Vision</h2>
        </header>
        <p className="mt-5 border-l-4 border-gold-500 pl-4 text-[15px] leading-relaxed text-ink-700">
          {vision || "Contribuer à une Afrique plus innovante et plus connectée."}
        </p>
        <AfricaOutline className="pointer-events-none absolute -bottom-10 -right-8 h-40 w-40 text-gold-500 opacity-[0.08]" />
      </article>
    </section>
  );
}
