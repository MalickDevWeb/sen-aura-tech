/** Aperçu de la carte telle qu'affichée dans le portfolio. */
import React from "react";
import Image from "next/image";
import { ImagePlus } from "lucide-react";
import { Badge, Card, PriceDisplay } from "@/shared/ui";
import type { PortfolioFormState } from "./usePortfolioUploadForm";

export const PortfolioPreview: React.FC<{ f: PortfolioFormState }> = ({ f }) => {
  const { mainMediaUrl, mainMediaType, specialty, title, description, location, cost } = f;
  return (
    <aside className="lg:sticky lg:top-24 lg:col-span-2">
      <p className="mb-2 text-[12.5px] font-semibold uppercase tracking-[0.04em] text-ink-500">Aperçu</p>
      <Card padding="none" className="overflow-hidden">
        <div className="relative aspect-[4/3] bg-ink-100">
          {mainMediaUrl ? (
            mainMediaType === "video" ? (
              <video src={mainMediaUrl} controls playsInline className="h-full w-full object-cover" />
            ) : (
              <Image src={mainMediaUrl} alt="" fill unoptimized sizes="400px" className="object-cover" />
            )
          ) : (
            <span className="flex h-full items-center justify-center text-ink-400">
              <ImagePlus className="h-8 w-8" aria-hidden="true" />
            </span>
          )}
          <Badge tone="navy" className="absolute left-3 top-3">
            {specialty}
          </Badge>
        </div>
        <div className="p-4">
          <h4 className="text-[15px] font-bold text-navy-900">{title || "Intitulé de la réalisation"}</h4>
          <p className="mt-1 line-clamp-3 text-[13px] text-ink-600">
            {description || "Description des travaux réalisés."}
          </p>
          <div className="mt-3 flex items-center justify-between text-[13px] text-ink-600">
            <span>{location || "Zone d'intervention"}</span>
            <PriceDisplay amountFcfa={Number.isFinite(cost) && cost > 0 ? cost : null} />
          </div>
        </div>
      </Card>
    </aside>
  );
};
