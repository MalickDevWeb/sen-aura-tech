import React, { useEffect, useRef, useState } from "react";
import { SatLogo } from "../SatLogo";
import { routeSearch, useOpenAboutLinks, useOpenNav, useOpenServiceLinks } from "../site-nav";
import { MobileMenuSheet } from "../MobileMenuSheet";
import { CURRENCY_SWITCH_ENABLED, useSiteNav } from "@/shared/state/SiteNavContext";
import { store } from "@/shared/state/store";
import { useCartCount } from "@/shared/hooks/useCartCount";
import { emit } from "@/shared/shell/events";
import { pathForTab } from "@/shared/routes";
import { DesktopNav } from "./DesktopNav";
import { HeaderActions } from "./HeaderActions";
import { HeaderSearchBar } from "./HeaderSearchBar";

interface SiteHeaderProps {
  activeTab: string;
  onNavigate: (tab: string) => void;
  onOpenQuoteModal: () => void;
  onOpenAuthModal: () => void;
}

export const SiteHeader: React.FC<SiteHeaderProps> = ({ activeTab, onNavigate, onOpenAuthModal }) => {
  const nav = useOpenNav();
  const aboutLinks = useOpenAboutLinks();
  const marketplaceLink = useOpenServiceLinks().find((l) => l.tab === "marketplace");
  const { currency, setCurrency, openCart } = useSiteNav();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const headerRef = useRef<HTMLElement>(null);
  const cartCount = useCartCount();
  const shopEntry = nav.find((e) => e.cart);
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
    const tab = routeSearch(clean);
    // ?q= dans l'adresse (page ouverte ensuite) + événement (page déjà ouverte) : la page reprend le texte tapé
    window.history.pushState({}, "", pathForTab(tab, { q: clean }));
    emit("SITE_SEARCH", { tab, query: clean });
    go(tab);
    setQuery("");
    setSearchOpen(false);
  };
  const accountLabel = store.isLoggedIn ? "Mon espace" : "Espace client";
  const toggleCurrency = () => setCurrency(currency === "FCFA" ? "EUR" : "FCFA");


  return (
    <header ref={headerRef} className="sticky top-0 z-40 border-b border-ink-100 bg-white/95 pt-[env(safe-area-inset-top)] backdrop-blur">
      {/* Petits téléphones : logo un peu réduit et marges serrées pour que les boutons (recherche, panier, menu) tiennent dans l'écran */}
      <div className="mx-auto flex h-[68px] sm:h-[76px] max-w-[1320px] items-center justify-between gap-3 px-4 sm:gap-5 sm:px-8">
        <button type="button" onClick={() => go("home")} className="min-w-0 shrink cursor-pointer lg:shrink-0" aria-label="Accueil SEN AURA TECH">
          <SatLogo size="sm" priority className="h-6 w-auto min-[400px]:h-7 sm:h-8 lg:h-7 2xl:h-8" />
        </button>

        {/* Navigation bureau */}
        <DesktopNav
          nav={nav}
          activeTab={activeTab}
          openMenu={openMenu}
          setOpenMenu={setOpenMenu}
          go={go}
          cartCount={cartCount}
          openCart={openCart}
        />

        {/* Actions */}
        <HeaderActions
          searchOpen={searchOpen}
          setSearchOpen={setSearchOpen}
          shopEntry={shopEntry}
          openCart={openCart}
          cartCount={cartCount}
          currency={currency}
          toggleCurrency={toggleCurrency}
          account={account}
          accountLabel={accountLabel}
          go={go}
          contactActive={activeTab === "contact"}
        />
      </div>

      {/* Barre de recherche */}
      {searchOpen && (
        <HeaderSearchBar searchInput={searchInput} query={query} setQuery={setQuery} submitSearch={submitSearch} />
      )}

      {/* Menu mobile : panneau ouvert par l'onglet « Menu » de la barre du bas (remplace le bouton ☰) */}
      <MobileMenuSheet
        open={mobileOpen}
        onOpenChange={setMobileOpen}
        activeTab={activeTab}
        links={aboutLinks}
        highlight={marketplaceLink}
        onNavigate={go}
        loggedIn={store.isLoggedIn}
        userName={store.currentUser?.fullName}
        onAccount={account}
        currency={CURRENCY_SWITCH_ENABLED ? { value: currency, onToggle: toggleCurrency } : undefined}
      />
    </header>
  );
};
