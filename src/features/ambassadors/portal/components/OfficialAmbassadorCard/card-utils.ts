/** Carte d'ambassadeur : données, côté affiché et petits outils communs. */
export interface AmbassadorCardData {
  ambassadorCode: string;
  fullName: string;
  phone: string;
  email: string;
  region: string;
  photoUrl?: string;
  roleTitle?: string;
  issueDate?: string;
  validUntil?: string;
}

export type Side = "front" | "back";

/** Couleur de marque lue dans les tokens (fond des exports PNG). */
export const brandNavy = () =>
  (typeof document !== "undefined" &&
    getComputedStyle(document.documentElement).getPropertyValue("--color-navy-900").trim()) ||
  "navy";

export const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter((w) => /^\p{L}/u.test(w))
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("") || "?";
