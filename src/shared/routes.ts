/**
 * Adresses publiques du site (une vraie URL par page, utile au référencement et au partage).
 * Source unique : la navigation (App), les liens générés (QR codes, partage) et le sitemap s'en servent.
 * Les anciens liens « /?tab=… » restent acceptés (QR codes déjà imprimés, favoris).
 */

/** Onglet (vue interne de l'application) → chemin public. */
export const TAB_PATHS: Record<string, string> = {
  home: "/",
  services: "/services",
  a_propos: "/a-propos",
  contact: "/contact",
  solutions_numeriques: "/solutions-numeriques",
  infrastructures_techniques: "/infrastructures",
  conseil: "/conseil-ingenierie",
  academy: "/academy",
  marketplace: "/marketplace",
  boutique: "/boutique",
  dashboard: "/espace",
  ecosystem: "/ecosysteme",
  cofondateur: "/equipe",
  ambassadeur: "/ambassadeurs",
  une_semaine_une_solution: "/une-semaine-une-solution",
  mentions_legales: "/mentions-legales",
  confidentialite: "/confidentialite",
  conditions_generales: "/conditions-generales",
};

const PATH_TABS: Record<string, string> = Object.fromEntries(
  Object.entries(TAB_PATHS).map(([tab, path]) => [path, tab]),
);

/** Chemin public d'un onglet, avec paramètres facultatifs (ex. { id: "cf-1" }). */
export function pathForTab(tab: string, query?: Record<string, string | undefined | null>): string {
  const base = TAB_PATHS[tab] ?? "/";
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(query ?? {})) if (v) params.set(k, v);
  const qs = params.toString();
  return qs ? `${base}?${qs}` : base;
}

/** Onglet correspondant à un chemin (« /academy/ » → « academy ») ; null si inconnu. */
export function tabForPath(pathname: string): string | null {
  const clean = pathname.replace(/\/+$/, "") || "/";
  return PATH_TABS[clean] ?? null;
}

/** Segments des pages publiques (génération statique des pages Next.js). */
export const PUBLIC_PATH_SLUGS = Object.values(TAB_PATHS)
  .filter((p) => p !== "/")
  .map((p) => p.slice(1));
