import React from "react";
import { ChevronDown } from "lucide-react";
import { ICON_STROKE, IconTile } from "@/shared/ui/IconTile";
import { isEntryActive, type NavEntry } from "../site-nav";

/** Affichage d'un lien selon la largeur d'écran (classes écrites en entier pour Tailwind). */
const DISPLAY: Record<NonNullable<NavEntry["showFrom"]> | "always", string> = {
  always: "inline-flex",
  xl: "hidden xl:inline-flex",
  "2xl": "hidden 2xl:inline-flex",
};
const display = (entry: NavEntry) => DISPLAY[entry.showFrom ?? "always"];

interface DesktopNavProps {
  nav: NavEntry[];
  activeTab: string;
  openMenu: string | null;
  setOpenMenu: React.Dispatch<React.SetStateAction<string | null>>;
  go: (tab: string) => void;
  cartCount: number;
  /** Sur la page Boutique, le lien mis en avant devient « Panier » et ouvre le panier. */
  openCart: () => void;
}

/** Navigation bureau : liens, menus déroulants et liens mis en avant (Marketplace, Boutique). */
export const DesktopNav: React.FC<DesktopNavProps> = ({
  nav,
  activeTab,
  openMenu,
  setOpenMenu,
  go,
  cartCount,
  openCart,
}) => {
  const linkClass = (active: boolean, entry?: NavEntry) =>
    `relative ${entry ? display(entry) : "inline-flex"} items-center gap-1 whitespace-nowrap py-2 text-[14.5px] transition-colors ${
      active
        ? "font-semibold text-navy-900 after:absolute after:-bottom-0.5 after:left-0 after:right-0 after:h-[3px] after:rounded-full after:bg-gold-500"
        : "font-medium text-navy-900/80 hover:text-navy-900"
    }`;

  /**
   * Lien mis en avant (Marketplace, Boutique) : pastille or et icône. Le lien du panier (Boutique) montre en plus le
   * nombre d'articles ; sur sa page, il devient « Panier » et ouvre le panier (l'en-tête reste visible au défilement).
   */
  const featuredLink = (entry: NavEntry, mobile = false) => {
    const Icon = entry.icon;
    const active = activeTab === entry.tab;
    const cartHere = !!entry.cart && active;
    const items = `${cartCount} article${cartCount > 1 ? "s" : ""}`;
    return (
      <button
        key={entry.label}
        type="button"
        onClick={() => (cartHere ? openCart() : go(entry.tab!))}
        aria-label={cartHere ? `Ouvrir le panier (${items})` : undefined}
        className={`relative ${display(entry)} items-center gap-1.5 whitespace-nowrap rounded-full border-2 font-semibold text-navy-900 transition-colors ${
          active ? "border-gold-500 bg-gold-500 text-navy-950" : "border-gold-400 bg-gold-100 hover:bg-gold-500 hover:text-navy-950"
        } ${mobile ? "mt-1 flex h-12 w-full justify-center text-[16px]" : "h-10 px-3.5 text-[14px]"}`}
      >
        {Icon && <Icon className="h-[18px] w-[18px]" strokeWidth={ICON_STROKE} aria-hidden="true" />}
        {cartHere ? "Panier" : entry.label}
        {entry.cart && cartCount > 0 && (
          <span
            className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-navy-900 px-1.5 text-[11px] font-bold text-on-strong"
            aria-label={`${items} dans le panier`}
          >
            {cartCount > 99 ? "99+" : cartCount}
          </span>
        )}
      </button>
    );
  };

  return (
        <nav className="hidden min-w-0 items-center gap-3 lg:flex xl:gap-4 2xl:gap-5" aria-label="Navigation principale">
          {nav.map((entry) =>
            entry.children ? (
              <div
                key={entry.label}
                className="relative"
                onMouseEnter={() => setOpenMenu(entry.label)}
                onMouseLeave={() => setOpenMenu(null)}
              >
                <button
                  type="button"
                  aria-expanded={openMenu === entry.label}
                  aria-haspopup="true"
                  onClick={() => setOpenMenu((m) => (m === entry.label ? null : entry.label))}
                  className={linkClass(isEntryActive(entry, activeTab))}
                >
                  {entry.label}
                  <ChevronDown className={`h-4 w-4 transition-transform ${openMenu === entry.label ? "rotate-180" : ""}`} />
                </button>
                {openMenu === entry.label && (
                  <div className="absolute left-1/2 top-full -translate-x-1/2 pt-3">
                    <div className="w-[320px] rounded-2xl border border-ink-100 bg-white p-2 shadow-raised">
                      {entry.children.map((c) => (
                        <button
                          key={c.tab}
                          type="button"
                          onClick={() => go(c.tab)}
                          className={`group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-ink-100 ${
                            activeTab === c.tab ? "bg-ink-100" : ""
                          }`}
                        >
                          {c.icon && <IconTile icon={c.icon} size="sm" />}
                          <span className="min-w-0">
                            <span className="block text-[14.5px] font-semibold text-navy-900">{c.label}</span>
                            {c.hint && <span className="block text-[12.5px] text-ink-600">{c.hint}</span>}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : entry.featured ? (
              featuredLink(entry)
            ) : (
              <button key={entry.label} type="button" onClick={() => go(entry.tab!)} className={linkClass(activeTab === entry.tab, entry)}>
                {entry.label}
              </button>
            )
          )}
        </nav>
  );
};
