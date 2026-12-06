/**
 * Vrai si la requête média correspond à l'écran (ex. « (max-width: 1023.98px) » = mobile et tablette).
 * Toujours faux côté serveur : ce qui en dépend n'apparaît qu'après le chargement de la page. À réserver à ce
 * qui ne doit pas du tout être chargé sur l'autre format (données, images) ; pour la mise en page, les classes
 * Tailwind (lg:hidden…) suffisent.
 */
import { useSyncExternalStore } from "react";

export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const mq = window.matchMedia(query);
      mq.addEventListener("change", onChange);
      return () => mq.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

/** Mobile et tablette : sous le point de rupture « lg » (1024 px) de Tailwind. */
export const BELOW_LG = "(max-width: 1023.98px)";
