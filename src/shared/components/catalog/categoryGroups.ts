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

const normalize = (s: string) =>
  (s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");

export function groupOf(category: string, groups: CategoryGroup[]): string {
  const c = normalize(category);
  const hit = groups.find((g) => g.keywords?.some((k) => c.includes(normalize(k))));
  return hit?.id ?? groups.find((g) => !g.keywords)?.id ?? "";
}

export function countByGroup<T>(items: T[], getCategory: (item: T) => string, groups: CategoryGroup[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const item of items) {
    const id = groupOf(getCategory(item), groups);
    counts[id] = (counts[id] ?? 0) + 1;
  }
  return counts;
}

export const matchesQuery = (q: string, ...fields: (string | undefined | null)[]) => {
  const query = normalize(q.trim());
  if (!query) return true;
  return fields.some((f) => normalize(f ?? "").includes(query));
};
