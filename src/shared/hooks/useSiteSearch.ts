/**
 * Recherche de l'en-tête → champ de recherche de la page visée.
 *
 * - Arrivée sur la page avec `?q=` (recherche depuis une autre page, lien partagé) : le champ reprend ce texte.
 *   Lu après le premier rendu (et non dans l'état initial) : la page pré-rendue sur le serveur reste identique.
 * - Page déjà ouverte : la recherche envoyée par l'en-tête (événement `SITE_SEARCH`) remplit le champ.
 */
import { useEffect, useRef } from "react";
import { useAppEvent } from "@/shared/shell/events";

/** Texte de `?q=` (100 caractères au plus), ou "". */
export function searchFromUrl(): string {
  if (typeof window === "undefined") return "";
  return (new URLSearchParams(window.location.search).get("q") ?? "").trim().slice(0, 100);
}

export function useSiteSearch(tab: string, setQuery: (query: string) => void): void {
  const setter = useRef(setQuery);
  setter.current = setQuery;
  useEffect(() => {
    const q = searchFromUrl();
    if (q) setter.current(q);
  }, []);
  useAppEvent("SITE_SEARCH", (search) => {
    if (search.tab === tab) setter.current(search.query);
  });
}
