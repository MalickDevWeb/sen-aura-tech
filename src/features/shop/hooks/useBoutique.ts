import { useState, useEffect, useMemo, useRef } from "react";
import { cartActions } from "@/shared/shell";
import { useSWRInstant } from "@/shared/hooks/swr-cache";
import { useSiteSearch } from "@/shared/hooks/useSiteSearch";
import { boutiqueService } from "../services/boutique.service";
import type { ProductDTO } from "@/services/api/contract/types";
import { countByGroup, groupOf, matchesQuery } from "@/shared/components/catalog";
import { useFavorites } from "./useFavorites";
import { activeCategories, categoryGroups, useSystemConfig } from "@/config/system-config";

/** Filtre « Mes favoris » (rangé avec les catégories : même sélection, même barre). */
export const FAVORITES_FILTER = "favoris";

export type ProductSort = "featured" | "price-asc" | "price-desc" | "stock";

export const useBoutique = () => {
  const config = useSystemConfig();
  const activeProductCategories = useMemo(
    () => activeCategories(config.categories.products),
    [config.categories.products],
  );
  const configuredProductGroups = useMemo(() => categoryGroups(activeProductCategories), [activeProductCategories]);
  /** "" = toutes les catégories */
  const [selectedCat, setSelectedCat] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState<string>("");
  useSiteSearch("boutique", setSearchQuery); // recherche de l'en-tête (?q=)
  const [sortBy, setSortBy] = useState<ProductSort>("featured");
  const [addedToast, setAddedToast] = useState<{ name: string; id: string; quantity: number } | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const {
    data: products,
    mutate,
    isRevalidating,
    error: loadError,
    retry,
    settled,
  } = useSWRInstant<ProductDTO[]>("boutique_catalog_products", boutiqueService.fetchProducts, [], {
    dedupingInterval: 3000,
  });

  useEffect(() => {
    const handleProductAdded = (e: any) => {
      if (e?.detail) {
        mutate((curr) => [e.detail, ...curr.filter((p) => p.id !== e.detail.id)], true);
      } else {
        boutiqueService
          .fetchProducts()
          .then((list) => mutate(list, false))
          .catch(() => undefined); // catalogue déjà affiché conservé
      }
    };
    window.addEventListener("sat_product_published", handleProductAdded);
    window.addEventListener("sat_products_updated", handleProductAdded);
    return () => {
      window.removeEventListener("sat_product_published", handleProductAdded);
      window.removeEventListener("sat_products_updated", handleProductAdded);
    };
  }, [mutate]);

  useEffect(
    () => () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    },
    [],
  );

  const [quickViewProduct, setQuickViewProduct] = useState<ProductDTO | null>(null);
  const sharedProductHandled = useRef(false);

  const list = useMemo(() => (products || []).filter(Boolean), [products]);
  useEffect(() => {
    if (sharedProductHandled.current || !list.length || typeof window === "undefined") return;
    const sharedId = new URLSearchParams(window.location.search).get("produit");
    if (!sharedId) return;
    const match = list.find((p) => p.id === sharedId);
    if (match) {
      sharedProductHandled.current = true;
      setQuickViewProduct(match);
    }
  }, [list]);
  const { favoriteIds } = useFavorites();
  const configuredCategoryCounts = useMemo(
    () => countByGroup(list, (product) => product.category, configuredProductGroups),
    [list, configuredProductGroups],
  );
  const categories = useMemo(
    () => configuredProductGroups.filter((category) => (configuredCategoryCounts[category.id] ?? 0) > 0),
    [configuredProductGroups, configuredCategoryCounts],
  );

  const filteredProducts = useMemo(
    () =>
      list
        .filter((p) => {
          if (selectedCat === FAVORITES_FILTER) {
            if (!favoriteIds.includes(p.id)) return false;
          } else if (selectedCat && groupOf(p.category, categories) !== selectedCat) return false;
          return matchesQuery(searchQuery, p.name, p.brand, p.category, p.description);
        })
        .sort((a, b) => {
          if (sortBy === "price-asc") return a.priceFCFA - b.priceFCFA;
          if (sortBy === "price-desc") return b.priceFCFA - a.priceFCFA;
          if (sortBy === "stock") return b.stock - a.stock;
          return (b.featured ? 1 : 0) - (a.featured ? 1 : 0);
        }),
    [list, selectedCat, searchQuery, sortBy, favoriteIds, categories],
  );

  const categoryCounts = useMemo(
    () => ({
      ...configuredCategoryCounts,
      [FAVORITES_FILTER]: list.filter((p) => favoriteIds.includes(p.id)).length,
    }),
    [list, favoriteIds, configuredCategoryCounts],
  );

  const handleAddToCart = (product: ProductDTO, quantity = 1) => {
    cartActions.add(product, quantity);
    setAddedToast({ name: product.name, id: product.id, quantity });
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setAddedToast(null), 4000);
  };

  const resetFilters = () => {
    setSelectedCat("");
    setSearchQuery("");
  };

  return {
    products: list,
    filteredProducts,
    loading: (isRevalidating || !settled) && list.length === 0,
    /** Chargement échoué sans produit affiché : « Connexion lente » + « Réessayer » (pas un faux catalogue vide). */
    loadError: list.length === 0 ? loadError : null,
    retry,
    categoryCounts,
    categories,
    filters: { selectedCat, setSelectedCat, searchQuery, setSearchQuery, sortBy, setSortBy, resetFilters },
    cartState: { addedToast, setAddedToast, handleAddToCart },
    modals: { quickViewProduct, setQuickViewProduct },
  };
};
