/** Configuration active : normalisation d'une configuration enregistrée (valeurs par défaut + migrations). */
import { DEFAULT_SYSTEM_CONFIG, HERO_SUBTITLE, LEGACY_HERO_SUBTITLE } from "./defaults";
import {
  DEFAULT_HOME_SECTIONS,
  DEFAULT_MODULES,
  HOME_SECTION_DEFAULT,
  type HomeSectionKey,
  type HomeSectionsConfig,
} from "./modules";
import { normalizeModulePages } from "./module-pages";
import type { SystemConfig } from "./types";
import { normalizeSocialLinks, syncSocialLinksToLegacy } from "./social-links";

/** Clé du cache local de la configuration (localStorage). */
export const STORAGE_KEY = "senauratech_superadmin_system_config_v2";

/** Complète une configuration enregistrée avec les valeurs par défaut et applique les migrations. */
export function normalizeSystemConfig(parsed: any): SystemConfig {
  // === VERSION GUARD: force-clear all mock showcase items on upgrade to v3.1.0 ===
  const savedVersion = parsed?.version || "0.0.0";
  const isPreV31 = savedVersion < "3.1.0";
  if (isPreV31) {
    // Wipe cached mock items — they are now managed exclusively via Admin Dashboard
    if (parsed.homeShowcase?.marketplacePros) parsed.homeShowcase.marketplacePros.items = [];
    if (parsed.homeShowcase?.boutique) parsed.homeShowcase.boutique.items = [];
    if (parsed.homeShowcase?.academy) parsed.homeShowcase.academy.items = [];
    // Also purge the hardcoded weekly solution programs
    if (parsed.homeShowcase?.weeklySolutions) parsed.homeShowcase.weeklySolutions.items = [];
    parsed.version = "3.1.0";
    // Persist the cleaned config back to localStorage
    localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
  }

  // Auto-migrate legacy default WhatsApp link if previously cached
  const legacyWhatsApp = "https://chat.whatsapp.com/FX3lEsEqU0CLD4xesnsDg9";
  const currentWhatsApp = "https://chat.whatsapp.com/LK5n8rhjbtfD4RVMeeZmon?s=cl&p=a&ilr=4";
  if (parsed.socials?.whatsappGroup && parsed.socials.whatsappGroup.includes(legacyWhatsApp)) {
    parsed.socials.whatsappGroup = currentWhatsApp;
  }
  if (parsed.socials?.whatsappChannel && parsed.socials.whatsappChannel.includes(legacyWhatsApp)) {
    parsed.socials.whatsappChannel = currentWhatsApp;
  }
  if (
    parsed.homeShowcase?.community?.whatsappGroupLink &&
    parsed.homeShowcase.community.whatsappGroupLink.includes(legacyWhatsApp)
  ) {
    parsed.homeShowcase.community.whatsappGroupLink = currentWhatsApp;
  }

  if (parsed.leadership?.title === "Les 5 Cofondateurs SEN AURA TECH")
    parsed.leadership.title = "Les 3 Cofondateurs SEN AURA TECH";
  {
    // Les 5 membres d'exemple d'origine (photos de stock) → les 3 cofondateurs, sans photo de stock
    const ids = (parsed.leadership?.items || []).map((m: any) => m?.id).join(",");
    if (ids === "cf-1,cf-2,cf-3,cf-4,cf-5") parsed.leadership.items = DEFAULT_SYSTEM_CONFIG.leadership.items;
  }

  // Équipe dirigeante : une révision par défaut plus récente remplace une ancienne copie enregistrée
  const loadedLeadership =
    (parsed.leadership?.revision ?? 0) < (DEFAULT_SYSTEM_CONFIG.leadership.revision ?? 0)
      ? DEFAULT_SYSTEM_CONFIG.leadership
      : parsed.leadership || DEFAULT_SYSTEM_CONFIG.leadership;

  // Deep merge with default to ensure any new keys exist
  const normalized: SystemConfig = {
    ...DEFAULT_SYSTEM_CONFIG,
    ...parsed,
    branding: { ...DEFAULT_SYSTEM_CONFIG.branding, ...parsed.branding },
    contacts: { ...DEFAULT_SYSTEM_CONFIG.contacts, ...parsed.contacts },
    legal: { ...DEFAULT_SYSTEM_CONFIG.legal, ...parsed.legal },
    socials: {
      ...DEFAULT_SYSTEM_CONFIG.socials,
      ...parsed.socials,
      links: normalizeSocialLinks(parsed.socials?.links, {
        ...DEFAULT_SYSTEM_CONFIG.socials,
        ...parsed.socials,
      }),
    },
    leadership: {
      ...DEFAULT_SYSTEM_CONFIG.leadership,
      ...(loadedLeadership || {}),
      // Une liste enregistrée (même vide) est respectée : l'admin doit pouvoir retirer des membres
      items: Array.isArray(loadedLeadership?.items) ? loadedLeadership.items : DEFAULT_SYSTEM_CONFIG.leadership.items,
    },
    commissions: { ...DEFAULT_SYSTEM_CONFIG.commissions, ...parsed.commissions },
    finance: { ...DEFAULT_SYSTEM_CONFIG.finance, ...parsed.finance },
    paymentGateways: { ...DEFAULT_SYSTEM_CONFIG.paymentGateways, ...parsed.paymentGateways },
    logistics: { ...DEFAULT_SYSTEM_CONFIG.logistics, ...parsed.logistics },
    promotions: { ...DEFAULT_SYSTEM_CONFIG.promotions, ...parsed.promotions },
    academy: {
      ...DEFAULT_SYSTEM_CONFIG.academy,
      ...parsed.academy,
      bootcamps: {
        ...DEFAULT_SYSTEM_CONFIG.academy.bootcamps,
        ...(parsed.academy?.bootcamps || {}),
        perks: Array.isArray(parsed.academy?.bootcamps?.perks)
          ? parsed.academy.bootcamps.perks
          : DEFAULT_SYSTEM_CONFIG.academy.bootcamps.perks,
        // Une liste enregistrée (même vide) est respectée : l'admin doit pouvoir retirer tous les bootcamps
        items: Array.isArray(parsed.academy?.bootcamps?.items)
          ? parsed.academy.bootcamps.items
          : DEFAULT_SYSTEM_CONFIG.academy.bootcamps.items,
      },
      courseWhatsAppGroups: Array.isArray(parsed.academy?.courseWhatsAppGroups)
        ? parsed.academy.courseWhatsAppGroups
        : DEFAULT_SYSTEM_CONFIG.academy.courseWhatsAppGroups,
    },
    security: { ...DEFAULT_SYSTEM_CONFIG.security, ...parsed.security },
    notifications: { ...DEFAULT_SYSTEM_CONFIG.notifications, ...parsed.notifications },
    categories: {
      ...DEFAULT_SYSTEM_CONFIG.categories,
      ...(parsed.categories || {}),
      ...Object.fromEntries(
        Object.entries(DEFAULT_SYSTEM_CONFIG.categories).map(([scope, defaults]) => [
          scope,
          Array.isArray(parsed.categories?.[scope]) ? parsed.categories[scope] : defaults,
        ]),
      ),
    },
    modules: { ...DEFAULT_MODULES, ...(parsed.modules || {}) },
    modulePages: normalizeModulePages(parsed.modulePages),
    adminDocuments: {
      folders: Array.isArray(parsed.adminDocuments?.folders)
        ? parsed.adminDocuments.folders
        : DEFAULT_SYSTEM_CONFIG.adminDocuments.folders,
      items: Array.isArray(parsed.adminDocuments?.items)
        ? parsed.adminDocuments.items
        : DEFAULT_SYSTEM_CONFIG.adminDocuments.items,
    },
    recruitmentAds: {
      ...DEFAULT_SYSTEM_CONFIG.recruitmentAds,
      ...(parsed.recruitmentAds || {}),
      sponsors: Array.isArray(parsed.recruitmentAds?.sponsors)
        ? parsed.recruitmentAds.sponsors
        : DEFAULT_SYSTEM_CONFIG.recruitmentAds.sponsors,
    },
    ecosystem: {
      ...DEFAULT_SYSTEM_CONFIG.ecosystem,
      ...(parsed.ecosystem || {}),
      partners: Array.isArray(parsed.ecosystem?.partners) ? parsed.ecosystem.partners : [],
    },
    homeSections: Object.fromEntries(
      (Object.keys(DEFAULT_HOME_SECTIONS) as HomeSectionKey[]).map((k) => [
        k,
        { ...HOME_SECTION_DEFAULT, ...(parsed.homeSections?.[k] || {}) },
      ]),
    ) as HomeSectionsConfig,
    homeShowcase: {
      ...DEFAULT_SYSTEM_CONFIG.homeShowcase,
      ...(parsed.homeShowcase || {}),
      hero: {
        ...DEFAULT_SYSTEM_CONFIG.homeShowcase.hero,
        ...(parsed.homeShowcase?.hero || {}),
        // ancien sous-titre par défaut enregistré → texte actuel
        ...(parsed.homeShowcase?.hero?.subtitle === LEGACY_HERO_SUBTITLE ? { subtitle: HERO_SUBTITLE } : {}),
      },
      marketplacePros: {
        ...DEFAULT_SYSTEM_CONFIG.homeShowcase.marketplacePros,
        ...(parsed.homeShowcase?.marketplacePros || {}),
        // Always use DEFAULT (empty []) — admins manage items via Dashboard
        items: [],
      },
      boutique: {
        ...DEFAULT_SYSTEM_CONFIG.homeShowcase.boutique,
        ...(parsed.homeShowcase?.boutique || {}),
        items: [],
      },
      academy: {
        ...DEFAULT_SYSTEM_CONFIG.homeShowcase.academy,
        ...(parsed.homeShowcase?.academy || {}),
        items: [],
      },
      weeklySolutions: {
        ...DEFAULT_SYSTEM_CONFIG.homeShowcase.weeklySolutions,
        ...(parsed.homeShowcase?.weeklySolutions || {}),
        items: parsed.homeShowcase?.weeklySolutions?.items || DEFAULT_SYSTEM_CONFIG.homeShowcase.weeklySolutions.items,
      },
      community: { ...DEFAULT_SYSTEM_CONFIG.homeShowcase.community, ...(parsed.homeShowcase?.community || {}) },
      testimonials: {
        ...DEFAULT_SYSTEM_CONFIG.homeShowcase.testimonials,
        ...(parsed.homeShowcase?.testimonials || {}),
        items: Array.isArray(parsed.homeShowcase?.testimonials?.items) ? parsed.homeShowcase.testimonials.items : [],
      },
    },
  };
  return syncSocialLinksToLegacy(normalized);
}
