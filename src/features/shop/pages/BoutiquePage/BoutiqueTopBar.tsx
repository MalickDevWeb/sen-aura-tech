import React from "react";
import { Headphones, Search, ShieldCheck, ShoppingCart, Truck, Wallet } from "lucide-react";
import { Container } from "@/shared/ui";

/** Barre de la boutique : nom, recherche, panier et promesses. */
export const BoutiqueTopBar: React.FC<{
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  cartCount: number;
  openCart: () => void;
}> = ({ searchQuery, setSearchQuery, cartCount, openCart }) => (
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
      <button
        type="button"
        onClick={openCart}
        aria-label={`Ouvrir le panier (${cartCount} article${cartCount > 1 ? "s" : ""})`}
        className="relative hidden h-11 shrink-0 items-center gap-2 rounded-full bg-gold-500 px-4 text-[14px] font-bold text-navy-950 transition-colors hover:bg-gold-400 sm:inline-flex"
      >
        <ShoppingCart className="h-5 w-5" aria-hidden="true" />
        <span className="hidden sm:inline">Panier</span>
        {cartCount > 0 && (
          <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-navy-900 px-1.5 text-[12px] font-bold text-on-strong">
            {cartCount}
          </span>
        )}
      </button>
    </Container>
    {/* Promesses */}
    <div className="border-t border-ink-100 bg-navy-900">
      <Container>
        <ul className="no-scrollbar flex gap-6 overflow-x-auto py-2 text-[12.5px] font-semibold text-on-strong">
          {[
            { icon: Truck, text: "Livraison partout au Sénégal" },
            { icon: Wallet, text: "Paiement Wave ou Orange Money" },
            { icon: ShieldCheck, text: "Produits neufs et garantis" },
            { icon: Headphones, text: "Conseil d'un technicien" },
          ].map((x) => {
            const Icon = x.icon;
            return (
              <li key={x.text} className="flex shrink-0 items-center gap-1.5">
                <Icon className="h-4 w-4 text-gold-500" aria-hidden="true" /> {x.text}
              </li>
            );
          })}
        </ul>
      </Container>
    </div>
  </div>
);
