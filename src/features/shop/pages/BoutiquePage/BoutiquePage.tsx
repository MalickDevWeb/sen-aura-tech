import React, { useState } from "react";
import { Flame, Heart } from "lucide-react";
import { useModulePage } from "@/config/system-config";
import { CelebrationOverlay } from "@/shared/components/CelebrationOverlay";
import { useSiteNav } from "@/shared/state/SiteNavContext";
import { openExternal, supportWhatsAppLink } from "@/services/notifications";
import { SITE_ORIGIN } from "@/shared/routes";
import { Chips, Container, PageHero } from "@/shared/ui";
import { FAVORITES_FILTER, useBoutique } from "../../hooks/useBoutique";
import { BoutiqueProductCard, type ProductCardLayout } from "../../components/BoutiqueProductCard";
import { BoutiqueProductDetail } from "../../components/BoutiqueProductDetail";
import { BoutiqueExpressOrderModal } from "../../components/BoutiqueExpressOrderModal";
import type { ProductDTO } from "@/services/api/contract/types";
import type { CheckoutResponseDTO } from "@/services/api/contract/domains/shop.types";
import { PAYMENT_LABELS } from "../../services/order.service";
import { OrderPaymentStep } from "../../components/OrderPaymentStep";
import { GuestOrderFollowUp } from "../../components/GuestOrderFollowUp";
import { AddedToast } from "./AddedToast";
import { BoutiqueTopBar } from "./BoutiqueTopBar";
import { CategorySidebar } from "./CategorySidebar";
import { ProductResults } from "./ProductResults";
import { useSiteBanner } from "@/shared/shell";

interface BoutiquePageProps {
  /** Conservés pour App.tsx ; le panier et la devise sont lus dans le contexte du site. */
  onOpenCart?: () => void;
  currency?: "FCFA" | "EUR";
}

/** Bannière de marque ; remplaçable depuis Administration → Visuels du site. */
const BANNER = {
  src: "/images/banners/boutique-large.webp",
  alt: "SEN AURA TECH Boutique : achetez malin, vivez connecté ! Produits de qualité, livraison rapide, paiement sécurisé. Shoppez maintenant.",
  width: 2172,
  height: 724,
};

export const BoutiquePage: React.FC<BoutiquePageProps> = ({ onOpenCart }) => {
  const {
    products,
    filteredProducts,
    loading,
    loadError,
    retry,
    categoryCounts,
    categories,
    filters,
    cartState,
    modals,
  } = useBoutique();
  const nav = useSiteNav();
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
  };

  const categoryItems = [
    { id: "", label: "Toutes" },
    { id: FAVORITES_FILTER, label: "Favoris", icon: <Heart className="h-4 w-4" aria-hidden="true" /> },
    ...categories.map((c) => {
      const Icon = c.icon;
      return { id: c.id, label: c.label, icon: <Icon className="h-4 w-4" aria-hidden="true" /> };
    }),
  ];

  const activeCat = categories.find((c) => c.id === filters.selectedCat);
  const browsing = !filters.searchQuery.trim() && !filters.selectedCat;
  // « Meilleures ventes » seulement quand le catalogue est grand (sinon ce sont les mêmes produits que la grille)
  const bestSellers =
    browsing && products.length > 8 ? products.filter((p) => p.featured && p.stock > 0).slice(0, 6) : [];
  const card = (prod: ProductDTO, layout: ProductCardLayout = "grid") => (
    <BoutiqueProductCard
      key={prod.id}
      prod={prod}
      layout={layout}
      onQuickView={modals.setQuickViewProduct}
      onExpressOrder={startExpressOrder}
      onAddToCart={(p) => cartState.handleAddToCart(p)}
    />
  );
  /**
   * Produit absent du catalogue : on écrit directement à l'équipe sur WhatsApp (pas de formulaire de devis).
   * Le lien de la boutique affiche dans WhatsApp la carte d'aperçu de la boutique (bannière de marque).
   */
  const askProduct = () =>
    openExternal(
      supportWhatsAppLink(`Bonjour SEN AURA TECH, je viens de votre boutique : ${SITE_ORIGIN}/boutique\nJe cherche : `),
    );

  const page = useModulePage("boutique");
  const banner = useSiteBanner("banniere.boutique", BANNER);
  return (
    <div className="min-h-screen bg-ink-50 pb-16">
      {/* ===== Bannière de la boutique (visuel de marque), à la taille du bandeau standard ===== */}
      <PageHero
        title={page.title || "Boutique SEN AURA"}
        subtitle={
          page.subtitle ||
          "Matériel informatique, caméras, solaire et accessoires, livrés partout au Sénégal. Paiement Wave ou Orange Money."
        }
        breadcrumb={[{ label: "Accueil", tab: "home" }, { label: "Boutique" }]}
        onNavigate={nav.navigate}
        // Photo choisie dans Paramètres → Pages des services : elle remplace la bannière illustrée
        image={page.image || undefined}
        banner={page.image ? undefined : banner}
      />

      {/* ===== Barre de la boutique : recherche + panier (comme une boutique en ligne) ===== */}
      <BoutiqueTopBar searchQuery={filters.searchQuery} setSearchQuery={filters.setSearchQuery} />

      <Container className="mt-5 grid gap-5 lg:grid-cols-[260px_minmax(0,1fr)]">
        {/* Catégories (ordinateur) */}
        <CategorySidebar
          filters={filters}
          categoryCounts={categoryCounts}
          categories={categories}
          productsCount={products.length}
          onAskProduct={askProduct}
        />

        <div className="min-w-0 space-y-5">
          {/* Catégories (mobile) */}
          <div className="lg:hidden">
            <Chips items={categoryItems} value={filters.selectedCat} onChange={filters.setSelectedCat} />
          </div>

          {/* Meilleures ventes */}
          {bestSellers.length > 0 && (
            <section aria-labelledby="shop-best" className="rounded-2xl border border-ink-100 bg-white p-3 sm:p-4">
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
          <ProductResults
            filters={filters}
            loading={loading}
            products={products}
            filteredProducts={filteredProducts}
            activeCat={activeCat}
            card={card}
            onAskProduct={askProduct}
            loadError={loadError}
            onRetry={retry}
          />
        </div>
      </Container>

      <AddedToast cartState={cartState} openCart={openCart} />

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
          payment={
            <>
              <OrderPaymentStep result={expressResult} express />
              {expressResult.claimToken && (
                <GuestOrderFollowUp result={expressResult} onClose={() => setExpressResult(null)} />
              )}
            </>
          }
        />
      )}
    </div>
  );
};
