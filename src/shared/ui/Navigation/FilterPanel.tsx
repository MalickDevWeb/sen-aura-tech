import React from "react";
import { cardClass } from "../Card";
import type { FilterGroup } from "./types";
import { FilterGroupBlock } from "./FilterGroupBlock";

/** Panneau de filtres latéral (catégories, métier, ville…). Choix unique par groupe. */
export const FilterPanel: React.FC<{ groups: FilterGroup[]; className?: string; footer?: React.ReactNode }> = ({
  groups,
  className = "",
  footer,
}) => (
  <aside className={`${cardClass} space-y-4 p-4 ${className}`} aria-label="Filtres">
    {groups.map((g) => (
      <FilterGroupBlock key={g.id} g={g} />
    ))}
    {footer}
  </aside>
);
