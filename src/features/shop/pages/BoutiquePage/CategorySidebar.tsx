import React from "react";
import { LayoutGrid } from "lucide-react";
import { PRODUCT_CATEGORIES } from "../../constants/categories";
import type { BoutiqueFilters, BoutiqueState } from "./types";

/** Catégories (ordinateur) avec compteurs et appel à devis. */
export const CategorySidebar: React.FC<{
  filters: BoutiqueFilters;
  categoryCounts: BoutiqueState["categoryCounts"];
  productsCount: number;
  onRequestQuote: () => void;
}> = ({ filters, categoryCounts, productsCount, onRequestQuote }) => (
  <aside
    aria-label="Catégories"
    className="hidden self-start rounded-xl bg-white p-2 ring-1 ring-ink-100 lg:sticky lg:top-24 lg:block"
  >
    <p className="px-3 pb-1 pt-2 text-[12px] font-bold uppercase tracking-wide text-ink-500">Catégories</p>
    <ul>
      {[{ id: "", label: "Tous les produits", icon: LayoutGrid }, ...PRODUCT_CATEGORIES].map((c) => {
        const Icon = c.icon;
        const active = filters.selectedCat === c.id;
        const count = c.id ? (categoryCounts[c.id] ?? 0) : productsCount;
        return (
          <li key={c.id || "all"}>
            <button
              type="button"
              onClick={() => filters.setSelectedCat(c.id)}
              aria-pressed={active}
              className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13.5px] transition-colors ${
                active
                  ? "bg-gold-50 font-bold text-navy-900"
                  : count === 0
                    ? "text-ink-400 hover:bg-ink-50"
                    : "text-navy-900 hover:bg-ink-50"
              }`}
            >
              <Icon className={`h-4 w-4 shrink-0 ${active ? "text-gold-700" : "text-ink-500"}`} aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate">{c.label}</span>
              <span className="text-[12px] text-ink-500">{count}</span>
            </button>
          </li>
        );
      })}
    </ul>
    <div className="mt-2 rounded-lg bg-navy-50 p-3">
      <p className="text-[13px] font-bold text-navy-900">Un produit introuvable ?</p>
      <p className="mt-0.5 text-[12px] text-ink-600">Nous le trouvons pour vous.</p>
      <button
        type="button"
        onClick={onRequestQuote}
        className="mt-2 text-[12.5px] font-bold text-gold-700 hover:underline"
      >
        Demander un devis →
      </button>
    </div>
  </aside>
);
