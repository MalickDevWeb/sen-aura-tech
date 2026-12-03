import { pathForTab } from "@/shared/routes";

/* ---------------- URL ---------------- */

export function cofounderHref(id: string): string {
  return pathForTab("cofondateur", { id });
}

/** Ouvre la page d'un cofondateur (URL partageable, bouton « retour » du navigateur). */
export function openCofounder(id: string, navigate: (tab: string) => void): void {
  window.history.pushState({}, "", cofounderHref(id));
  navigate("cofondateur");
  window.scrollTo({ top: 0, behavior: "auto" });
}
