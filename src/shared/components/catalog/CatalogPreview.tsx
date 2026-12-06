/**
 * Aperçu d'un catalogue sur l'accueil mobile (quelques produits, quelques pros) : titre, lien « Voir tout » et
 * contenu. Un seul gabarit pour la Boutique et la Marketplace.
 */
import React from "react";
import { ArrowRight } from "lucide-react";

export const CatalogPreview: React.FC<{
  /** Identifiant du titre (section nommée pour les lecteurs d'écran) */
  id: string;
  title: string;
  onSeeAll: () => void;
  children: React.ReactNode;
  className?: string;
}> = ({ id, title, onSeeAll, children, className = "" }) => (
  <section aria-labelledby={id} className={className}>
    <div className="flex items-center justify-between gap-3">
      <h2 id={id} className="font-display text-[18px] font-extrabold text-navy-900">
        {title}
      </h2>
      <button
        type="button"
        onClick={onSeeAll}
        aria-label={`Voir tout : ${title}`}
        className="-mr-2 inline-flex min-h-11 items-center gap-1 rounded-xl px-2 text-[13.5px] font-bold text-gold-800 transition-colors hover:text-navy-900"
      >
        Voir tout <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
    <div className="mt-2">{children}</div>
  </section>
);
