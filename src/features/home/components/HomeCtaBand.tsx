import React from "react";
import { ArrowRight, Rocket } from "lucide-react";

/** Bandeau final. `title` : texte personnalisé (Pilotage du site) ; sans texte, « Ensemble pour un avenir digital ». */
export const HomeCtaBand: React.FC<{ onAction: () => void; actionLabel: string; title?: string }> = ({
  onAction,
  actionLabel,
  title,
}) => (
  <section className="mx-auto max-w-[1240px] px-4 sm:px-8 pt-8 lg:pt-10 pb-8 lg:pb-10">
    <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 sm:gap-6 lg:gap-12 rounded-[20px] bg-navy-900 px-4 py-5 sm:px-8 lg:px-12 lg:py-6">
      <Rocket
        className="h-9 w-9 sm:h-14 sm:w-14 lg:h-12 lg:w-12 shrink-0 text-on-strong"
        strokeWidth={1.5}
        aria-hidden="true"
      />
      <span className="w-px self-stretch bg-white/60" aria-hidden="true" />
      <h2 className="flex-1 font-display text-[18px] sm:text-[24px] lg:text-[26px] font-bold leading-tight text-on-strong">
        {title || (
          <>
            Ensemble pour un <span className="text-gold-500">avenir digital</span>
          </>
        )}
      </h2>
      <button
        type="button"
        onClick={onAction}
        className="inline-flex w-full sm:w-auto justify-center h-11 lg:h-[52px] shrink-0 items-center gap-1.5 lg:gap-2 rounded-full bg-gold-500 px-3.5 lg:px-7 text-[12.5px] sm:text-[15px] lg:text-[16px] font-semibold text-navy-950 transition-colors hover:bg-gold-400"
      >
        {actionLabel} <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4 lg:h-5 lg:w-5" />
      </button>
    </div>
  </section>
);
