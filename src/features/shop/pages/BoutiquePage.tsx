import React, { useState } from "react";
import {
  CheckCircle2,
  Flame,
  Headphones,
  LayoutGrid,
  PackageSearch,
  Search,
  ShieldCheck,
  ShoppingCart,
  Truck,
  Wallet,
  X,
} from "lucide-react";
import { CelebrationOverlay } from "@/shared/components/CelebrationOverlay";
import { useSiteNav } from "@/shared/state/SiteNavContext";
import { Button, Chips, Container, cardClass } from "@/shared/ui";
import { InlineSelect, useCartCount } from "@/shared/components/catalog";
import { useBoutique, type ProductSort } from "../hooks/useBoutique";
import { BoutiqueProductCard } from "../components/BoutiqueProductCard";
import { BoutiqueProductDetail } from "../components/BoutiqueProductDetail";
import { BoutiqueExpressOrderModal } from "../components/BoutiqueExpressOrderModal";
import { PRODUCT_CATEGORIES, PRODUCT_SORTS } from "../constants/categories";
import type { ProductDTO } from "@/services/api/contract/types";
import type { CheckoutResponseDTO } from "@/services/api/contract/domains/shop.types";
import { openPaymentOnWhatsApp, PAYMENT_LABELS } from "../services/order.service";

interface BoutiquePageProps {
  /** Conservés pour App.tsx ; le panier et la devise sont lus dans le contexte du site. */
  onOpenCart?: () => void;
  currency?: "FCFA" | "EUR";
}

export const BoutiquePage: React.FC<BoutiquePageProps> = ({ onOpenCart }) => {
  const { products, filteredProducts, loading, categoryCounts, filters, cartState, modals } = useBoutique();
  const nav = useSiteNav();
  const cartCount = useCartCount();
  const openCart = onOpenCart ?? nav.openCart;

  const [expressProduct, setExpressProduct] = useState<ProductDTO | null>(null);
  const [expressResult, setExpressResult] = useState<CheckoutResponseDTO | null>(null);

  const startExpressOrder = (p: ProductDTO) => {
    modals.setQuickViewProduct(null);
    setExpressResult(null);
    setExpressProduct(p);
  };

  const handleExpressOrdered = (result: CheckoutResponseDTO) => {
    setExpressProduct(null);
    setExpressResult(result);
    openPaymentOnWhatsApp(result);
  };

  const categoryItems = [
    { id: "", label: "Toutes" },
    ...PRODUCT_CATEGORIES.map((c) => {
      const Icon = c.icon;
      return { id: c.id, label: c.label, icon: <Icon className="h-4 w-4" aria-hidden="true" /> };
    }),
  ];

  const activeCat = PRODUCT_CATEGORIES.find((c) => c.id === filters.selectedCat);
  const browsing = !filters.searchQuery.trim() && !filters.selectedCat;
  // « Meilleures ventes » seulement quand le catalogue est grand (sinon ce sont les mêmes produits que la grille)
  const bestSellers =
    browsing && products.length > 8 ? products.filter((p) => p.featured && Number(p.stock) > 0).slice(0, 6) : [];
  const card = (prod: ProductDTO) => (
    <BoutiqueProductCard
      key={prod.id}
      prod={prod}
      onQuickView={modals.setQuickViewProduct}
      onExpressOrder={startExpressOrder}
      onAddToCart={(p) => cartState.handleAddToCart(p)}
    />
  );

  return (
    <div className="min-h-screen bg-ink-50 pb-16">
      {/* ===== Barre de la boutique : recherche + panier (comme une boutique en ligne) ===== */}
      <div className="border-b border-ink-100 bg-white">
        <Container className="flex flex-wrap items-center gap-3 py-4 sm:flex-nowrap sm:gap-5">
          <h1 className="font-display text-[22px] font-extrabold text-navy-900 sm:text-[24px]">
            Boutique<span className="hidden text-gold-600 sm:inline"> SEN AURA</span>
          </h1>
          <form
            role="search"
            onSubmit={(e) => e.preventDefault()}
            className="order-last flex min-w-0 basis-full sm:order-none sm:basis-auto sm:flex-1"
          >
            <label htmlFor="shop-search" className="sr-only">
              Rechercher un produit
            </label>
            <div className="flex h-11 w-full items-center rounded-full border-2 border-navy-900 bg-white pl-4 focus-within:border-gold-500">
              <Search className="h-4 w-4 shrink-0 text-ink-500" aria-hidden="true" />
              <input
                id="shop-search"
                type="search"
                value={filters.searchQuery}
                maxLength={80}
                onChange={(e) => filters.setSearchQuery(e.target.value)}
                placeholder="Rechercher un ordinateur, une caméra, un kit solaire…"
                className="h-full min-w-0 flex-1 bg-transparent px-3 text-[14.5px] text-navy-900 placeholder:text-ink-400 focus:outline-none"
              />
              <button
                type="submit"
                className="mr-1 hidden h-9 items-center rounded-full bg-navy-900 px-5 text-[13.5px] font-bold text-on-strong hover:bg-navy-800 sm:flex"
              >
                Rechercher
              </button>
            </div>
          </form>
          <button
            type="button"
            onClick={openCart}
            aria-label={`Ouvrir le panier (${cartCount} article${cartCount > 1 ? "s" : ""})`}
            className="relative hidden h-11 shrink-0 items-center gap-2 rounded-full bg-gold-500 px-4 text-[14px] font-bold text-navy-950 transition-colors hover:bg-gold-400 sm:inline-flex"
          >
            <ShoppingCart className="h-5 w-5" aria-hidden="true" />
            <span className="hidden sm:inline">Panier</span>
            {cartCount > 0 && (
              <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-navy-900 px-1.5 text-[12px] font-bold text-on-strong">
                {cartCount}
              </span>
            )}
          </button>
        </Container>
        {/* Promesses */}
        <div className="border-t border-ink-100 bg-navy-900">
          <Container>
            <ul className="no-scrollbar flex gap-6 overflow-x-auto py-2 text-[12.5px] font-semibold text-on-strong">
              {[
                { icon: Truck, text: "Livraison partout au Sénégal" },
                { icon: Wallet, text: "Paiement Wave ou Orange Money" },
                { icon: ShieldCheck, text: "Produits neufs et garantis" },
                { icon: Headphones, text: "Conseil d'un technicien" },
              ].map((x) => {
                const Icon = x.icon;
                return (
                  <li key={x.text} className="flex shrink-0 items-center gap-1.5">
                    <Icon className="h-4 w-4 text-gold-500" aria-hidden="true" /> {x.text}
                  </li>
                );
              })}
            </ul>
          </Container>
        </div>
      </div>

      <Container className="mt-5 grid gap-5 lg:grid-cols-[230px_minmax(0,1fr)]">
        {/* Catégories (ordinateur) */}
        <aside
          aria-label="Catégories"
          className="hidden self-start rounded-xl bg-white p-2 ring-1 ring-ink-100 lg:sticky lg:top-24 lg:block"
        >
          <p className="px-3 pb-1 pt-2 text-[12px] font-bold uppercase tracking-wide text-ink-500">Catégories</p>
          <ul>
            {[{ id: "", label: "Tous les produits", icon: LayoutGrid }, ...PRODUCT_CATEGORIES].map((c) => {
              const Icon = c.icon;
              const active = filters.selectedCat === c.id;
              const count = c.id ? (categoryCounts[c.id] ?? 0) : products.length;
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
                    <Icon
                      className={`h-4 w-4 shrink-0 ${active ? "text-gold-700" : "text-ink-500"}`}
                      aria-hidden="true"
                    />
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
              onClick={() => nav.openQuote("BOUTIQUE", "Demande de matériel")}
              className="mt-2 text-[12.5px] font-bold text-gold-700 hover:underline"
            >
              Demander un devis →
            </button>
          </div>
        </aside>

        <div className="min-w-0 space-y-5">
          {/* Catégories (mobile) */}
          <div className="lg:hidden">
            <Chips items={categoryItems} value={filters.selectedCat} onChange={filters.setSelectedCat} />
          </div>

          {/* Meilleures ventes */}
          {bestSellers.length > 0 && (
            <section aria-labelledby="shop-best" className="rounded-xl bg-white p-3 ring-1 ring-ink-100 sm:p-4">
              <div className="mb-3 flex items-center justify-between rounded-lg bg-gold-500 px-3 py-2">
                <h2 id="shop-best" className="flex items-center gap-2 text-[15px] font-extrabold text-navy-950">
                  <Flame className="h-4 w-4" aria-hidden="true" /> Meilleures ventes
                </h2>
              </div>
              <ul className="no-scrollbar -mx-1 flex snap-x gap-3 overflow-x-auto px-1 pb-1">
                {bestSellers.map((p) => (
                  <li key={p.id} className="w-[44%] shrink-0 snap-start sm:w-[30%] xl:w-[19%]">
                    {card(p)}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Tous les produits */}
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
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => nav.openQuote("BOUTIQUE", "Demande de matériel")}
                  >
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
        </div>
      </Container>

      {cartState.addedToast && (
        <div
          role="status"
          className={`${cardClass} fixed inset-x-4 bottom-24 z-40 flex items-center gap-3 p-3 pr-2 shadow-raised sm:inset-x-auto sm:right-6 sm:w-[380px]`}
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gold-500 text-navy-950">
            <CheckCircle2 className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[14px] font-bold text-navy-900">Ajouté au panier</p>
            <p className="truncate text-[12.5px] text-ink-600">
              {cartState.addedToast.quantity > 1 ? `${cartState.addedToast.quantity} × ` : ""}
              {cartState.addedToast.name}
            </p>
          </div>
          <Button size="sm" onClick={openCart}>
            Voir le panier
          </Button>
          <button
            type="button"
            onClick={() => cartState.setAddedToast(null)}
            aria-label="Fermer"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-ink-500 hover:bg-ink-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <BoutiqueProductDetail
        product={modals.quickViewProduct}
        onClose={() => modals.setQuickViewProduct(null)}
        onAddToCart={(p, qty) => {
          cartState.handleAddToCart(p, qty);
          modals.setQuickViewProduct(null);
        }}
        onExpressOrder={startExpressOrder}
      />

      <BoutiqueExpressOrderModal
        product={expressProduct}
        onClose={() => setExpressProduct(null)}
        onOrdered={handleExpressOrdered}
      />

      {expressResult && (
        <CelebrationOverlay
          orderId={expressResult.order.id}
          totalFCFA={expressResult.order.totalFCFA}
          customerName={expressResult.order.userName}
          customerPhone={expressResult.order.customerPhone}
          paymentMethod={`${PAYMENT_LABELS[expressResult.payment.method]} — en attente de paiement`}
          deliveryCity={expressResult.order.shippingAddress}
          currency={nav.currency}
          items={expressResult.order.items.map((i) => ({
            title: i.product.name,
            quantity: i.quantity,
            unitPriceFCFA: i.product.priceFCFA,
            totalFCFA: i.lineTotalFCFA,
          }))}
          onClose={() => setExpressResult(null)}
        />
      )}
    </div>
  );
};
