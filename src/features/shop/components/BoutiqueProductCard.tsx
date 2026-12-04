import React from "react";
import { ShoppingCart } from "lucide-react";
import type { ProductDTO } from "@/services/api/contract/types";
import { Button, PriceDisplay } from "@/shared/ui";
import { CardMedia, RatingLine, StockLine, VendorLine } from "./ProductCardParts";

export type ProductCardLayout = "grid" | "list";

interface BoutiqueProductCardProps {
  prod: ProductDTO;
  onQuickView: (p: ProductDTO) => void;
  onExpressOrder: (p: ProductDTO) => void;
  onAddToCart: (p: ProductDTO) => void;
  /** Grille (par défaut) : carte verticale ; liste : carte horizontale, empilée sur mobile. */
  layout?: ProductCardLayout;
}

const CardTitle: React.FC<{ prod: ProductDTO; onQuickView: (p: ProductDTO) => void; className?: string }> = ({
  prod,
  onQuickView,
  className = "",
}) => (
  <h3>
    <button
      type="button"
      onClick={() => onQuickView(prod)}
      className={`line-clamp-2 text-left font-semibold leading-snug text-navy-900 hover:text-gold-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500 ${className}`}
    >
      {prod.name}
    </button>
  </h3>
);

const AddToCart: React.FC<{ prod: ProductDTO; outOfStock: boolean; onAddToCart: (p: ProductDTO) => void }> = ({
  prod,
  outOfStock,
  onAddToCart,
}) => (
  <Button
    variant="secondary"
    size="sm"
    fullWidth
    disabled={outOfStock}
    icon={<ShoppingCart className="h-4 w-4 shrink-0" aria-hidden="true" />}
    onClick={() => onAddToCart(prod)}
    aria-label={`Ajouter ${prod.name} au panier`}
  >
    <span className="sm:hidden">Ajouter</span>
    <span className="hidden sm:inline">Ajouter au panier</span>
  </Button>
);

/**
 * Carte produit façon boutique en ligne : grande image (détourage en entier, photo en plein cadre), favori, nom,
 * prix, note, vendeur et bouton « Ajouter au panier ». L'image et le nom ouvrent le détail (commande express).
 */
export const BoutiqueProductCard: React.FC<BoutiqueProductCardProps> = ({
  prod,
  onQuickView,
  onAddToCart,
  layout = "grid",
}) => {
  const stock = Number(prod.stock);
  const outOfStock = stock <= 0;
  const media = { prod, outOfStock, onQuickView };

  if (layout === "list") {
    return (
      <article className="group flex flex-col gap-3 rounded-2xl border border-ink-100 bg-white p-3 transition-shadow duration-200 hover:shadow-raised sm:flex-row sm:items-center sm:gap-5">
        <CardMedia {...media} className="aspect-[4/3] w-full shrink-0 sm:aspect-square sm:w-40 lg:w-44" />
        <div className="min-w-0 flex-1 space-y-1.5">
          {prod.category && (
            <p className="text-[12px] font-semibold uppercase tracking-wide text-ink-500">{prod.category}</p>
          )}
          <CardTitle prod={prod} onQuickView={onQuickView} className="text-[15px] sm:text-[16px]" />
          {prod.description && <p className="line-clamp-2 text-[13px] text-ink-600">{prod.description}</p>}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <RatingLine prod={prod} />
            <VendorLine prod={prod} />
          </div>
        </div>
        <div className="flex shrink-0 flex-col gap-2 sm:w-48 sm:items-end">
          <PriceDisplay amountFcfa={prod.priceFCFA} className="text-[19px]" />
          <StockLine stock={stock} />
          <AddToCart prod={prod} outOfStock={outOfStock} onAddToCart={onAddToCart} />
        </div>
      </article>
    );
  }

  return (
    <article className="group flex h-full flex-col rounded-2xl border border-ink-100 bg-white p-2.5 transition-shadow duration-200 hover:shadow-raised">
      <CardMedia {...media} className="aspect-square w-full" />
      <div className="flex flex-1 flex-col gap-1 px-1 pt-3">
        <CardTitle prod={prod} onQuickView={onQuickView} className="min-h-[2.6em] text-[13.5px] sm:text-[14.5px]" />
        <PriceDisplay amountFcfa={prod.priceFCFA} className="text-[16px] sm:text-[18px]" />
        <RatingLine prod={prod} />
        <VendorLine prod={prod} />
        <StockLine stock={stock} />
        <div className="mt-auto pt-2">
          <AddToCart prod={prod} outOfStock={outOfStock} onAddToCart={onAddToCart} />
        </div>
      </div>
    </article>
  );
};
