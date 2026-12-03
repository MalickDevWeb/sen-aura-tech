import React from "react";
import { PackageSearch } from "lucide-react";
import { Button } from "@/shared/ui";
import { InlineSelect } from "@/shared/components/catalog";
import type { ProductSort } from "../../hooks/useBoutique";
import { PRODUCT_SORTS, type PRODUCT_CATEGORIES } from "../../constants/categories";
import type { ProductDTO } from "@/services/api/contract/types";
import type { BoutiqueFilters } from "./types";

/** Section « Tous les produits » : titre, tri, chargement, état vide ou grille. */
export const ProductResults: React.FC<{
  filters: BoutiqueFilters;
  loading: boolean;
  products: ProductDTO[];
  filteredProducts: ProductDTO[];
  activeCat: (typeof PRODUCT_CATEGORIES)[number] | undefined;
  card: (prod: ProductDTO) => React.ReactNode;
  onRequestQuote: () => void;
}> = ({ filters, loading, products, filteredProducts, activeCat, card, onRequestQuote }) => (
  <section aria-labelledby="shop-all" className="rounded-xl bg-white p-3 ring-1 ring-ink-100 sm:p-4">
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-ink-100 pb-3">
      <h2 id="shop-all" className="text-[16px] font-extrabold text-navy-900">
        {filters.searchQuery.trim()
          ? `Résultats pour « ${filters.searchQuery.trim()} »`
          : activeCat
            ? activeCat.label
            : "Tous les produits"}
        <span className="ml-2 text-[13px] font-semibold text-ink-500">
          {filteredProducts.length} produit{filteredProducts.length > 1 ? "s" : ""}
        </span>
      </h2>
      <InlineSelect
        value={filters.sortBy}
        onChange={(v) => filters.setSortBy(v as ProductSort)}
        options={PRODUCT_SORTS}
        label="Trier les produits"
        prefix="Trier :"
      />
    </div>
    {loading && products.length === 0 ? (
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <li key={i} className="aspect-[3/4] animate-pulse rounded-xl bg-ink-100" />
        ))}
      </ul>
    ) : filteredProducts.length === 0 ? (
      <div className="flex flex-col items-center py-12 text-center">
        <PackageSearch className="h-10 w-10 text-ink-300" aria-hidden="true" />
        <p className="mt-3 text-[16px] font-bold text-navy-900">
          {products.length === 0
            ? "Le catalogue est en cours de mise à jour"
            : "Aucun produit ne correspond à votre recherche"}
        </p>
        <p className="mt-1 max-w-md text-[14px] text-ink-600">
          {products.length === 0
            ? "Besoin d'un équipement précis ? Demandez-nous un devis."
            : "Essayez un autre mot ou une autre catégorie."}
        </p>
        <div className="mt-4 flex gap-2">
          {products.length > 0 && (
            <Button variant="outline" size="sm" onClick={filters.resetFilters}>
              Voir tous les produits
            </Button>
          )}
          <Button variant="secondary" size="sm" onClick={onRequestQuote}>
            Demander un devis
          </Button>
        </div>
      </div>
    ) : (
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
        {filteredProducts.map((p) => (
          <li key={p.id}>{card(p)}</li>
        ))}
      </ul>
    )}
  </section>
);
