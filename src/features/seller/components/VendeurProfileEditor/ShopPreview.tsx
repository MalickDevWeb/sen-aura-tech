/** Aperçu de la fiche boutique telle que la voient les acheteurs. */
import React from "react";
import { MapPin, Store } from "lucide-react";
import { Badge, Card, Rating } from "@/shared/ui";

interface ShopPreviewProps {
  logo: string;
  shopName: string;
  category: string;
  address: string;
  region: string;
  description: string;
  guarantees: string[];
  isOpen: boolean;
  /** Note publique et nombre d'avis (null tant que la fiche n'est pas chargée). */
  rating?: { rating: number; reviewsCount: number } | null;
}

export const ShopPreview: React.FC<ShopPreviewProps> = ({
  logo,
  shopName,
  category,
  address,
  region,
  description,
  guarantees,
  isOpen,
  rating,
}) => (
  <aside className="min-w-0 space-y-3 xl:sticky xl:top-24">
    <p className="text-[13px] font-semibold text-ink-600">Aperçu vu par les acheteurs</p>
    <Card>
      <div className="flex items-start gap-3">
        {logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={logo}
            alt={`Logo ${shopName}`}
            className="h-14 w-14 shrink-0 rounded-2xl object-cover"
            referrerPolicy="no-referrer"
          />
        ) : (
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-navy-50 text-navy-700">
            <Store className="h-6 w-6" />
          </span>
        )}
        <div className="min-w-0">
          <p className="truncate text-[16px] font-bold text-navy-900">{shopName || "Nom de la boutique"}</p>
          <p className="truncate text-[12.5px] font-semibold text-gold-700">{category}</p>
          {rating && <ShopRating {...rating} />}
          <p className="mt-0.5 flex items-center gap-1 text-[12.5px] text-ink-600">
            <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{[address, region].filter(Boolean).join(", ")}</span>
          </p>
        </div>
      </div>
      {description && <p className="mt-3 line-clamp-3 text-[13.5px] text-ink-700">{description}</p>}
      {guarantees.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {guarantees.map((g) => (
            <Badge key={g} tone="gold">
              {g}
            </Badge>
          ))}
        </div>
      )}
      <div className="mt-4 border-t border-ink-100 pt-3">
        <Badge tone={isOpen ? "success" : "neutral"}>{isOpen ? "Ouverte" : "Fermée"}</Badge>
      </div>
    </Card>
  </aside>
);

/** Note du vendeur : étoiles et nombre d'avis, ou « Pas encore d'avis ». */
export const ShopRating: React.FC<{ rating: number; reviewsCount: number }> = ({ rating, reviewsCount }) =>
  reviewsCount > 0 ? (
    <Rating value={rating} count={reviewsCount} className="mt-0.5" />
  ) : (
    <p className="mt-0.5 text-[12.5px] text-ink-500">Pas encore d'avis</p>
  );
