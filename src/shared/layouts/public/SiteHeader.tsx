import React, { useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronDown, Search, UserRound } from "lucide-react";
import { ICON_STROKE, IconTile } from "@/shared/ui/IconTile";
import { SatLogo } from "./SatLogo";
import { isEntryActive, routeSearch, useOpenAboutLinks, useOpenNav, type NavEntry } from "./site-nav";
import { MobileMenuSheet } from "./MobileMenuSheet";
import { CURRENCY_SWITCH_ENABLED, useSiteNav } from "@/shared/state/SiteNavContext";
import { store } from "@/shared/state/store";
import { ThemeToggle } from "@/shared/components/ThemeToggle";
import { useCartCount } from "@/shared/hooks/useCartCount";

interface SiteHeaderProps {
  activeTab: string;
  onNavigate: (tab: string) => void;
  onOpenQuoteModal: () => void;
  onOpenAuthModal: () => void;
}

export const SiteHeader: React.FC<SiteHeaderProps> = ({ activeTab, onNavigate, onOpenAuthModal }) => {
  const nav = useOpenNav();
  const aboutLinks = useOpenAboutLinks();
  const { currency, setCurrency, openCart } = useSiteNav();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const headerRef = useRef<HTMLElement>(null);
  const cartCount = useCartCount();
  const shopEntry = nav.find((e) => e.featured);
  const searchInput = useRef<HTMLInputElement>(null);

  // Ferme les menus : clic à l'extérieur, Échap, changement de page
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
        setSearchOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpenMenu(null);
        setMobileOpen(false);
        setSearchOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  useEffect(() => {
    setOpenMenu(null);
    setMobileOpen(false);
    setSearchOpen(false);
  }, [activeTab]);

  useEffect(() => {
    if (searchOpen) searchInput.current?.focus();
  }, [searchOpen]);

  const go = (tab: string) => {
    setOpenMenu(null);
    setMobileOpen(false);
    onNavigate(tab);
  };
  const account = () => {
    setMobileOpen(false);
    if (store.isLoggedIn) onNavigate("dashboard");
    else onOpenAuthModal();
  };
  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    // Recherche : texte brut, sans balises ni caractères de contrôle, 100 caractères max
    const clean = query.replace(/[<>\u0000-\u001F\u007F]/g, " ").replace(/\s+/g, " ").trim().slice(0, 100);
    if (!clean) return;
    go(routeSearch(clean));
    setQuery("");
    setSearchOpen(false);
  };
  const accountLabel = store.isLoggedIn ? "Mon espace" : "Espace client";
  const toggleCurrency = () => setCurrency(currency === "FCFA" ? "EUR" : "FCFA");

  const linkClass = (active: boolean) =>
    `relative inline-flex items-center gap-1 whitespace-nowrap py-2 text-[14.5px] transition-colors ${
      active
        ? "font-semibold text-navy-900 after:absolute after:-bottom-0.5 after:left-0 after:right-0 after:h-[3px] after:rounded-full after:bg-gold-500"
        : "font-medium text-navy-900/80 hover:text-navy-900"
    }`;

  /** Lien mis en avant (Boutique) : pastille or, icône et nombre d'articles du panier */
  const featuredLink = (entry: NavEntry, mobile = false) => {
    const Icon = entry.icon;
    const active = activeTab === entry.tab;
    return (
      <button
        key={entry.label}
        type="button"
        onClick={() => go(entry.tab!)}
        aria-current={active ? "page" : undefined}
        className={`relative inline-flex items-center gap-2 whitespace-nowrap rounded-full border-2 font-semibold text-navy-900 transition-colors ${
          active ? "border-gold-500 bg-gold-500 text-navy-950" : "border-gold-400 bg-gold-100 hover:bg-gold-500 hover:text-navy-950"
        } ${mobile ? "mt-1 flex h-12 w-full justify-center text-[16px]" : "h-10 px-4 text-[14.5px]"}`}
      >
        {Icon && <Icon className="h-[18px] w-[18px]" strokeWidth={ICON_STROKE} aria-hidden="true" />}
        {entry.label}
        {cartCount > 0 && (
          <span
            className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-navy-900 px-1.5 text-[11px] font-bold text-on-strong"
            aria-label={`${cartCount} article${cartCount > 1 ? "s" : ""} dans le panier`}
          >
            {cartCount > 99 ? "99+" : cartCount}
          </span>
        )}
      </button>
    );
  };

  return (
    <header ref={headerRef} className="sticky top-0 z-40 border-b border-ink-100 bg-white/95 pt-[env(safe-area-inset-top)] backdrop-blur">
      {/* Petits téléphones : logo un peu réduit et marges serrées pour que les boutons (recherche, panier, menu) tiennent dans l'écran */}
      <div className="mx-auto flex h-[68px] sm:h-[76px] max-w-[1320px] items-center justify-between gap-3 px-4 sm:gap-5 sm:px-8">
        <button type="button" onClick={() => go("home")} className="min-w-0 shrink cursor-pointer lg:shrink-0" aria-label="Accueil SEN AURA TECH">
          <SatLogo size="sm" priority className="h-6 w-auto min-[400px]:h-7 sm:h-8" />
        </button>

        {/* Navigation bureau */}
        <nav className="hidden lg:flex items-center gap-7" aria-label="Navigation principale">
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
              <button key={entry.label} type="button" onClick={() => go(entry.tab!)} className={linkClass(activeTab === entry.tab)}>
                {entry.label}
              </button>
            )
          )}
        </nav>

        {/* Actions */}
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
            className="hidden lg:inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-full border-2 border-navy-900 px-4 text-[13.5px] font-semibold text-navy-900 transition-colors hover:bg-ink-100"
          >
            <UserRound className="h-4 w-4" /> {accountLabel}
          </button>
          <button
            type="button"
            onClick={() => go("contact")}
            className="hidden lg:inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-full bg-gold-500 px-5 text-[13.5px] font-semibold text-navy-950 transition-colors hover:bg-gold-400"
          >
            Nous Contacter <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Barre de recherche */}
      {searchOpen && (
        <div className="border-t border-ink-100 bg-white">
          <form onSubmit={submitSearch} className="mx-auto flex max-w-[720px] items-center gap-2 px-5 py-3">
            <input
              ref={searchInput}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              maxLength={100}
              placeholder="Rechercher un service… (ex : plombier à Dakar, formation React, caméra IP)"
              className="h-11 flex-1 rounded-full border border-ink-200 bg-ink-50 px-5 text-[14px] text-navy-900 placeholder:text-ink-400 focus:border-navy-900 focus:outline-none"
            />
            <button type="submit" aria-label="Lancer la recherche" className="flex h-11 w-11 items-center justify-center rounded-full bg-gold-500 text-navy-950">
              <Search className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}

      {/* Menu mobile : panneau ouvert par l'onglet « Menu » de la barre du bas (remplace le bouton ☰) */}
      <MobileMenuSheet
        open={mobileOpen}
        onOpenChange={setMobileOpen}
        activeTab={activeTab}
        links={aboutLinks}
        onNavigate={go}
        loggedIn={store.isLoggedIn}
        userName={store.currentUser?.fullName}
        onAccount={account}
        currency={CURRENCY_SWITCH_ENABLED ? { value: currency, onToggle: toggleCurrency } : undefined}
      />
    </header>
  );
};
