import React from "react";
import { Search } from "lucide-react";
import { Container } from "@/shared/ui";

/**
 * Barre de la boutique : nom et recherche. Le panier est dans l'en-tête du site (« Panier » à la place de
 * « Boutique » sur cette page), toujours visible au défilement.
 */
export const BoutiqueTopBar: React.FC<{
  searchQuery: string;
  setSearchQuery: (q: string) => void;
}> = ({ searchQuery, setSearchQuery }) => (
  <div className="border-b border-ink-100 bg-white">
    <Container className="flex flex-wrap items-center gap-3 py-4 sm:flex-nowrap sm:gap-5">
      {/* Le titre de page (h1) est dans la bannière au-dessus ; sur ordinateur elle l'affiche déjà */}
      <p className="font-display text-[22px] font-extrabold text-navy-900 sm:text-[24px] lg:hidden">
        Boutique<span className="hidden text-gold-600 sm:inline"> SEN AURA</span>
      </p>
      <form
        role="search"
        onSubmit={(e) => e.preventDefault()}
        className="order-last flex min-w-0 basis-full sm:order-none sm:basis-auto sm:flex-1"
      >
        <label htmlFor="shop-search" className="sr-only">
          Rechercher un produit
        </label>
        <div className="flex h-11 w-full items-center rounded-full border-2 border-navy-900 bg-white pl-4 focus-within:border-gold-500">
          <Search className="h-4 w-4 shrink-0 text-ink-500" aria-hidden="true" />
          <input
            id="shop-search"
            type="search"
            value={searchQuery}
            maxLength={80}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Rechercher un ordinateur, une caméra, un kit solaire…"
            className="h-full min-w-0 flex-1 bg-transparent px-3 text-[14.5px] text-navy-900 placeholder:text-ink-400 focus:outline-none"
          />
          <button
            type="submit"
            className="mr-1 hidden h-9 items-center rounded-full bg-navy-900 px-5 text-[13.5px] font-bold text-on-strong hover:bg-navy-800 sm:flex"
          >
            Rechercher
          </button>
        </div>
      </form>
    </Container>
  </div>
);
