/**
 * En-tête d'un onglet d'espace connecté : titre, sous-titre, compteur et actions.
 */
import React from "react";
import { Badge } from "@/shared/ui";

export const TabHeader: React.FC<{
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  count?: number;
  actions?: React.ReactNode;
}> = ({ title, subtitle, count, actions }) => (
  <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
    <div className="min-w-0">
      <h2 className="flex flex-wrap items-center gap-2 text-[22px] font-extrabold leading-tight text-navy-900 sm:text-[26px]">
        {title}
        {count !== undefined && <Badge tone="gold">{count}</Badge>}
      </h2>
      {subtitle && <p className="mt-1 max-w-2xl text-[14px] text-ink-600">{subtitle}</p>}
    </div>
    {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
  </div>
);

/** Lien « Voir tout → » des cartes de synthèse. */
export const SeeAllLink: React.FC<{ onClick: () => void; children?: React.ReactNode }> = ({
  onClick,
  children = "Voir tout",
}) => (
  <button type="button" onClick={onClick} className="text-[13px] font-semibold text-gold-700 hover:text-navy-900">
    {children} →
  </button>
);
