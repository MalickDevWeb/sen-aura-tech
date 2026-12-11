/**
 * Adresses publiques du site (une vraie URL par page, utile au référencement et au partage).
 * Source unique : la navigation (App), les liens générés (QR codes, partage) et le sitemap s'en servent.
 * Les anciens liens « /?tab=… » restent acceptés (QR codes déjà imprimés, favoris).
 */

/** Adresse officielle du site (liens imprimés produits hors navigateur). */
export const SITE_ORIGIN = "https://www.senauratech.com";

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
  vendre: "/vendre",
  dashboard: "/espace",
  ecosystem: "/ecosysteme",
  rejoindre: "/rejoindre",
  cofondateur: "/equipe",
  ambassadeur: "/ambassadeurs",
  une_semaine_une_solution: "/une-semaine-une-solution",
  projects: "/projets",
  donations: "/dons",
  mentions_legales: "/mentions-legales",
  confidentialite: "/confidentialite",
  conditions_generales: "/conditions-generales",
  paiement_retour: "/paiement/retour",
  verification_facture: "/factures/verification",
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

/** Lien imprimé sur une facture (QR code) : /factures/<numéro>/verification. */
const INVOICE_VERIFY_RE = /^\/factures\/([^/]+)\/verification$/;

/** Onglet correspondant à un chemin (« /academy/ » → « academy ») ; null si inconnu. */
export function tabForPath(pathname: string): string | null {
  const clean = pathname.replace(/\/+$/, "") || "/";
  if (INVOICE_VERIFY_RE.test(clean)) return "verification_facture";
  if (/^\/projets\/[^/]+$/.test(clean)) return "projects";
  return PATH_TABS[clean] ?? null;
}

/** Chemin public de vérification d'une facture. */
export function invoiceVerificationPath(invoiceNumber: string): string {
  return `/factures/${encodeURIComponent(invoiceNumber)}/verification`;
}

/** Adresse complète de vérification (origine du site ; adresse officielle hors navigateur). */
export function invoiceVerificationUrl(invoiceNumber: string): string {
  const origin = typeof window !== "undefined" && window.location?.origin ? window.location.origin : SITE_ORIGIN;
  return `${origin}${invoiceVerificationPath(invoiceNumber)}`;
}

/** Numéro de facture contenu dans le chemin (« /factures/FAC-2026-0001/verification »), sinon null. */
export function invoiceNumberFromPath(pathname: string): string | null {
  const m = INVOICE_VERIFY_RE.exec(pathname.replace(/\/+$/, ""));
  if (!m) return null;
  try {
    return decodeURIComponent(m[1]);
  } catch {
    return null;
  }
}

/** Segments des pages publiques (génération statique des pages Next.js). */
export const PUBLIC_PATH_SLUGS = Object.values(TAB_PATHS)
  .filter((p) => p !== "/")
  .map((p) => p.slice(1));
