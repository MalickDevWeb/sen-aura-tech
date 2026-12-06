/** Recherche du site (en-tête, accueil mobile) : texte nettoyé, puis page visée avec le texte dans son champ. */
import { emit } from "@/shared/shell/events";
import { pathForTab } from "@/shared/routes";
import { routeSearch } from "./site-nav";

/** Texte brut, sans balises ni caractères de contrôle, 100 caractères max. */
export function cleanSearch(raw: string): string {
  return raw
    .replace(/[<>\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 100);
}

/**
 * Ouvre la page `tab` avec la recherche `query` : ?q= dans l'adresse (page ouverte ensuite) et événement
 * SITE_SEARCH (page déjà ouverte) ; la page reprend le texte tapé.
 */
export function searchIn(tab: string, query: string, navigate: (tab: string) => void): void {
  window.history.pushState({}, "", pathForTab(tab, { q: query }));
  emit("SITE_SEARCH", { tab, query });
  navigate(tab);
}

/** Recherche libre : la bonne page selon les mots-clés (routeSearch). Renvoie faux si le texte est vide. */
export function runSiteSearch(raw: string, navigate: (tab: string) => void): boolean {
  const clean = cleanSearch(raw);
  if (!clean) return false;
  searchIn(routeSearch(clean), clean, navigate);
  return true;
}
