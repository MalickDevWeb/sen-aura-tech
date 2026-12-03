/**
 * Barre de navigation inférieure du site public — MOBILE ET TABLETTE UNIQUEMENT (< lg).
 * Maquettes mobiles : Accueil · Services · Boutique · Academy · Menu (panneau : compte, pages Découvrir, contact).
 * Sur ordinateur, elle n'existe pas : l'en-tête reste la seule navigation.
 */
import React from "react";
import { House, LayoutGrid, ShoppingCart, GraduationCap, Menu, type LucideIcon } from "lucide-react";
import { isTabOpen, useSystemConfig } from "@/config/system-config";
import { useCartCount } from "@/shared/hooks/useCartCount";
import { openMobileMenu } from "./MobileMenuSheet";
import { ICON_STROKE } from "@/shared/ui/IconTile";

/** Hauteur de la barre (hors zone de sécurité de l'écran) : la page réserve cette place en bas. */
export const MOBILE_TAB_BAR_HEIGHT = 64;

/** Onglets « Services » : la page Nos Services et chaque pôle. */
const SERVICE_TABS = ["services", "solutions_numeriques", "infrastructures_techniques", "conseil", "marketplace"];

interface Item {
  id: string;
  label: string;
  icon: LucideIcon;
  /** Onglet ouvert ; absent pour « Menu » (ouvre le panneau) */
  tab?: string;
  active: (activeTab: string) => boolean;
}

const ITEMS: Item[] = [
  { id: "home", label: "Accueil", icon: House, tab: "home", active: (t) => t === "home" },
  { id: "services", label: "Services", icon: LayoutGrid, tab: "services", active: (t) => SERVICE_TABS.includes(t) },
  { id: "boutique", label: "Boutique", icon: ShoppingCart, tab: "boutique", active: (t) => t === "boutique" },
  { id: "academy", label: "Academy", icon: GraduationCap, tab: "academy", active: (t) => t === "academy" },
  // Dernier onglet : panneau « Menu » (compte, pages Découvrir, contact) — remplace le bouton ☰ de l'en-tête
  { id: "menu", label: "Menu", icon: Menu, active: () => false },
];

interface MobileTabBarProps {
  activeTab: string;
  onNavigate: (tab: string) => void;
  /** Conservé pour PublicLayout : la connexion se fait désormais depuis le panneau « Menu ». */
  onOpenAuthModal?: () => void;
}

export const MobileTabBar: React.FC<MobileTabBarProps> = ({ activeTab, onNavigate }) => {
  const config = useSystemConfig();
  const cartCount = useCartCount();
  // Un module fermé par l'admin (Boutique, Academy…) disparaît aussi de la barre
  const items = ITEMS.filter((i) => !i.tab || isTabOpen(config, i.tab));

  const open = (item: Item) => {
    if (item.tab) return onNavigate(item.tab);
    openMobileMenu();
  };


  return (
    <nav
      aria-label="Navigation rapide"
      className="lg:hidden fixed inset-x-0 bottom-0 z-40 border-t border-ink-100 bg-white/95 backdrop-blur shadow-[0_-4px_16px_rgb(8_40_80/0.06)] pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="mx-auto flex max-w-[640px] items-stretch justify-around px-1" style={{ height: MOBILE_TAB_BAR_HEIGHT }}>
        {items.map((item) => {
          const Icon = item.icon;
          const active = item.active(activeTab);
          const label = item.label;
          return (
            <li key={item.id} className="flex flex-1">
              <button
                type="button"
                onClick={() => open(item)}
                aria-current={active ? "page" : undefined}
                className={`relative flex flex-1 flex-col items-center justify-center gap-1 rounded-xl text-[11px] transition-colors ${
                  active ? "font-semibold text-navy-900" : "font-medium text-ink-500 hover:text-navy-900"
                }`}
              >
                {active && <span aria-hidden="true" className="absolute top-0 h-[3px] w-8 rounded-full bg-gold-500" />}
                <span className="relative">
                  <Icon className="h-[22px] w-[22px]" strokeWidth={active ? 2.2 : ICON_STROKE} aria-hidden="true" />
                  {item.id === "boutique" && cartCount > 0 && (
                    <span
                      className="absolute -right-2.5 -top-1.5 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-gold-500 px-1 text-[10px] font-bold text-navy-950"
                      aria-label={`${cartCount} article${cartCount > 1 ? "s" : ""} dans le panier`}
                    >
                      {cartCount > 99 ? "99+" : cartCount}
                    </span>
                  )}
                </span>
                {label}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
};
