import React, { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, CreditCard, ShieldCheck, ShoppingCart, Truck, Zap } from "lucide-react";
import type { ProductDTO } from "@/services/api/contract/types";
import { Badge, Button, Dialog, PriceDisplay } from "@/shared/ui";
import { QuantityStepper } from "@/shared/components/catalog";
import { ProductThumb } from "./BoutiqueProductCard";

interface BoutiqueProductDetailProps {
  product: ProductDTO | null;
  onClose: () => void;
  onAddToCart: (p: ProductDTO, quantity: number) => void;
  onExpressOrder: (p: ProductDTO) => void;
}

type Media = { url: string; type: "image" | "video" };

function mediaOf(p: ProductDTO): Media[] {
  const isVideo = (u?: string) => !!u && (p.mediaType === "video" || /\.mp4|video\//.test(u));
  const list: Media[] = [];
  if (p.mainMediaUrl) list.push({ url: p.mainMediaUrl, type: isVideo(p.mainMediaUrl) ? "video" : "image" });
  if (p.image && p.image !== p.mainMediaUrl) list.push({ url: p.image, type: "image" });
  (p.galleryImages || []).filter(Boolean).forEach((url) => list.push({ url, type: "image" }));
  if (p.videoUrl && p.videoUrl !== p.mainMediaUrl) list.push({ url: p.videoUrl, type: "video" });
  return list;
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
                <video src={active.url} controls playsInline className="h-full w-full bg-navy-950 object-contain" />
              ) : active ? (
                <img
                  src={active.url}
                  alt={product.name}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-contain p-4"
                />
              ) : (
                <ProductThumb product={product} className="h-full w-full" />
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
                      <span className="text-[11px] font-bold text-navy-900">Vidéo</span>
                    ) : (
                      <img
                        src={m.url}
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
          <div className="flex flex-col p-5 sm:p-7">
            <div className="flex flex-wrap items-center gap-2 pr-10">
              <Badge tone="info">{product.category}</Badge>
              {product.featured && <Badge tone="gold">Top vente</Badge>}
            </div>
            {product.brand && (
              <p className="mt-3 text-[12px] font-semibold uppercase tracking-[0.08em] text-ink-500">{product.brand}</p>
            )}
            <h2 className="mt-0.5 font-display text-[22px] font-extrabold leading-tight text-navy-900 sm:text-[26px]">
              {product.name}
            </h2>
            <PriceDisplay amountFcfa={product.priceFCFA} className="mt-3 block text-[26px]" />
            <p className={`mt-1 text-[13px] font-semibold ${stock > 0 ? "text-success-500" : "text-danger-500"}`}>
              {stock > 0 ? `En stock · ${stock} disponible${stock > 1 ? "s" : ""}` : "Rupture de stock"}
            </p>

            {product.description && (
              <p className="mt-4 text-[14px] leading-relaxed text-ink-700">{product.description}</p>
            )}

            {specs.length > 0 && (
              <dl className="mt-4 divide-y divide-ink-100 rounded-2xl border border-ink-100 text-[13px]">
                {specs.slice(0, 6).map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4 px-4 py-2">
                    <dt className="text-ink-600">{k}</dt>
                    <dd className="text-right font-semibold text-navy-900">{String(v)}</dd>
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

            <div className="mt-4 grid gap-2 sm:grid-cols-[1fr_auto]">
              <Button
                variant="secondary"
                size="lg"
                fullWidth
                disabled={stock <= 0}
                icon={<ShoppingCart className="h-5 w-5" />}
                onClick={() => onAddToCart(product, qty)}
              >
                Ajouter au panier
              </Button>
              <Button
                variant="outline"
                size="lg"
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
          </div>
        </div>
      )}
    </Dialog>
  );
};
