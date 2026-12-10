/**
 * Pages des services, personnalisables depuis Paramètres → « Pages des services » (comme les réglages d'une
 * extension WordPress) : titre, sous-titre et photo du bandeau, message affiché quand le service est fermé.
 * Un champ vide = texte ou photo par défaut de la page.
 */
import type { ModuleKey } from "./modules";

export interface ModulePageConfig {
  title: string;
  subtitle: string;
  /** Photo du bandeau (remplace la bannière illustrée par défaut) */
  image: string;
  /** Message de la page « momentanément indisponible » quand le service est fermé */
  closedMessage: string;
}
export type ModulePagesConfig = Record<ModuleKey, ModulePageConfig>;

export const MODULE_PAGE_DEFAULT: ModulePageConfig = { title: "", subtitle: "", image: "", closedMessage: "" };

const KEYS: ModuleKey[] = [
  "boutique",
  "marketplace",
  "academy",
  "ambassadeurs",
  "partenaires",
  "weeklyApps",
  "projects",
  "donations",
  "quotes",
  "aiAssistant",
];

export const DEFAULT_MODULE_PAGES = Object.fromEntries(
  KEYS.map((k) => [k, { ...MODULE_PAGE_DEFAULT }]),
) as ModulePagesConfig;

/** Lecture tolérante (config ancienne sans `modulePages`, ou incomplète). */
export const normalizeModulePages = (raw: unknown): ModulePagesConfig => {
  const src = (raw && typeof raw === "object" ? raw : {}) as Partial<Record<ModuleKey, Partial<ModulePageConfig>>>;
  return Object.fromEntries(KEYS.map((k) => [k, { ...MODULE_PAGE_DEFAULT, ...(src[k] || {}) }])) as ModulePagesConfig;
};
