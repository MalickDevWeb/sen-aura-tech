/**
 * Configuration du site pilotée par l'administration (identité, contenus, modules, finances…).
 * Point d'entrée unique : le code est rangé par sujet dans ./system-config/
 *   types.ts / types-showcase.ts  formes des données · modules.ts  services et sections activables
 *   media.ts  photos par défaut · defaults.ts  valeurs d'usine · store.ts  chargement, sauvegarde, abonnement
 */
export { SEN_LEADERSHIP_DEFAULT_PHOTOS, PRESET_SEN_AVATARS } from "./system-config/media";
export type {
  TopBannerConfig,
  ContactConfig,
  SocialsConfig,
  LegalConfig,
  CommissionConfig,
  PaymentGatewayItem,
  FinanceConfig,
  LogisticsConfig,
  PromoConfig,
  AcademyCourseWhatsAppGroup,
  BootcampItem,
  BootcampsSectionConfig,
  AcademyConfig,
  SecurityConfig,
  NotificationsConfig,
  AdminDocumentFolder,
  AdminDocumentItem,
  AdminDocumentsConfig,
  DonationsConfig,
  SystemConfig,
} from "./system-config/types";
export type { SocialLinkConfig, SocialLinkKind } from "./system-config/social-links";
export {
  activeSocialLinks,
  isPublicSocialUrl,
  legacySocialLinks,
  normalizeSocialLinks,
  SOCIAL_PLATFORM_OPTIONS,
} from "./system-config/social-links";
export type { CategoriesConfig, CategoryScope, BusinessCategory } from "./system-config/categories";
export {
  DEFAULT_CATEGORIES,
  activeCategories,
  categoryOptions,
  categoryGroups,
  topLevelCategories,
  childCategories,
  hierarchicalCategoryOptions,
} from "./system-config/categories";
export type {
  ShowcaseProItem,
  ShowcaseProductItem,
  ShowcaseCourseItem,
  ShowcaseProgramItem,
  ShowcaseProjectType,
  EcosystemPartnerItem,
  EcosystemConfig,
  TestimonialItem,
  HomeShowcaseConfig,
  TeamMemberItem,
  LeadershipConfig,
} from "./system-config/types-showcase";
export type {
  ModuleKey,
  ModulesConfig,
  HomeSectionKey,
  HomeSectionConfig,
  HomeSectionsConfig,
} from "./system-config/modules";
export {
  TAB_MODULES,
  ROLE_MODULES,
  isModuleOn,
  isTabOpen,
  isRoleAvailable,
  isRoleRegistrationOpen,
  DEFAULT_MODULES,
  DEFAULT_HOME_SECTIONS,
} from "./system-config/modules";
export type { ModulePageConfig, ModulePagesConfig } from "./system-config/module-pages";
export { DEFAULT_MODULE_PAGES } from "./system-config/module-pages";
export { useModulePage } from "./system-config/use-module-page";
export { DEFAULT_SYSTEM_CONFIG } from "./system-config/defaults";
export {
  loadSystemConfig,
  getLastConfigSync,
  hydrateSystemConfigFromServer,
  saveSystemConfig,
  acceptServerSystemConfig,
  resetSystemConfigToDefaults,
  subscribeSystemConfig,
  getActiveSystemConfig,
  useSystemConfig,
  documentLogoUrl,
} from "./system-config/store";
