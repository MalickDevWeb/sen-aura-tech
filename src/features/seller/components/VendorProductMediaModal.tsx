/**
 * Galerie médias d'un produit vendeur (photo/vidéo principale + photos complémentaires)
 * dans le Dialog partagé. Ouvert depuis « Produits & stocks ».
 */
import React, { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { ProductDTO } from "@/services/api/contract/types";
import { formatCurrency } from "@/config/constants";
import { Badge, Dialog } from "@/shared/ui";
import { productMedia, productPrice } from "../hooks/useVendorSpace";
import { MediaThumb, isVideoUrl } from "@/shared/components/workspace/MediaThumb";
import { videoPoster } from "@/shared/utils/media";

interface VendorProductMediaModalProps {
  product: ProductDTO | null;
  onClose: () => void;
  currency?: "FCFA" | "EUR";
}

export const VendorProductMediaModal: React.FC<VendorProductMediaModalProps> = ({
  product,
  onClose,
  currency = "FCFA",
}) => {
  const [idx, setIdx] = useState(0);
  useEffect(() => setIdx(0), [product?.id]);
  if (!product) return null;

  const p: any = product;
  const main = productMedia(p);
  const media = [
    ...(main
      ? [
          {
            url: main,
            video: isVideoUrl(main, p.mediaType),
            label: isVideoUrl(main, p.mediaType) ? "Vidéo principale" : "Photo principale",
          },
        ]
      : []),
    ...((p.galleryImages || []) as string[])
      .filter(Boolean)
      .map((url, i) => ({ url, video: false, label: `Photo ${i + 1}` })),
    ...(p.videoUrl && p.videoUrl !== main ? [{ url: p.videoUrl as string, video: true, label: "Vidéo" }] : []),
  ];
  const active = media[idx] ?? media[0];
  const go = (d: number) => setIdx((i) => (i + d + media.length) % media.length);
  const specs =
    p.specs && typeof p.specs === "object"
      ? Object.entries(p.specs as Record<string, unknown>).filter(([, v]) => typeof v === "string" && v)
      : [];
  const stock = p.stock;

  return (
    <Dialog
      open
      onClose={onClose}
      size="xl"
      title={p.name || p.title}
      description={[p.category, p.brand].filter(Boolean).join(" · ")}
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <div className="min-w-0 space-y-3 lg:col-span-3">
          <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-2xl bg-ink-50">
            {!active ? (
              <MediaThumb alt="Aucun média" size={64} />
            ) : active.video ? (
              <video
                poster={videoPoster(active.url) || undefined}
                key={active.url}
                src={active.url}
                controls
                playsInline
                className="h-full w-full bg-navy-950 object-contain"
              />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={active.url}
                alt={`${p.name} — ${active.label}`}
                className="h-full w-full object-contain"
                referrerPolicy="no-referrer"
              />
            )}
            {active && (
              <span className="absolute left-3 top-3 rounded-full bg-white px-2.5 py-1 text-[12px] font-semibold text-navy-900 shadow-card">
                {active.label}
              </span>
            )}
            {media.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => go(-1)}
                  aria-label="Média précédent"
                  className="absolute left-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white text-navy-900 shadow-card hover:bg-ink-100"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={() => go(1)}
                  aria-label="Média suivant"
                  className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white text-navy-900 shadow-card hover:bg-ink-100"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </>
            )}
          </div>
          {media.length > 1 && (
            <div className="flex gap-2">
              {media.map((m, i) => (
                <button
                  key={m.url + i}
                  type="button"
                  onClick={() => setIdx(i)}
                  aria-label={m.label}
                  aria-pressed={i === idx}
                  className={`rounded-xl ring-2 ring-offset-2 transition ${i === idx ? "ring-gold-500" : "ring-transparent hover:ring-ink-200"}`}
                >
                  <MediaThumb url={m.url} type={m.video ? "video" : "image"} alt={m.label} size={60} />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="min-w-0 space-y-4 lg:col-span-2">
          <div>
            <p className="text-[24px] font-extrabold text-navy-900">{formatCurrency(productPrice(p), currency)}</p>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <Badge tone={stock > 0 ? "success" : "danger"}>
                {stock > 0 ? `${stock} en stock` : "Rupture de stock"}
              </Badge>
              <span className="text-[12.5px] text-ink-500">Réf. {p.id}</span>
            </div>
          </div>
          {p.description && <p className="text-[14px] leading-relaxed text-ink-700">{p.description}</p>}
          {specs.length > 0 && (
            <div>
              <h3 className="mb-2 text-[14px] font-bold text-navy-900">Fiche technique</h3>
              <dl className="divide-y divide-ink-100 rounded-2xl border border-ink-100">
                {specs.map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-3 px-4 py-2.5 text-[13.5px]">
                    <dt className="text-ink-600">{k}</dt>
                    <dd className="text-right font-semibold text-navy-900">{String(v)}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>
      </div>
    </Dialog>
  );
};
