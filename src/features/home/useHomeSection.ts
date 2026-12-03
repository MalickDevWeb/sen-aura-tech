/**
 * Réglages d'une section de l'accueil (Admin → Pilotage du site / Paramètres → Sections de l'accueil) :
 * affichée ou non, titre et sous-titre personnalisés (vide = texte par défaut).
 */
import { useSystemConfig, type HomeSectionKey } from "@/config/system-config";

export function useHomeSection(key: HomeSectionKey): { enabled: boolean; title: string; subtitle: string } {
  const s = useSystemConfig().homeSections?.[key];
  return { enabled: s?.enabled !== false, title: s?.title?.trim() || "", subtitle: s?.subtitle?.trim() || "" };
}
