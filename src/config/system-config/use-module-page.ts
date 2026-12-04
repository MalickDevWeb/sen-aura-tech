/** Contenu personnalisé de la page d'un service (voir module-pages.ts) ; fichier séparé pour éviter un cycle avec store. */
import { useSystemConfig } from "./store";
import type { ModuleKey } from "./modules";
import { MODULE_PAGE_DEFAULT, type ModulePageConfig } from "./module-pages";

/** Chaînes vides = valeurs par défaut de la page. */
export function useModulePage(key: ModuleKey): ModulePageConfig {
  const config = useSystemConfig();
  return { ...MODULE_PAGE_DEFAULT, ...(config.modulePages?.[key] || {}) };
}
