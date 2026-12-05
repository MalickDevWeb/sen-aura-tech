/** Morceaux communs aux deux présentations de la carte produit (grille et liste). */
import React from "react";
import { Heart, Play, PlayCircle, ShieldCheck, Star } from "lucide-react";
import type { ProductDTO } from "@/services/api/contract/types";
import { Badge } from "@/shared/ui";
import { useFavorites } from "../hooks/useFavorites";
import { ProductThumb, coverIsVideo } from "./ProductThumb";

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500";

/** Cœur « Ajouter aux favoris » (favoris gardés dans ce navigateur). */
export const FavoriteButton: React.FC<{ prod: ProductDTO; className?: string }> = ({ prod, className = "" }) => {
  const { isFavorite, toggleFavorite } = useFavorites();
  const on = isFavorite(prod.id);
  return (
    <button
      type="button"
      onClick={() => toggleFavorite(prod.id)}
      aria-pressed={on}
      aria-label={`${on ? "Retirer des favoris" : "Ajouter aux favoris"} : ${prod.name}`}
      title={on ? "Retirer des favoris" : "Ajouter aux favoris"}
      className={`flex h-9 w-9 items-center justify-center rounded-full bg-white shadow-card transition-colors hover:bg-ink-100 ${FOCUS} ${className}`}
    >
      <Heart
        className={`h-[18px] w-[18px] ${on ? "fill-current text-danger-500" : "text-navy-900"}`}
        aria-hidden="true"
      />
    </button>
  );
};

/** Image cliquable (ouvre le détail), badges, favori et pastille vidéo. */
export const CardMedia: React.FC<{
  prod: ProductDTO;
  outOfStock: boolean;
  onQuickView: (p: ProductDTO) => void;
  className?: string;
}> = ({ prod, outOfStock, onQuickView, className = "" }) => {
  // Couverture vidéo : grand ▶ au centre de sa miniature (comme sur YouTube) ; vidéo en plus des photos : pastille.
  const videoCover = coverIsVideo(prod);
  const hasVideo = videoCover || !!prod.videoUrl;
  return (
    <div className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => onQuickView(prod)}
        aria-label={`Voir le détail : ${prod.name}`}
        className={`block h-full w-full overflow-hidden rounded-xl bg-ink-50 ${FOCUS}`}
      >
        <ProductThumb
          product={prod}
          fit="auto"
          className="h-full w-full transition-transform duration-300 group-hover:scale-105"
        />
      </button>
      <span className="pointer-events-none absolute left-2 top-2 flex flex-wrap gap-1">
        {prod.featured && (
          // Sur la photo, le badge reste opaque en mode sombre (le fond or translucide y serait illisible)
          <Badge tone="gold" className="dark:bg-gold-500 dark:text-navy-950">
            Top vente
          </Badge>
        )}
        {outOfStock && <Badge tone="danger">Rupture</Badge>}
      </span>
      <FavoriteButton prod={prod} className="absolute right-2 top-2" />
      {videoCover && (
        <span className="pointer-events-none absolute inset-0 flex items-center justify-center" title="Vidéo">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-navy-950/70 text-on-strong shadow-raised">
            <Play className="ml-0.5 h-5 w-5 fill-current" aria-label="Vidéo" />
          </span>
        </span>
      )}
      {hasVideo && !videoCover && (
        <span
          className="pointer-events-none absolute bottom-2 right-2 flex h-7 w-7 items-center justify-center rounded-full bg-navy-900/85 text-on-strong"
          title="Vidéo disponible"
        >
          <PlayCircle className="h-4 w-4" aria-label="Vidéo disponible" />
        </span>
      )}
    </div>
  );
};

/** Note moyenne et nombre d'avis ; rien tant que le produit n'a pas d'avis. */
export const RatingLine: React.FC<{ prod: ProductDTO }> = ({ prod }) => {
  if (!prod.rating) return null;
  const note = prod.rating.toFixed(1);
  const count = prod.reviewsCount ?? 0;
  return (
    <p className="flex items-center gap-1 text-[12.5px]">
      <Star className="h-3.5 w-3.5 shrink-0 fill-current text-gold-500" aria-hidden="true" />
      <span className="sr-only">
        Note {note} sur 5{count > 0 ? `, ${count} avis` : ""}
      </span>
      <span aria-hidden="true" className="font-bold text-navy-900">
        {note}
      </span>
      {count > 0 && (
        <span aria-hidden="true" className="text-ink-500">
          ({count} avis)
        </span>
      )}
    </p>
  );
};

/** Vendeur du produit (boutique vérifiée de la place de marché). */
export const VendorLine: React.FC<{ prod: ProductDTO }> = ({ prod }) =>
  prod.vendorName ? (
    <p className="flex min-w-0 items-center gap-1 text-[12.5px] text-ink-600">
      <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-navy-700" aria-hidden="true" />
      <span className="sr-only">Vendu par</span>
      <span className="truncate">{prod.vendorName}</span>
    </p>
  ) : null;

/** Alerte de stock (rupture ou derniers articles) ; rien si le stock est confortable. */
export const StockLine: React.FC<{ stock: number }> = ({ stock }) =>
  stock <= 0 ? (
    <p className="text-[12px] font-semibold text-danger-500">Indisponible</p>
  ) : stock <= 3 ? (
    <p className="text-[12px] font-semibold text-gold-700">Plus que {stock} en stock</p>
  ) : null;
