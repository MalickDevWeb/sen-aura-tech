import React from "react";
import { ArrowRight, Boxes, Headset, Heart, LayoutGrid } from "lucide-react";
import { Button, ICON_STROKE, IconTile } from "@/shared/ui";
import { FAVORITES_FILTER } from "../../hooks/useBoutique";
import type { BoutiqueFilters, BoutiqueState } from "./types";
import type { CategoryGroup } from "@/shared/components/catalog";

/** Catégories (ordinateur) avec compteurs, et contact WhatsApp pour un produit introuvable. */
export const CategorySidebar: React.FC<{
  filters: BoutiqueFilters;
  categoryCounts: BoutiqueState["categoryCounts"];
  categories: CategoryGroup[];
  productsCount: number;
  onAskProduct: () => void;
}> = ({ filters, categoryCounts, categories, productsCount, onAskProduct }) => (
  <aside aria-labelledby="shop-categories" className="hidden self-start lg:sticky lg:top-24 lg:block">
    <div className="rounded-2xl border border-ink-100 bg-white p-3">
      <h2
        id="shop-categories"
        className="flex items-center gap-2 px-2 pb-2 pt-1 text-[17px] font-extrabold text-navy-900"
      >
        <LayoutGrid className="h-5 w-5" strokeWidth={ICON_STROKE} aria-hidden="true" />
        Catégories
      </h2>
      <ul className="space-y-0.5">
        {[
          { id: "", label: "Tous les produits", icon: Boxes },
          { id: FAVORITES_FILTER, label: "Mes favoris", icon: Heart },
          ...categories,
        ].map((c) => {
          const Icon = c.icon;
          const active = filters.selectedCat === c.id;
          const count = c.id ? (categoryCounts[c.id] ?? 0) : productsCount;
          const empty = count === 0 && !active;
          return (
            <li key={c.id || "all"}>
              <button
                type="button"
                onClick={() => filters.setSelectedCat(c.id)}
                aria-pressed={active}
                className={`flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-left text-[14px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500 ${
                  active
                    ? "bg-gold-50 font-bold text-navy-900"
                    : empty
                      ? "text-ink-400 hover:bg-ink-50"
                      : "font-medium text-navy-900 hover:bg-ink-50"
                }`}
              >
                <Icon
                  className={`h-[22px] w-[22px] shrink-0 ${empty ? "text-ink-400" : "text-navy-900"}`}
                  strokeWidth={ICON_STROKE}
                  aria-hidden="true"
                />
                <span className="min-w-0 flex-1 leading-snug">{c.label}</span>
                <span
                  className={`min-w-7 rounded-full px-2 py-0.5 text-center text-[12px] font-semibold ${
                    active ? "bg-gold-100 text-gold-800" : "bg-ink-100 text-ink-500"
                  }`}
                >
                  <span className="sr-only">(</span>
                  {count}
                  <span className="sr-only"> produit{count > 1 ? "s" : ""})</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
    <div className="mt-4 rounded-2xl border border-ink-100 bg-white p-4">
      <div className="flex items-start gap-3">
        <IconTile icon={Headset} size="sm" />
        <p className="text-[14px] font-bold leading-snug text-navy-900">
          Un produit introuvable ?<span className="block font-normal text-ink-600">Nous le trouvons pour vous.</span>
        </p>
      </div>
      <Button
        variant="soft"
        size="sm"
        fullWidth
        className="mt-3"
        onClick={onAskProduct}
        iconRight={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
      >
        Nous écrire sur WhatsApp
      </Button>
    </div>
  </aside>
);
