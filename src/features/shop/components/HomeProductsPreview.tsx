/**
 * Panneau « shop.apercu-accueil » : quelques produits en stock (mis en avant d'abord) sur l'accueil mobile, en bande
 * qui défile. Un produit ouvre la Boutique avec son nom dans la recherche. Catalogue vide : rien n'est affiché.
 */
import React, { useMemo } from "react";
import type { ProductDTO } from "@/services/api/contract/types";
import { useSWRInstant } from "@/shared/hooks/swr-cache";
import { CatalogPreview } from "@/shared/components/catalog";
import { cleanSearch, searchIn } from "@/shared/layouts/public/site-search";
import { useSiteNav } from "@/shared/shell";
import { PriceDisplay } from "@/shared/ui";
import { boutiqueService } from "../services/boutique.service";
import { ProductThumb } from "./ProductThumb";

export const HomeProductsPreview: React.FC<{ limit?: number }> = ({ limit = 6 }) => {
  const { navigate } = useSiteNav();
  // Même clé que la Boutique : le catalogue chargé ici sert aussi à l'ouverture de la Boutique
  const { data } = useSWRInstant<ProductDTO[]>("boutique_catalog_products", boutiqueService.fetchProducts, [], {
    dedupingInterval: 3000,
  });
  const shown = useMemo(
    () =>
      data
        .filter((p) => Number(p.stock) > 0)
        .sort((a, b) => Number(!!b.featured) - Number(!!a.featured))
        .slice(0, limit),
    [data, limit],
  );
  if (shown.length === 0) return null;

  return (
    <CatalogPreview id="home-shop-preview" title="Boutique" onSeeAll={() => navigate("boutique")}>
      <ul className="no-scrollbar -mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:scroll-px-6 sm:px-6">
        {shown.map((p) => (
          <li key={p.id} className="w-[148px] shrink-0 snap-start">
            <button
              type="button"
              onClick={() => searchIn("boutique", cleanSearch(p.name), navigate)}
              className="flex h-full w-full flex-col overflow-hidden rounded-2xl border border-ink-100 bg-white text-left shadow-card transition-colors active:bg-ink-50"
            >
              <ProductThumb product={p} fit="auto" width={320} className="h-[108px] w-full bg-ink-50" />
              <span className="flex flex-1 flex-col gap-1 p-2.5">
                <span className="line-clamp-2 text-[13.5px] font-bold leading-snug text-navy-900">{p.name}</span>
                <PriceDisplay amountFcfa={p.priceFCFA} className="mt-auto text-[13.5px]" />
              </span>
            </button>
          </li>
        ))}
      </ul>
    </CatalogPreview>
  );
};
