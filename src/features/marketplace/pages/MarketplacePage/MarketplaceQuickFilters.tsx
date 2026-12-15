import React from "react";
import { BadgeCheck, CalendarCheck, ShieldCheck } from "lucide-react";
import { Chips } from "@/shared/ui";
import type { CategoryGroup } from "@/shared/components/catalog";

/** Filtres rapides : puces des métiers et garanties de la Marketplace. */
export const MarketplaceQuickFilters: React.FC<{
  value: string;
  onChange: (id: string) => void;
  categories: CategoryGroup[];
}> = ({ value, onChange, categories }) => {
  const metierItems = [
    { id: "", label: "Tous" },
    ...categories.map((category) => {
      const Icon = category.icon;
      return { id: category.id, label: category.label, icon: <Icon className="h-4 w-4" aria-hidden="true" /> };
    }),
  ];

  return (
    <div className="space-y-4">
      <Chips items={metierItems} value={value} onChange={onChange} />
      <ul className="flex flex-wrap gap-x-6 gap-y-2 text-[13px] font-semibold text-navy-900">
        <li className="flex items-center gap-1.5">
          <ShieldCheck className="h-4 w-4 text-gold-600" aria-hidden="true" /> Professionnels vérifiés
        </li>
        <li className="flex items-center gap-1.5">
          <CalendarCheck className="h-4 w-4 text-gold-600" aria-hidden="true" /> Réservation facile
        </li>
        <li className="flex items-center gap-1.5">
          <BadgeCheck className="h-4 w-4 text-gold-600" aria-hidden="true" /> Avis clients authentiques
        </li>
      </ul>
    </div>
  );
};
