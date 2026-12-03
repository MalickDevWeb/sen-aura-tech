/** Carte de chargement affichée pendant la récupération du catalogue. */
import React from "react";
import { cardClass } from "@/shared/ui";

export const SkeletonCard = () => (
  <div className={`${cardClass} flex animate-pulse overflow-hidden sm:flex-col`} aria-hidden="true">
    <div className="h-28 w-28 shrink-0 bg-ink-100 sm:aspect-[16/10] sm:h-auto sm:w-full" />
    <div className="flex-1 space-y-2.5 p-4">
      <div className="h-4 w-3/4 rounded bg-ink-100" />
      <div className="h-3 w-1/2 rounded bg-ink-100" />
      <div className="h-8 w-full rounded-full bg-ink-100" />
    </div>
  </div>
);
