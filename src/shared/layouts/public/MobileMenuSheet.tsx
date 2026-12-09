/**
 * Panneau « Menu » du site public — MOBILE ET TABLETTE (< lg), ouvert par l'onglet « Menu » de la barre du bas
 * (événement window « sat:open-mobile-menu »). Il remplace le bouton ☰ de l'en-tête et ne contient que ce que la barre
 * du bas ne propose pas : compte, Nos services (mis en avant), pages « Découvrir », contact, devise. Sur ordinateur,
 * il n'existe pas.
 */
import React, { useEffect } from "react";
import { ArrowRight, ChevronRight, Download, Globe, LogIn, UserRound } from "lucide-react";
import { Drawer } from "@/shared/overlays/Dialog";
import { usePwa } from "@/shared/pwa";
import { ICON_STROKE } from "@/shared/ui/IconTile";
import type { NavLink } from "./site-nav";

export const MOBILE_MENU_EVENT = "sat:open-mobile-menu";

/** Ouvre le panneau « Menu » (appelé par l'onglet de la barre du bas). */
export const openMobileMenu = () => window.dispatchEvent(new Event(MOBILE_MENU_EVENT));

interface MobileMenuSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  activeTab: string;
  links: NavLink[];
  /** Lien mis en avant en tête du panneau (Nos services : la barre du bas n'a plus d'onglet « Services ») */
  highlight?: NavLink;
  onNavigate: (tab: string) => void;
  loggedIn: boolean;
  userName?: string;
  onAccount: () => void;
  currency?: { value: string; onToggle: () => void };
}

export const MobileMenuSheet: React.FC<MobileMenuSheetProps> = ({ open, onOpenChange, activeTab, links, highlight, onNavigate, loggedIn, userName, onAccount, currency }) => {
  const { canInstall, promptInstall } = usePwa();
  useEffect(() => {
    const onOpen = () => onOpenChange(true);
    window.addEventListener(MOBILE_MENU_EVENT, onOpen);
    return () => window.removeEventListener(MOBILE_MENU_EVENT, onOpen);
  }, [onOpenChange]);

  // Passage en affichage ordinateur : le panneau mobile se ferme
  useEffect(() => {
    if (!open) return;
    const mq = window.matchMedia("(min-width: 1024px)");
    const close = () => mq.matches && onOpenChange(false);
    mq.addEventListener("change", close);
    return () => mq.removeEventListener("change", close);
  }, [open, onOpenChange]);

  return (
    <Drawer open={open} onClose={() => onOpenChange(false)} side="right" title="Menu">
      <div className="space-y-5">
        {/* Compte */}
        <button
          type="button"
          onClick={onAccount}
          className="flex w-full items-center gap-3 rounded-2xl bg-navy-900 p-4 text-left transition-colors hover:bg-navy-800"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gold-500 text-navy-950">
            {loggedIn ? <UserRound className="h-5 w-5" aria-hidden="true" /> : <LogIn className="h-5 w-5" aria-hidden="true" />}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[15.5px] font-bold text-on-strong">{loggedIn ? "Mon espace" : "Se connecter"}</span>
            <span className="block truncate text-[12.5px] text-navy-100">{loggedIn ? userName || "Tableau de bord, commandes, formations" : "ou créer un compte gratuit"}</span>
          </span>
          <ChevronRight className="h-4 w-4 shrink-0 text-gold-400" aria-hidden="true" />
        </button>

        {/* Lien mis en avant (Nos services) : pastille or */}
        {highlight && (
          <button
            type="button"
            onClick={() => onNavigate(highlight.tab)}
            aria-current={activeTab === highlight.tab ? "page" : undefined}
            className="flex w-full items-center gap-3 rounded-2xl border-2 border-gold-400 bg-gold-100 p-3 text-left transition-colors hover:bg-gold-500"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gold-500 text-navy-950">
              {highlight.icon && <highlight.icon className="h-5 w-5" strokeWidth={ICON_STROKE} aria-hidden="true" />}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[15.5px] font-bold text-navy-900">{highlight.label}</span>
              {highlight.hint && <span className="block text-[12.5px] text-ink-700">{highlight.hint}</span>}
            </span>
            <ChevronRight className="h-4 w-4 shrink-0 text-navy-900" aria-hidden="true" />
          </button>
        )}

        {/* Découvrir */}
        <div>
          <p className="px-1 pb-2 text-[12px] font-bold uppercase tracking-wide text-ink-500">Découvrir SEN AURA TECH</p>
          <ul className="space-y-1">
            {links.map((c) => (
              <li key={c.tab}>
                <button
                  type="button"
                  onClick={() => onNavigate(c.tab)}
                  aria-current={activeTab === c.tab ? "page" : undefined}
                  className={`flex w-full items-center gap-3 rounded-2xl px-2 py-2.5 text-left transition-colors ${activeTab === c.tab ? "bg-ink-100" : "hover:bg-ink-50"}`}
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy-50 text-navy-900">
                    {c.icon && <c.icon className="h-5 w-5" strokeWidth={ICON_STROKE} aria-hidden="true" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-bold text-navy-900">{c.label}</span>
                    {c.hint && <span className="block text-[12.5px] text-ink-600">{c.hint}</span>}
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-ink-400" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </div>

        <button
          type="button"
          onClick={() => onNavigate("contact")}
          className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-gold-500 text-[15px] font-semibold text-navy-950 hover:bg-gold-400"
        >
          Nous contacter <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>

        {canInstall && (
          <button
            type="button"
            onClick={() => {
              onOpenChange(false);
              void promptInstall();
            }}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full border border-navy-200 bg-navy-50 text-[14px] font-semibold text-navy-900 transition-colors hover:bg-navy-100"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Installer l&apos;application
          </button>
        )}

        {currency && (
          <button type="button" onClick={currency.onToggle} className="mx-auto flex h-10 items-center justify-center gap-1.5 text-[13px] font-semibold text-ink-600">
            <Globe className="h-4 w-4" aria-hidden="true" /> Devise : {currency.value} (changer)
          </button>
        )}
      </div>
    </Drawer>
  );
};
