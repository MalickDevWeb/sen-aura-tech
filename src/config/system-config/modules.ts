/** Pilotage : services ouverts / fermés et sections de l'accueil. */
import type { SystemConfig } from "./types";

/* ---------------- Pilotage : services et sections activables ---------------- */

/** Services de la plateforme que l'administration peut ouvrir ou fermer aux visiteurs. */
export type ModuleKey =
  | "boutique"
  | "marketplace"
  | "academy"
  | "ambassadeurs"
  | "partenaires"
  | "weeklyApps"
  | "projects"
  | "donations"
  | "quotes"
  | "aiAssistant";
export type ModulesConfig = Record<ModuleKey, boolean>;

/** Sections de la page d'accueil (titre / sous-titre vides = textes par défaut). */
export type HomeSectionKey = "services" | "about" | "steps" | "spaces" | "why" | "team" | "faq" | "cta";
export interface HomeSectionConfig {
  enabled: boolean;
  title: string;
  subtitle: string;
}
export type HomeSectionsConfig = Record<HomeSectionKey, HomeSectionConfig>;

/** Page (onglet) → service dont elle dépend. */
export const TAB_MODULES: Partial<Record<string, ModuleKey>> = {
  boutique: "boutique",
  // « Ouvrir ma boutique » : fermée avec la Boutique
  vendre: "boutique",
  marketplace: "marketplace",
  academy: "academy",
  ambassadeur: "ambassadeurs",
  ecosystem: "partenaires",
  une_semaine_une_solution: "weeklyApps",
  projects: "projects",
  donations: "donations",
};

/** Rôle métier → module dont il dépend (absent = toujours disponible). */
export const ROLE_MODULES: Partial<Record<string, ModuleKey>> = {
  FORMATEUR: "academy",
  VENDEUR: "boutique",
  PROFESSIONAL: "marketplace",
  AMBASSADOR: "ambassadeurs",
};

export function isModuleOn(config: Pick<SystemConfig, "modules"> | null | undefined, key: ModuleKey): boolean {
  return config?.modules?.[key] !== false;
}

/** Un espace / rôle est-il actif dans la configuration (module activé) ? */
export function isRoleAvailable(config: Pick<SystemConfig, "modules"> | null | undefined, role: string): boolean {
  const key = ROLE_MODULES[role];
  return !key || isModuleOn(config, key);
}

/** Un rôle est-il ouvert à l'inscription (module activé + interrupteur d'inscription ouvert) ? */
export function isRoleRegistrationOpen(
  config: Pick<SystemConfig, "modules" | "security"> | null | undefined,
  role: string,
): boolean {
  if (!isRoleAvailable(config, role)) return false;
  const sec = config?.security;
  if (!sec) return true;
  if (role === "CLIENT") return sec.allowClientRegistrations !== false;
  if (role === "FORMATEUR") return sec.allowFormateurRegistrations !== false;
  if (role === "PROFESSIONAL" || role === "VENDEUR") return sec.allowProRegistrations !== false;
  if (role === "AMBASSADOR") return sec.allowAmbassadorRegistrations !== false;
  return true;
}

/** Une page est-elle ouverte aux visiteurs ? (les pages sans service associé le sont toujours) */
export function isTabOpen(config: Pick<SystemConfig, "modules"> | null | undefined, tab: string): boolean {
  const key = TAB_MODULES[tab];
  return !key || isModuleOn(config, key);
}

export const HOME_SECTION_DEFAULT: HomeSectionConfig = { enabled: true, title: "", subtitle: "" };

export const DEFAULT_MODULES: ModulesConfig = {
  boutique: true,
  marketplace: true,
  academy: true,
  ambassadeurs: true,
  partenaires: true,
  weeklyApps: true,
  projects: true,
  donations: true,
  quotes: true,
  aiAssistant: true,
};

export const DEFAULT_HOME_SECTIONS: HomeSectionsConfig = {
  services: { ...HOME_SECTION_DEFAULT },
  about: { ...HOME_SECTION_DEFAULT },
  steps: { ...HOME_SECTION_DEFAULT },
  spaces: { ...HOME_SECTION_DEFAULT },
  why: { ...HOME_SECTION_DEFAULT },
  team: { ...HOME_SECTION_DEFAULT },
  faq: { ...HOME_SECTION_DEFAULT },
  cta: { ...HOME_SECTION_DEFAULT },
};
