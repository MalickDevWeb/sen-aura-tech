import React from "react";
import { ArrowRight, ChevronDown, Search, UserRound } from "lucide-react";
import { ICON_STROKE } from "@/shared/ui/IconTile";
import { ThemeToggle } from "@/shared/components/ThemeToggle";
import { CURRENCY_SWITCH_ENABLED } from "@/shared/state/SiteNavContext";
import type { NavEntry } from "../site-nav";

interface HeaderActionsProps {
  searchOpen: boolean;
  setSearchOpen: React.Dispatch<React.SetStateAction<boolean>>;
  shopEntry?: NavEntry;
  openCart: () => void;
  cartCount: number;
  currency: string;
  toggleCurrency: () => void;
  account: () => void;
  accountLabel: string;
  go: (tab: string) => void;
  /** Sur la page Contact, le bouton « Nous Contacter » est l'entrée active du menu */
  contactActive?: boolean;
}

/** Actions de l'en-tête : thème, recherche, panier, devise, espace client, contact. */
export const HeaderActions: React.FC<HeaderActionsProps> = ({
  searchOpen,
  setSearchOpen,
  shopEntry,
  openCart,
  cartCount,
  currency,
  toggleCurrency,
  account,
  accountLabel,
  go,
  contactActive,
}) => (
        <div className="flex items-center gap-1.5 sm:gap-2.5">
          <ThemeToggle className="hidden sm:inline-flex" />
          <button
            type="button"
            onClick={() => setSearchOpen((o) => !o)}
            aria-label="Rechercher"
            aria-expanded={searchOpen}
            className="flex h-10 w-10 items-center justify-center rounded-full text-navy-900 hover:bg-ink-100"
          >
            <Search className="h-[18px] w-[18px]" />
          </button>
          {shopEntry && (
            <button
              type="button"
              /* Mobile : ouvre le panier (l'onglet « Boutique » de la barre du bas mène déjà à la boutique) */
              onClick={openCart}
              aria-label={cartCount > 0 ? `Ouvrir le panier (${cartCount} article${cartCount > 1 ? "s" : ""} au panier)` : "Ouvrir le panier"}
              className="lg:hidden relative mr-1 flex h-10 w-10 items-center justify-center rounded-full bg-gold-500 text-navy-950 hover:bg-gold-400"
            >
              {shopEntry.icon && <shopEntry.icon className="h-[18px] w-[18px]" strokeWidth={ICON_STROKE} aria-hidden="true" />}
              {/* Compteur : reste dans l'écran (bouton décalé du bord) ; chiffre blanc via text-on-strong (le thème remappe text-white) */}
              {cartCount > 0 && (
                <span className="absolute -right-1 -top-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-navy-900 px-1 text-[10.5px] font-bold text-on-strong ring-2 ring-white">
                  {cartCount > 99 ? "99+" : cartCount}
                </span>
              )}
            </button>
          )}
          {CURRENCY_SWITCH_ENABLED && (
            <button
              type="button"
              onClick={toggleCurrency}
              aria-label={`Devise : ${currency}. Cliquer pour changer`}
              className="hidden sm:inline-flex h-10 items-center gap-1 rounded-full px-2 text-[13px] font-medium text-ink-600 hover:bg-ink-100 hover:text-navy-900"
            >
              {currency}
              <ChevronDown className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={account}
            aria-label={accountLabel}
            title={accountLabel}
            /* Sous 1280 px : icône seule (le libellé reste lu par les lecteurs d'écran) */
            className="hidden lg:inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-full border-2 border-navy-900 px-2.5 text-[13.5px] font-semibold text-navy-900 transition-colors hover:bg-ink-100 2xl:px-4"
          >
            <UserRound className="h-4 w-4" aria-hidden="true" /> <span className="hidden 2xl:inline">{accountLabel}</span>
          </button>
          <button
            type="button"
            onClick={() => go("contact")}
            aria-current={contactActive ? "page" : undefined}
            className={`hidden lg:inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-full bg-gold-500 px-5 text-[13.5px] font-semibold text-navy-950 transition-colors hover:bg-gold-400 ${contactActive ? "ring-2 ring-navy-900 ring-offset-2" : ""}`}
          >
            Contact <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
);
