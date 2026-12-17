/** Configuration d'usine (valeurs utilisées tant que l'administration n'a rien modifié). */
import { DEFAULT_HOME_SECTIONS, DEFAULT_MODULES } from "./modules";
import { DEFAULT_MODULE_PAGES } from "./module-pages";
import type { SystemConfig } from "./types";
import { DEFAULT_BRANDING, DEFAULT_CONTACTS, DEFAULT_LEGAL, DEFAULT_SOCIALS } from "./defaults-identity";
import { DEFAULT_LEADERSHIP } from "./defaults-leadership";
import {
  DEFAULT_ACADEMY,
  DEFAULT_ADMIN_DOCUMENTS,
  DEFAULT_COMMISSIONS,
  DEFAULT_DONATIONS,
  DEFAULT_FINANCE,
  DEFAULT_LOGISTICS,
  DEFAULT_NOTIFICATIONS,
  DEFAULT_PAYMENT_GATEWAYS,
  DEFAULT_PROMOTIONS,
  DEFAULT_SECURITY,
} from "./defaults-business";
import { DEFAULT_ECOSYSTEM, DEFAULT_HOME_SHOWCASE } from "./defaults-showcase";
import { DEFAULT_RECRUITMENT_ADS } from "./defaults-recruitment-ads";
import { DEFAULT_CATEGORIES } from "./categories";

export { HERO_SUBTITLE, LEGACY_HERO_SUBTITLE } from "./defaults-showcase";

// ----------------------------------------------------------------------------
// DEFAULT FACTORY CONFIGURATION (modules / homeSections ajoutés en fin d'objet)
// Sections rangées dans ./defaults-*.ts, recomposées ici dans le même ordre.
// ----------------------------------------------------------------------------
export const DEFAULT_SYSTEM_CONFIG: SystemConfig = {
  version: "3.1.0",
  lastUpdated: new Date().toISOString(),
  updatedBy: "Super Admin (senauratech@gmail.com)",
  branding: DEFAULT_BRANDING,
  contacts: DEFAULT_CONTACTS,
  legal: DEFAULT_LEGAL,
  socials: DEFAULT_SOCIALS,
  leadership: DEFAULT_LEADERSHIP,
  commissions: DEFAULT_COMMISSIONS,
  finance: DEFAULT_FINANCE,
  paymentGateways: DEFAULT_PAYMENT_GATEWAYS,
  logistics: DEFAULT_LOGISTICS,
  promotions: DEFAULT_PROMOTIONS,
  academy: DEFAULT_ACADEMY,
  security: DEFAULT_SECURITY,
  notifications: DEFAULT_NOTIFICATIONS,
  donations: DEFAULT_DONATIONS,
  categories: DEFAULT_CATEGORIES,
  homeShowcase: DEFAULT_HOME_SHOWCASE,
  modules: DEFAULT_MODULES,
  homeSections: DEFAULT_HOME_SECTIONS,
  ecosystem: DEFAULT_ECOSYSTEM,
  modulePages: DEFAULT_MODULE_PAGES,
  adminDocuments: DEFAULT_ADMIN_DOCUMENTS,
  recruitmentAds: DEFAULT_RECRUITMENT_ADS,
};
