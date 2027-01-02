import React, { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, CreditCard, ShieldCheck, ShoppingCart, Truck, Zap } from "lucide-react";
import type { ProductDTO } from "@/services/api/contract/types";
import { Badge, Button, Dialog, PriceDisplay } from "@/shared/ui";
import { QuantityStepper } from "@/shared/components/catalog";
import { ProductThumb } from "./ProductThumb";
import { cloudinaryImage, videoPoster } from "@/shared/utils/media";
import { mediaOf } from "./productMediaList";
import { MediaThumb } from "@/shared/components/workspace/MediaThumb";
import { ShareRow } from "@/shared/components/ShareButtons";
import { pathForTab, SITE_ORIGIN } from "@/shared/routes";

const productUrl = (id: string) => `${SITE_ORIGIN}${pathForTab("boutique", { produit: id })}`;

interface BoutiqueProductDetailProps {
  product: ProductDTO | null;
  onClose: () => void;
  onAddToCart: (p: ProductDTO, quantity: number) => void;
  onExpressOrder: (p: ProductDTO) => void;
}

/** Fiche produit : galerie photo/vidéo, description, caractéristiques, quantité, ajout au panier. */
export const BoutiqueProductDetail: React.FC<BoutiqueProductDetailProps> = ({
  product,
  onClose,
  onAddToCart,
  onExpressOrder,
}) => {
  const [qty, setQty] = useState(1);
  const [idx, setIdx] = useState(0);
  useEffect(() => {
    setQty(1);
    setIdx(0);
  }, [product?.id]);

  const media = product ? mediaOf(product) : [];
  const active = media[idx];
  const stock = Number(product?.stock) || 0;
  const specs = Object.entries(product?.specs || {}).filter(([, v]) => v);

  return (
    <Dialog open={!!product} onClose={onClose} size="xl" bare>
      {product && (
        <div className="grid md:grid-cols-2">
          {/* Galerie */}
          <div className="bg-ink-50 p-4 sm:p-6">
            <div className="relative flex aspect-square items-center justify-center overflow-hidden rounded-2xl bg-white">
              {active?.type === "video" ? (
                <video
                  src={active.url}
                  poster={videoPoster(active.url) || undefined}
                  controls
                  playsInline
                  className="h-full w-full bg-navy-950 object-contain"
                />
              ) : active ? (
                <img
                  src={cloudinaryImage(active.url, 1200)}
                  alt={product.name}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-contain p-4"
                />
              ) : (
                <ProductThumb product={product} width={1200} className="h-full w-full" />
              )}
              {media.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Visuel précédent"
                    onClick={() => setIdx((i) => (i - 1 + media.length) % media.length)}
                    className="absolute left-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-navy-900 shadow-card hover:bg-white"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Visuel suivant"
                    onClick={() => setIdx((i) => (i + 1) % media.length)}
                    className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-navy-900 shadow-card hover:bg-white"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </>
              )}
            </div>
            {media.length > 1 && (
              <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
                {media.map((m, i) => (
                  <button
                    key={m.url + i}
                    type="button"
                    onClick={() => setIdx(i)}
                    aria-label={`Visuel ${i + 1}${m.type === "video" ? " (vidéo)" : ""}`}
                    aria-pressed={i === idx}
                    className={`flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border-2 bg-white ${
                      i === idx ? "border-gold-500" : "border-transparent hover:border-ink-200"
                    }`}
                  >
                    {m.type === "video" ? (
                      <MediaThumb url={m.url} type="video" alt="Vidéo" size={64} />
                    ) : (
                      <img
                        src={cloudinaryImage(m.url, 160)}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-contain p-1"
                      />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Informations */}
          <div className="flex min-w-0 flex-col p-5 sm:p-7">
            <div className="flex flex-wrap items-center gap-2 pr-10">
              <Badge tone="info">{product.category}</Badge>
              {product.featured && <Badge tone="gold">Top vente</Badge>}
            </div>
            {product.brand && (
              <p className="mt-3 text-[12px] font-semibold uppercase tracking-[0.08em] text-ink-500">{product.brand}</p>
            )}
            <h2 className="mt-0.5 font-display text-[22px] font-extrabold leading-tight text-navy-900 wrap-anywhere sm:text-[26px]">
              {product.name}
            </h2>
            <PriceDisplay amountFcfa={product.priceFCFA} className="mt-3 block text-[26px]" />
            <p className={`mt-1 text-[13px] font-semibold ${stock > 0 ? "text-success-500" : "text-danger-500"}`}>
              {stock > 0 ? `En stock · ${stock} disponible${stock > 1 ? "s" : ""}` : "Rupture de stock"}
            </p>

            {product.description && (
              <p className="mt-4 text-[14px] leading-relaxed text-ink-700 wrap-anywhere">{product.description}</p>
            )}

            {specs.length > 0 && (
              <dl className="mt-4 divide-y divide-ink-100 rounded-2xl border border-ink-100 text-[13px]">
                {specs.slice(0, 6).map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4 px-4 py-2">
                    <dt className="text-ink-600">{k}</dt>
                    <dd className="min-w-0 text-right font-semibold text-navy-900 wrap-anywhere">{String(v)}</dd>
                  </div>
                ))}
              </dl>
            )}

            <div className="mt-6 flex items-center justify-between gap-3">
              <span className="text-[14px] font-semibold text-navy-900">Quantité</span>
              <QuantityStepper
                value={qty}
                onDecrement={() => setQty((q) => Math.max(1, q - 1))}
                onIncrement={() => setQty((q) => q + 1)}
                max={stock > 0 ? stock : 1}
              />
            </div>

            {/* Côte à côte s'il y a la place, sinon l'un sous l'autre : jamais de bouton qui déborde. */}
            <div className="mt-4 flex flex-wrap gap-2">
              <Button
                variant="secondary"
                size="lg"
                className="min-w-[13rem] flex-1"
                disabled={stock <= 0}
                icon={<ShoppingCart className="h-5 w-5" />}
                onClick={() => onAddToCart(product, qty)}
              >
                Ajouter au panier
              </Button>
              <Button
                variant="outline"
                size="lg"
                className="min-w-[13rem] flex-1"
                disabled={stock <= 0}
                icon={<Zap className="h-4 w-4" />}
                onClick={() => onExpressOrder(product)}
              >
                Commande express
              </Button>
            </div>

            <ul className="mt-6 grid gap-2 text-[12.5px] text-ink-600 sm:grid-cols-3">
              <li className="flex items-center gap-1.5">
                <Truck className="h-4 w-4 shrink-0 text-gold-600" aria-hidden="true" /> Livraison 24/48 h
              </li>
              <li className="flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 shrink-0 text-gold-600" aria-hidden="true" /> Garantie constructeur
              </li>
              <li className="flex items-center gap-1.5">
                <CreditCard className="h-4 w-4 shrink-0 text-gold-600" aria-hidden="true" /> Wave · Orange Money
              </li>
            </ul>
            <ShareRow
              className="mt-4 border-t border-ink-100 pt-3"
              url={productUrl(product.id)}
              subject={`le produit « ${product.name} »`}
              text={`${product.name} (${product.priceFCFA.toLocaleString("fr-FR")} FCFA) sur la Boutique SEN AURA TECH :`}
            />
          </div>
        </div>
      )}
    </Dialog>
  );
};
