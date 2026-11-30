import React, { useState } from "react";
import { CheckCircle2, PackageSearch, ShoppingCart, X } from "lucide-react";
import { CelebrationOverlay } from "@/shared/components/CelebrationOverlay";
import { useSiteNav } from "@/shared/state/SiteNavContext";
import { Button, Chips, CtaBand, cardClass } from "@/shared/ui";
import { CatalogLayout, InlineSelect, useCartCount } from "@/shared/components/catalog";
import { useBoutique, type ProductSort } from "../hooks/useBoutique";
import { BoutiqueProductCard } from "../components/BoutiqueProductCard";
import { BoutiqueProductDetail } from "../components/BoutiqueProductDetail";
import { BoutiqueExpressOrderModal } from "../components/BoutiqueExpressOrderModal";
import { BoutiqueTrustPillars } from "../components/BoutiqueTrustPillars";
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

  return (
    <>
      <CatalogLayout
        hero={{
          title: (
            <>
              Boutique <span className="text-gold-500">SEN AURA TECH</span>
            </>
          ),
          subtitle: "Matériel tech au meilleur prix : ordinateurs, caméras, réseaux, kits solaires et accessoires, livrés partout au Sénégal.",
          image: "/images/pages/boutique.webp",
          imageAlt: "Matériel informatique et équipements tech de la boutique",
          crumb: "Boutique",
        }}
        search={{ value: filters.searchQuery, onChange: filters.setSearchQuery, placeholder: "Rechercher un produit…" }}
        quickFilters={<Chips items={categoryItems} value={filters.selectedCat} onChange={filters.setSelectedCat} className="lg:hidden" />}
        filterGroups={[
          {
            id: "categorie",
            title: "Catégories",
            value: filters.selectedCat,
            onChange: filters.setSelectedCat,
            options: PRODUCT_CATEGORIES.map((c) => {
              const Icon = c.icon;
              return { value: c.id, label: c.label, icon: <Icon className="h-4 w-4" />, count: categoryCounts[c.id] ?? 0 };
            }),
          },
        ]}
        onResetFilters={filters.resetFilters}
        heading="Nos produits"
        resultCount={filteredProducts.length}
        resultNoun={["produit", "produits"]}
        toolbar={
          <>
            <InlineSelect
              value={filters.sortBy}
              onChange={(v) => filters.setSortBy(v as ProductSort)}
              options={PRODUCT_SORTS}
              label="Trier les produits"
              prefix="Trier par :"
            />
            <button
              type="button"
              onClick={openCart}
              aria-label={`Ouvrir le panier (${cartCount} article${cartCount > 1 ? "s" : ""})`}
              className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-navy-900 text-on-strong transition-colors hover:bg-navy-800"
            >
              <ShoppingCart className="h-4 w-4" />
              {cartCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-gold-500 px-1 text-[11px] font-bold text-navy-950">
                  {cartCount}
                </span>
              )}
            </button>
          </>
        }
        loading={loading}
        empty={{
          icon: <PackageSearch className="h-6 w-6" />,
          title: products.length === 0 ? "Le catalogue est en cours de mise à jour" : "Aucun produit ne correspond à votre recherche",
          text:
            products.length === 0
              ? "Nos nouveaux arrivages sont publiés très bientôt. Besoin d'un équipement précis ? Demandez-nous un devis."
              : "Modifiez votre recherche ou choisissez une autre catégorie.",
          action:
            products.length === 0 ? (
              <Button variant="secondary" size="sm" onClick={() => nav.openQuote("BOUTIQUE", "Demande de matériel")}>
                Demander un devis
              </Button>
            ) : undefined,
        }}
        gridClassName="grid grid-cols-2 gap-3 sm:gap-5 xl:grid-cols-3"
        footer={
          <div className="space-y-8">
            <BoutiqueTrustPillars />
            <CtaBand
              icon={<ShoppingCart className="h-6 w-6" />}
              title="Un équipement introuvable ?"
              text="Nous sourçons le matériel informatique, solaire ou réseau dont votre entreprise a besoin."
              action={
                <Button variant="secondary" onClick={() => nav.openQuote("BOUTIQUE", "Demande de matériel")}>
                  Demander un devis
                </Button>
              }
            />
          </div>
        }
      >
        {filteredProducts.map((prod) => (
          <BoutiqueProductCard
            key={prod.id}
            prod={prod}
            onQuickView={modals.setQuickViewProduct}
            onExpressOrder={startExpressOrder}
            onAddToCart={(p) => cartState.handleAddToCart(p)}
          />
        ))}
      </CatalogLayout>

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

      <BoutiqueExpressOrderModal product={expressProduct} onClose={() => setExpressProduct(null)} onOrdered={handleExpressOrdered} />

      {expressResult && (
        <CelebrationOverlay
          orderId={expressResult.order.id}
          totalFCFA={expressResult.order.totalFCFA}
          customerName={expressResult.order.userName}
          customerPhone={expressResult.order.customerPhone}
          paymentMethod={`${PAYMENT_LABELS[expressResult.payment.method]} — en attente de paiement`}
          deliveryCity={expressResult.order.shippingAddress}
          currency={nav.currency}
          items={expressResult.order.items.map((i) => ({ title: i.product.name, quantity: i.quantity, unitPriceFCFA: i.product.priceFCFA, totalFCFA: i.lineTotalFCFA }))}
          onClose={() => setExpressResult(null)}
        />
      )}
    </>
  );
};
