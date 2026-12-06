/** Routage : URL (chemin public, ou ancien « ?tab=… ») ↔ vue affichée par App.tsx. */
import { tabForPath } from "@/shared/routes";

/** Onglets reconnus. */
export const PUBLIC_TABS = [
  "home",
  "services",
  "a_propos",
  "contact",
  "solutions_numeriques",
  "infrastructures_techniques",
  "conseil",
  "academy",
  "marketplace",
  "boutique",
  "vendre",
  "dashboard",
  "ecosystem",
  "rejoindre",
  "cofondateur",
  "ambassadeur",
  "une_semaine_une_solution",
  "mentions_legales",
  "confidentialite",
  "conditions_generales",
] as const;

/** Ancien format « /?tab=… » (QR codes imprimés, favoris) : l'onglet demandé, ou null. */
export function legacyTabFromUrl(): string | null {
  const raw = new URLSearchParams(window.location.search).get("tab");
  if (!raw) return null;
  const t = raw.toLowerCase().replace(/-/g, "_");
  return (PUBLIC_TABS as readonly string[]).includes(t) ? t : "404";
}

/** Onglet de l'URL actuelle : ancien « ?tab= » d'abord, sinon le chemin (/academy…) ; « 404 » si inconnu. */
export function tabFromUrl(): string {
  const legacy = legacyTabFromUrl();
  if (legacy) return legacy;
  return tabForPath(window.location.pathname) ?? "404";
}
