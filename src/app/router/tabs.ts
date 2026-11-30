/** Routage par onglet : synchronisation URL (?tab=...) ↔ vue affichée par App.tsx. */

/** Onglets publics reconnus dans l'URL (?tab=...). */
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
  "dashboard",
  "ecosystem",
  "cofondateur",
  "ambassadeur",
  "une_semaine_une_solution",
] as const;

export function tabFromUrl(): string {
  const raw = new URLSearchParams(window.location.search).get("tab");
  if (!raw) return "home";
  const t = raw.toLowerCase().replace(/-/g, "_");
  return (PUBLIC_TABS as readonly string[]).includes(t) ? t : "404";
}
