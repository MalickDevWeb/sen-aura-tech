import React, { createContext, useContext } from "react";
import type { PoleType } from "@/services/api/contracts";

/**
 * Choix de la devise (FCFA / EUR). Désactivé pour l'instant : le site affiche
 * uniquement le FCFA (clientèle au Sénégal). Passer à `true` pour remettre le sélecteur.
 */
export const CURRENCY_SWITCH_ENABLED = false;

/**
 * Actions globales du site public, accessibles depuis n'importe quelle page
 * sans faire descendre des props depuis App.tsx.
 */
export interface SiteNav {
  activeTab: string;
  navigate: (tab: string) => void;
  openQuote: (pole?: PoleType, title?: string) => void;
  openCart: () => void;
  /** Connexion. Par défaut on reste sur la page ; `{ toDashboard: true }` ouvre l'espace après connexion. */
  openAuth: (opts?: { toDashboard?: boolean }) => void;
  currency: "FCFA" | "EUR";
  setCurrency: (c: "FCFA" | "EUR") => void;
}

const noop = () => {};
const SiteNavContext = createContext<SiteNav>({
  activeTab: "home",
  navigate: noop,
  openQuote: noop,
  openCart: noop,
  openAuth: noop,
  currency: "FCFA",
  setCurrency: noop,
});

export const SiteNavProvider = SiteNavContext.Provider;
export const useSiteNav = () => useContext(SiteNavContext);
