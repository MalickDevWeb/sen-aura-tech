import React from "react";
import { Package, PlayCircle, ShoppingCart } from "lucide-react";
import type { ProductDTO } from "@/services/api/contract/types";
import { Badge, Button, PriceDisplay } from "@/shared/ui";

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
    <img
      src={src}
      alt={product.name}
      loading="lazy"
      referrerPolicy="no-referrer"
      className={`object-contain ${className}`}
    />
  ) : (
    <span className={`flex items-center justify-center text-ink-300 ${className}`} aria-hidden="true">
      <Package className="h-1/3 w-1/3" />
    </span>
  );
};

/**
 * Carte produit façon boutique en ligne : image 4:3 sur fond blanc, nom sur deux lignes, prix en gras, bouton « Ajouter au panier ».
 * Toute la carte ouvre le détail (où se trouve aussi la commande express).
 */
export const BoutiqueProductCard: React.FC<BoutiqueProductCardProps> = ({ prod, onQuickView, onAddToCart }) => {
  const outOfStock = Number(prod.stock) <= 0;
  const hasVideo = prod.mediaType === "video" || !!prod.videoUrl;
  const lowStock = !outOfStock && Number(prod.stock) > 0 && Number(prod.stock) <= 3;
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-xl bg-white ring-1 ring-ink-100 transition-shadow duration-200 hover:shadow-raised">
      <button
        type="button"
        onClick={() => onQuickView(prod)}
        aria-label={`Voir le détail : ${prod.name}`}
        className="relative block aspect-[4/3] w-full overflow-hidden bg-white"
      >
        <ProductThumb
          product={prod}
          className="h-full w-full p-3 transition-transform duration-300 group-hover:scale-105"
        />
        <span className="absolute left-2 top-2 flex flex-wrap gap-1">
          {prod.featured && <Badge tone="gold">Top vente</Badge>}
          {outOfStock && <Badge tone="danger">Rupture</Badge>}
        </span>
        {hasVideo && (
          <span
            className="absolute bottom-2 right-2 flex h-7 w-7 items-center justify-center rounded-full bg-navy-900/85 text-on-strong"
            title="Vidéo disponible"
          >
            <PlayCircle className="h-4 w-4" aria-label="Vidéo disponible" />
          </span>
        )}
      </button>
      <div className="flex flex-1 flex-col px-3 pb-3 pt-2">
        <h3>
          <button
            type="button"
            onClick={() => onQuickView(prod)}
            className="line-clamp-2 min-h-[2.6em] text-left text-[13.5px] leading-snug text-navy-900 hover:text-gold-700 sm:text-[14px]"
          >
            {prod.name}
          </button>
        </h3>
        <PriceDisplay amountFcfa={prod.priceFCFA} className="mt-1 block text-[16px] font-extrabold sm:text-[17px]" />
        <p
          className={`mt-0.5 text-[12px] ${outOfStock ? "text-danger-500" : lowStock ? "font-semibold text-gold-700" : "text-ink-500"}`}
        >
          {outOfStock ? "Indisponible" : lowStock ? `Plus que ${prod.stock} en stock` : prod.brand || "En stock"}
        </p>
        <div className="mt-auto pt-3">
          <Button
            variant="secondary"
            size="sm"
            fullWidth
            disabled={outOfStock}
            icon={<ShoppingCart className="h-4 w-4 shrink-0" />}
            onClick={() => onAddToCart(prod)}
            aria-label={`Ajouter ${prod.name} au panier`}
          >
            <span className="sm:hidden">Ajouter</span>
            <span className="hidden sm:inline">Ajouter au panier</span>
          </Button>
        </div>
      </div>
    </article>
  );
};
