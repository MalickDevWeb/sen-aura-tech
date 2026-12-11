import React, { useState } from "react";
import { LayoutGrid, List, PackageSearch, RefreshCw, WifiOff } from "lucide-react";
import { Button } from "@/shared/ui";
import { InlineSelect } from "@/shared/components/catalog";
import { FAVORITES_FILTER, type ProductSort } from "../../hooks/useBoutique";
import type { ProductCardLayout } from "../../components/BoutiqueProductCard";
import { PRODUCT_SORTS } from "../../constants/categories";
import type { ProductDTO } from "@/services/api/contract/types";
import type { BoutiqueFilters } from "./types";
import type { CategoryGroup } from "@/shared/components/catalog";

const GRID = "grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4";

/** Bascule Grille / Liste (le bouton actif est sur fond or). */
const ViewToggle: React.FC<{ value: ProductCardLayout; onChange: (v: ProductCardLayout) => void }> = ({
  value,
  onChange,
}) => (
  <div role="group" aria-label="Affichage des produits" className="flex gap-1">
    {(
      [
        { id: "grid", label: "Affichage en grille", Icon: LayoutGrid },
        { id: "list", label: "Affichage en liste", Icon: List },
      ] as const
    ).map(({ id, label, Icon }) => (
      <Button
        key={id}
        size="icon"
        variant={value === id ? "secondary" : "ghost"}
        aria-pressed={value === id}
        aria-label={label}
        title={label}
        onClick={() => onChange(id)}
      >
        <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
      </Button>
    ))}
  </div>
);

/** Section « Tous les produits » : titre, tri, affichage, chargement, état vide, grille ou liste. */
export const ProductResults: React.FC<{
  filters: BoutiqueFilters;
  loading: boolean;
  products: ProductDTO[];
  filteredProducts: ProductDTO[];
  activeCat: CategoryGroup | undefined;
  card: (prod: ProductDTO, layout: ProductCardLayout) => React.ReactNode;
  onAskProduct: () => void;
  /** Chargement échoué (aucun produit affiché) : message et bouton « Réessayer » au lieu du catalogue vide. */
  loadError?: string | null;
  onRetry?: () => void;
}> = ({ filters, loading, products, filteredProducts, activeCat, card, onAskProduct, loadError, onRetry }) => {
  const [layout, setLayout] = useState<ProductCardLayout>("grid");
  const favorites = filters.selectedCat === FAVORITES_FILTER;
  return (
    <section aria-labelledby="shop-all" className="rounded-2xl border border-ink-100 bg-white p-3 sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-ink-100 pb-4">
        <h2 id="shop-all" className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="font-display text-[20px] font-extrabold text-navy-900 sm:text-[24px]">
            {filters.searchQuery.trim()
              ? `Résultats pour « ${filters.searchQuery.trim()} »`
              : favorites
                ? "Mes favoris"
                : activeCat
                  ? activeCat.label
                  : "Tous les produits"}
          </span>
          {!loadError && (
            <span className="text-[14px] font-medium text-ink-500">
              {filteredProducts.length} produit{filteredProducts.length > 1 ? "s" : ""}
            </span>
          )}
        </h2>
        <div className="flex items-center gap-3">
          <InlineSelect
            value={filters.sortBy}
            onChange={(v) => filters.setSortBy(v as ProductSort)}
            options={PRODUCT_SORTS}
            label="Trier les produits"
            prefix="Trier :"
          />
          <ViewToggle value={layout} onChange={setLayout} />
        </div>
      </div>
      {loading && products.length === 0 ? (
        <ul className={GRID}>
          {Array.from({ length: 8 }).map((_, i) => (
            <li key={i} className="aspect-[3/4] animate-pulse rounded-2xl bg-ink-100" />
          ))}
        </ul>
      ) : loadError && products.length === 0 ? (
        <div role="alert" className="flex flex-col items-center py-12 text-center">
          <WifiOff className="h-10 w-10 text-ink-300" aria-hidden="true" />
          <p className="mt-3 text-[16px] font-bold text-navy-900">Connexion lente.</p>
          <p className="mt-1 max-w-md text-[14px] text-ink-600">
            Le catalogue n'a pas pu être chargé. Vérifiez votre connexion, puis réessayez.
          </p>
          <Button className="mt-4" size="sm" onClick={onRetry} icon={<RefreshCw className="h-4 w-4" />}>
            Réessayer
          </Button>
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="flex flex-col items-center py-12 text-center">
          <PackageSearch className="h-10 w-10 text-ink-300" aria-hidden="true" />
          <p className="mt-3 text-[16px] font-bold text-navy-900">
            {products.length === 0
              ? "Le catalogue est en cours de mise à jour"
              : favorites && !filters.searchQuery.trim()
                ? "Aucun favori pour l'instant"
                : "Aucun produit ne correspond à votre recherche"}
          </p>
          <p className="mt-1 max-w-md text-[14px] text-ink-600">
            {products.length === 0
              ? "Vous cherchez un équipement précis ? Écrivez-nous, nous vous le trouvons."
              : favorites && !filters.searchQuery.trim()
                ? "Touchez le cœur d'un produit pour le retrouver ici."
                : "Essayez un autre mot ou une autre catégorie."}
          </p>
          <div className="mt-4 flex gap-2">
            {products.length > 0 && (
              <Button variant="outline" size="sm" onClick={filters.resetFilters}>
                Voir tous les produits
              </Button>
            )}
            <Button variant="secondary" size="sm" onClick={onAskProduct}>
              Nous écrire sur WhatsApp
            </Button>
          </div>
        </div>
      ) : (
        <ul className={layout === "grid" ? GRID : "space-y-3"}>
          {filteredProducts.map((p) => (
            <li key={p.id}>{card(p, layout)}</li>
          ))}
        </ul>
      )}
    </section>
  );
};
