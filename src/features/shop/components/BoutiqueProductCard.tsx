import React from "react";
import { Package, PlayCircle, ShoppingCart, Zap } from "lucide-react";
import type { ProductDTO } from "@/services/api/contract/types";
import { Badge, Button, PriceDisplay } from "@/shared/ui";
import { CatalogCard } from "@/shared/components/catalog";

interface BoutiqueProductCardProps {
  prod: ProductDTO;
  onQuickView: (p: ProductDTO) => void;
  onExpressOrder: (p: ProductDTO) => void;
  onAddToCart: (p: ProductDTO) => void;
}

export const productImage = (p: ProductDTO) => {
  const main = p.mainMediaUrl && p.mediaType !== "video" && !/\.mp4|video\//.test(p.mainMediaUrl) ? p.mainMediaUrl : "";
  return main || p.image || p.galleryImages?.[0] || "";
};

export const ProductThumb: React.FC<{ product: ProductDTO; className?: string }> = ({ product, className = "" }) => {
  const src = productImage(product);
  return src ? (
    <img src={src} alt={product.name} loading="lazy" referrerPolicy="no-referrer" className={`object-contain ${className}`} />
  ) : (
    <span className={`flex items-center justify-center text-ink-300 ${className}`} aria-hidden="true">
      <Package className="h-1/3 w-1/3" />
    </span>
  );
};

/** Carte produit : visuel, marque, nom, prix, « Ajouter au panier » + commande express. */
export const BoutiqueProductCard: React.FC<BoutiqueProductCardProps> = ({ prod, onQuickView, onExpressOrder, onAddToCart }) => {
  const outOfStock = Number(prod.stock) <= 0;
  const hasVideo = prod.mediaType === "video" || !!prod.videoUrl;
  return (
    <CatalogCard
      media={
        <button
          type="button"
          onClick={() => onQuickView(prod)}
          aria-label={`Voir le détail : ${prod.name}`}
          className="relative block aspect-[4/3] w-full overflow-hidden bg-ink-50"
        >
          <ProductThumb product={prod} className="h-full w-full p-3 transition-transform duration-300 group-hover:scale-105 sm:p-5" />
          <span className="absolute left-2 top-2 flex flex-wrap gap-1 sm:left-3 sm:top-3">
            {prod.featured && <Badge tone="gold">Top vente</Badge>}
            {outOfStock && <Badge tone="danger">Rupture</Badge>}
          </span>
          {hasVideo && (
            <span className="absolute bottom-2 right-2 flex h-7 w-7 items-center justify-center rounded-full bg-navy-900/85 text-on-strong" title="Vidéo disponible">
              <PlayCircle className="h-4 w-4" aria-label="Vidéo disponible" />
            </span>
          )}
        </button>
      }
      footer={
        <div className="flex items-center gap-1.5">
          <Button
            variant="secondary"
            size="sm"
            fullWidth
            className="min-w-0 px-3"
            disabled={outOfStock}
            icon={<ShoppingCart className="h-4 w-4 shrink-0" />}
            onClick={() => onAddToCart(prod)}
            aria-label={`Ajouter ${prod.name} au panier`}
          >
            <span className="sm:hidden">Ajouter</span>
            <span className="hidden sm:inline">Ajouter au panier</span>
          </Button>
          <button
            type="button"
            onClick={() => onExpressOrder(prod)}
            disabled={outOfStock}
            title="Commande express"
            aria-label={`Commande express : ${prod.name}`}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-ink-200 text-navy-900 transition-colors hover:border-navy-900 hover:bg-ink-50 disabled:opacity-40"
          >
            <Zap className="h-4 w-4" />
          </button>
        </div>
      }
    >
      <p className="truncate text-[11.5px] font-semibold uppercase tracking-[0.08em] text-ink-500">{prod.brand || prod.category}</p>
      <h3 className="mt-0.5">
        <button type="button" onClick={() => onQuickView(prod)} className="line-clamp-2 text-left text-[14px] font-bold leading-snug text-navy-900 hover:underline sm:text-[15px]">
          {prod.name}
        </button>
      </h3>
      <PriceDisplay amountFcfa={prod.priceFCFA} className="mt-1.5 block text-[15px] sm:text-[17px]" />
    </CatalogCard>
  );
};
