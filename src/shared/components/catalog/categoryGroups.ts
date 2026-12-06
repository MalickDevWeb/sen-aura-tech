import type { LucideIcon } from "lucide-react";

/**
 * Regroupe les catégories libres de la base (« Plomberie », « Serveurs & Réseaux »…)
 * en familles lisibles pour les filtres (« Plombier », « Réseaux »…).
 * Un groupe sans mots-clés sert de « reste » (Autres / Accessoires).
 */
export interface CategoryGroup {
  id: string;
  label: string;
  icon: LucideIcon;
  keywords?: string[];
}

const normalize = (s: string) => (s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

export function groupOf(category: string, groups: CategoryGroup[]): string {
  const c = normalize(category);
  const hit = groups.find((g) => g.keywords?.some((k) => c.includes(normalize(k))));
  return hit?.id ?? groups.find((g) => !g.keywords)?.id ?? "";
}

export function countByGroup<T>(
  items: T[],
  getCategory: (item: T) => string,
  groups: CategoryGroup[],
): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const item of items) {
    const id = groupOf(getCategory(item), groups);
    counts[id] = (counts[id] ?? 0) + 1;
  }
  return counts;
}

/** Petits mots ignorés dans une recherche en phrase (« plombier à Dakar », « kit pour la maison »). */
const STOP_WORDS = new Set(["les", "des", "une", "pour", "avec", "dans", "sur", "aux", "chez", "par", "mon", "mes"]);

/**
 * Vrai si chaque mot significatif (3 lettres ou plus) se retrouve dans l'un des champs. Un mot long est comparé par
 * son début (5 lettres) : « plombier » trouve « Plomberie », « électricien » trouve « Électricité ».
 * Sans mot significatif (« ip », « tv »), la recherche entière est cherchée telle quelle.
 */
export const matchesQuery = (q: string, ...fields: (string | undefined | null)[]) => {
  const query = normalize(q.trim());
  if (!query) return true;
  const haystack = fields.map((f) => normalize(f ?? ""));
  const words = query.split(/[^a-z0-9]+/).filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
  if (!words.length) return haystack.some((f) => f.includes(query));
  return words.every((w) => haystack.some((f) => f.includes(w.length > 5 ? w.slice(0, 5) : w)));
};
