import React, { useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronDown, Globe, Menu, Search, UserRound, X } from "lucide-react";
import { ICON_STROKE, IconTile } from "@/shared/ui/IconTile";
import { SatLogo } from "./SatLogo";
import { isEntryActive, routeSearch, useOpenNav, type NavEntry } from "./site-nav";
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
  const { currency, setCurrency } = useSiteNav();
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
            className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-navy-900 px-1.5 text-[11px] font-bold text-white"
            aria-label={`${cartCount} article${cartCount > 1 ? "s" : ""} dans le panier`}
          >
            {cartCount > 99 ? "99+" : cartCount}
          </span>
        )}
      </button>
    );
  };

  return (
    <header ref={headerRef} className="sticky top-0 z-40 border-b border-ink-100 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-[68px] sm:h-[76px] max-w-[1320px] items-center justify-between gap-5 px-5 sm:px-8">
        <button type="button" onClick={() => go("home")} className="shrink-0 cursor-pointer" aria-label="Accueil SEN AURA TECH">
          <SatLogo size="sm" priority />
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
              onClick={() => go(shopEntry.tab!)}
              aria-label={cartCount > 0 ? `${shopEntry.label} (${cartCount} article${cartCount > 1 ? "s" : ""} au panier)` : shopEntry.label}
              className="lg:hidden relative flex h-10 w-10 items-center justify-center rounded-full bg-gold-500 text-navy-950 hover:bg-gold-400"
            >
              {shopEntry.icon && <shopEntry.icon className="h-[18px] w-[18px]" strokeWidth={ICON_STROKE} aria-hidden="true" />}
              {cartCount > 0 && (
                <span className="absolute -right-1 -top-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-navy-900 px-1 text-[10.5px] font-bold text-white">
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
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? "Fermer le menu" : "Ouvrir le menu"}
            className="lg:hidden -mr-2 p-2 text-navy-900"
          >
            {mobileOpen ? <X className="h-7 w-7" /> : <Menu className="h-7 w-7" strokeWidth={2.4} />}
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

      {/* Menu mobile */}
      {mobileOpen && (
        <div className="lg:hidden max-h-[calc(100dvh-68px)] overflow-y-auto border-t border-ink-100 bg-white" data-lenis-prevent>
          <nav className="mx-auto max-w-[1240px] px-5 py-4" aria-label="Navigation mobile">
            {nav.map((entry) =>
              entry.children ? (
                <details key={entry.label} className="group" open={isEntryActive(entry, activeTab)}>
                  <summary className="flex cursor-pointer list-none items-center justify-between rounded-xl px-3 py-3 text-[16px] font-semibold text-navy-900">
                    {entry.label}
                    <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" />
                  </summary>
                  <div className="pb-2 pl-3">
                    {entry.children.map((c) => (
                      <button
                        key={c.tab}
                        type="button"
                        onClick={() => go(c.tab)}
                        className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[14.5px] text-navy-900 ${
                          activeTab === c.tab ? "bg-ink-100 font-semibold" : ""
                        }`}
                      >
                        {c.icon && <c.icon className="h-[18px] w-[18px] shrink-0 text-navy-700" strokeWidth={ICON_STROKE} aria-hidden="true" />}
                        {c.label}
                      </button>
                    ))}
                  </div>
                </details>
              ) : entry.featured ? (
                featuredLink(entry, true)
              ) : (
                <button
                  key={entry.label}
                  type="button"
                  onClick={() => go(entry.tab!)}
                  className={`block w-full rounded-xl px-3 py-3 text-left text-[16px] font-semibold text-navy-900 ${
                    activeTab === entry.tab ? "bg-ink-100" : ""
                  }`}
                >
                  {entry.label}
                </button>
              )
            )}

            <div className="grid gap-2 pt-5">
              <button type="button" onClick={account} className="inline-flex h-12 items-center justify-center gap-2 rounded-full border-2 border-navy-900 text-[15px] font-semibold text-navy-900">
                <UserRound className="h-4 w-4" /> {accountLabel}
              </button>
              <button type="button" onClick={() => go("contact")} className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-gold-500 text-[15px] font-semibold text-navy-950">
                Nous Contacter <ArrowRight className="h-4 w-4" />
              </button>
              <ThemeToggle withLabel className="sm:hidden mx-auto" />
              {CURRENCY_SWITCH_ENABLED && (
              <button type="button" onClick={toggleCurrency} className="sm:hidden inline-flex h-10 items-center justify-center gap-1.5 text-[13px] font-semibold text-ink-600">
                <Globe className="h-4 w-4" /> Devise : {currency} (changer)
              </button>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
};
