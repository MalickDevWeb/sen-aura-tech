/** Aperçu de la fiche produit telle qu'elle apparaîtra dans la boutique. */
import React from "react";
import { formatCurrency } from "@/config/constants";
import { Badge, Card } from "@/shared/ui";
import { MediaThumb } from "@/shared/components/workspace/MediaThumb";
import { videoPoster } from "@/shared/utils/media";
import type { VendorProductForm } from "./useVendorProductForm";

export const ProductPreviewAside: React.FC<{ form: VendorProductForm; currency: "FCFA" | "EUR" }> = ({
  form,
  currency,
}) => {
  const { mainMediaUrl, mediaType, gallery, video, category, title, brand, previewPrice, stock, warranty, delivery } =
    form;
  return (
    <aside className="min-w-0 space-y-3 xl:sticky xl:top-24">
      <p className="text-[13px] font-semibold text-ink-600">Aperçu de la fiche boutique</p>
      <Card padding="none" className="overflow-hidden">
        <div className="flex aspect-[4/3] items-center justify-center bg-ink-50">
          {mainMediaUrl ? (
            mediaType === "video" ? (
              <video
                src={mainMediaUrl}
                poster={videoPoster(mainMediaUrl) || undefined}
                className="h-full w-full object-cover"
                controls
                playsInline
              />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={mainMediaUrl} alt="" className="h-full w-full object-cover" referrerPolicy="no-referrer" />
            )
          ) : (
            <MediaThumb alt="Aucun média" size={56} />
          )}
        </div>
        {(gallery.length > 0 || video) && (
          <div className="flex gap-2 px-4 pt-3">
            {gallery.map((g) => (
              <MediaThumb key={g} url={g} alt="Photo complémentaire" size={44} />
            ))}
            {video && <MediaThumb url={video} type="video" alt="Vidéo du produit" size={44} />}
          </div>
        )}
        <div className="space-y-1.5 p-4">
          <p className="text-[12px] font-semibold text-gold-700">{category}</p>
          <p className="text-[15px] font-bold leading-snug text-navy-900">{title || "Nom du produit"}</p>
          {brand && <p className="text-[12.5px] text-ink-600">{brand}</p>}
          <div className="flex items-center justify-between gap-2 pt-1">
            <span className="text-[17px] font-extrabold text-navy-900">
              {previewPrice > 0 ? formatCurrency(previewPrice, currency) : "—"}
            </span>
            <Badge tone={Number(stock) > 0 ? "success" : "danger"}>
              {Number(stock) > 0 ? `${stock} en stock` : "Rupture"}
            </Badge>
          </div>
          {(warranty || delivery) && (
            <p className="text-[12.5px] text-ink-600">
              {[warranty && `Garantie ${warranty}`, delivery && `Livraison ${delivery}`].filter(Boolean).join(" · ")}
            </p>
          )}
        </div>
      </Card>
    </aside>
  );
};
