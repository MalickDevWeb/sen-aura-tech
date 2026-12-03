import type { ShowcaseProgramItem } from "@/config/system-config";

/** Statut d'une solution hebdomadaire → clé StatusBadge + libellé affiché. */
export function weeklyStatus(status: ShowcaseProgramItem["status"]): { key: string; label: string } {
  switch (status) {
    case "LIVRÉ & OPÉRATIONNEL":
      return { key: "DELIVERED", label: "Livrée" };
    case "EN COURS DE SPRINT":
      return { key: "IN_PROGRESS", label: "Sprint en cours" };
    case "PROCHAIN SPRINT":
      return { key: "PENDING", label: "Prochain sprint" };
    default:
      return { key: String(status ?? ""), label: String(status ?? "") };
  }
}

/** Images de la solution : couverture puis éventuelle galerie (champ facultatif). */
export function solutionImages(item: ShowcaseProgramItem): string[] {
  const extra = (item as ShowcaseProgramItem & { gallery?: unknown }).gallery;
  const gallery = Array.isArray(extra) ? extra.filter((u): u is string => typeof u === "string" && !!u) : [];
  return [item.image, ...gallery].filter((u, i, all) => !!u && all.indexOf(u) === i);
}
