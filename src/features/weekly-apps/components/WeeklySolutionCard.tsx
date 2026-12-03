import React from "react";
import { ArrowRight, AppWindow, Clock, TrendingUp } from "lucide-react";
import type { ShowcaseProgramItem } from "@/config/system-config";
import { Badge, StatusBadge, cardClass } from "@/shared/ui";
import { weeklyStatus } from "../status";

/** Carte d'une solution du programme « 1 Semaine = 1 Application ». */
export const WeeklySolutionCard: React.FC<{ item: ShowcaseProgramItem; onOpen: () => void }> = ({ item, onOpen }) => {
  const status = weeklyStatus(item.status);
  return (
    <article
      className={`${cardClass} group flex h-full flex-col overflow-hidden transition-all hover:-translate-y-0.5 hover:shadow-raised`}
    >
      <div className="relative aspect-[16/9] bg-navy-900">
        {item.image ? (
          // eslint-disable-next-line @next/next/no-img-element -- image saisie par l'administration (URL libre)
          <img src={item.image} alt="" loading="lazy" className="h-full w-full object-cover" />
        ) : (
          <span className="flex h-full items-center justify-center text-gold-500">
            <AppWindow className="h-10 w-10" aria-hidden="true" />
          </span>
        )}
        <span className="absolute left-3 top-3 rounded-full bg-navy-900 px-3 py-1 text-[12px] font-bold text-on-strong">
          Semaine {item.weekNumber}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap items-center gap-2">
          {item.category && <Badge tone="neutral">{item.category}</Badge>}
          <StatusBadge status={status.key} label={status.label} />
        </div>
        <h3 className="mt-3 text-[16.5px] font-bold leading-snug text-navy-900">{item.title}</h3>
        <p className="mt-1.5 line-clamp-3 flex-1 text-[13.5px] leading-relaxed text-ink-600">{item.problemStatement}</p>

        <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-ink-100 pt-4 text-[12.5px]">
          <div className="flex items-center gap-1.5 text-ink-600">
            <Clock className="h-4 w-4 shrink-0 text-gold-600" aria-hidden="true" />
            <dt className="sr-only">Durée</dt>
            <dd>{item.durationDays ? `${item.durationDays} jours` : "—"}</dd>
          </div>
          {item.impactMetric && (
            <div className="flex min-w-0 items-center gap-1.5 text-ink-600">
              <TrendingUp className="h-4 w-4 shrink-0 text-gold-600" aria-hidden="true" />
              <dt className="sr-only">Impact</dt>
              <dd className="truncate font-semibold text-navy-900">{item.impactMetric}</dd>
            </div>
          )}
        </dl>

        <button
          type="button"
          onClick={onOpen}
          className="mt-4 inline-flex items-center gap-1.5 self-start text-[14px] font-semibold text-navy-900 hover:text-gold-700"
          aria-label={`Détails : ${item.title}`}
        >
          Détails <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </button>
      </div>
    </article>
  );
};
