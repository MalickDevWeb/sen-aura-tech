/** Configuration active : chargement (appareil puis serveur), normalisation, sauvegarde et abonnement React. */
import { useSyncExternalStore } from "react";
import { configApi } from "@/services/api/endpoints/config";
import { DEFAULT_SYSTEM_CONFIG, HERO_SUBTITLE, LEGACY_HERO_SUBTITLE } from "./defaults";
import {
  DEFAULT_HOME_SECTIONS,
  DEFAULT_MODULES,
  HOME_SECTION_DEFAULT,
  type HomeSectionKey,
  type HomeSectionsConfig,
} from "./modules";
import type { SystemConfig } from "./types";

// ----------------------------------------------------------------------------
// LOCAL STORAGE & REACTIVE SYNC ENGINE
// ----------------------------------------------------------------------------
const STORAGE_KEY = "senauratech_superadmin_system_config_v2";

type ConfigListener = (config: SystemConfig) => void;
const listeners = new Set<ConfigListener>();

export function loadSystemConfig(): SystemConfig {
  if (typeof window === "undefined") {
    return DEFAULT_SYSTEM_CONFIG;
  }
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return DEFAULT_SYSTEM_CONFIG;
    return normalizeSystemConfig(JSON.parse(saved));
  } catch (err) {
    console.error("Failed to load system config from storage, using defaults:", err);
    return DEFAULT_SYSTEM_CONFIG;
  }
}

/** Complète une configuration enregistrée avec les valeurs par défaut et applique les migrations. */
function normalizeSystemConfig(parsed: any): SystemConfig {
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
  return {
    ...DEFAULT_SYSTEM_CONFIG,
    ...parsed,
    branding: { ...DEFAULT_SYSTEM_CONFIG.branding, ...parsed.branding },
    contacts: { ...DEFAULT_SYSTEM_CONFIG.contacts, ...parsed.contacts },
    legal: { ...DEFAULT_SYSTEM_CONFIG.legal, ...parsed.legal },
    socials: { ...DEFAULT_SYSTEM_CONFIG.socials, ...parsed.socials },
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
    academy: { ...DEFAULT_SYSTEM_CONFIG.academy, ...parsed.academy },
    security: { ...DEFAULT_SYSTEM_CONFIG.security, ...parsed.security },
    notifications: { ...DEFAULT_SYSTEM_CONFIG.notifications, ...parsed.notifications },
    modules: { ...DEFAULT_MODULES, ...(parsed.modules || {}) },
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
}

/* ------------------------------------------------------------------
 * Synchronisation serveur : la configuration est stockée en base
 * (GET /api/config public, PUT /api/admin/config admin) pour s'appliquer à
 * tous les visiteurs. Le localStorage ne sert plus que de cache local.
 * ------------------------------------------------------------------ */
let lastServerSync: Promise<boolean> = Promise.resolve(true);

/** Résultat du dernier envoi au serveur (true = enregistré pour tous). */
export function getLastConfigSync(): Promise<boolean> {
  return lastServerSync;
}

function notifyConfig(config: SystemConfig) {
  listeners.forEach((listener) => {
    try {
      listener(config);
    } catch (e) {
      console.error("Config listener error:", e);
    }
  });
}

/** Charge la configuration du serveur (appelé au démarrage de l'application). */
export async function hydrateSystemConfigFromServer(): Promise<void> {
  if (typeof window === "undefined") return;
  try {
    const res = await configApi.get<SystemConfig>();
    if (!res.ok || !res.data?.config) return; // rien en base : on garde le cache / les valeurs par défaut
    const config = normalizeSystemConfig(res.data.config);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    } catch {}
    notifyConfig(config);
  } catch {
    // hors ligne : le cache local reste en vigueur
  }
}

async function pushSystemConfig(config: SystemConfig): Promise<boolean> {
  const res = await configApi.save(config);
  return res.ok;
}

export function saveSystemConfig(newConfig: SystemConfig, updatedBy = "Super Admin"): SystemConfig {
  const finalConfig: SystemConfig = {
    ...newConfig,
    lastUpdated: new Date().toISOString(),
    updatedBy,
  };
  try {
    if (typeof window !== "undefined") {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(finalConfig));
    }
  } catch (err) {
    console.error("Failed to write system config to localStorage:", err);
  }
  notifyConfig(finalConfig);
  lastServerSync = pushSystemConfig(finalConfig);
  return finalConfig;
}

export function resetSystemConfigToDefaults(): SystemConfig {
  return saveSystemConfig(DEFAULT_SYSTEM_CONFIG, "Super Admin (Restauration Usine)");
}

export function subscribeSystemConfig(listener: ConfigListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

// Current memory singleton
let currentConfig = loadSystemConfig();
subscribeSystemConfig((cfg) => {
  currentConfig = cfg;
});

export function getActiveSystemConfig(): SystemConfig {
  return currentConfig;
}

// React Hook for dynamic configuration subscription
/**
 * Configuration du site, réactive. Pendant l'hydratation, React utilise les valeurs par défaut (identiques au rendu
 * serveur : pas d'erreur « Hydration failed »), puis affiche aussitôt la configuration enregistrée.
 */
export function useSystemConfig(): SystemConfig {
  return useSyncExternalStore(subscribeSystemConfig, getActiveSystemConfig, getServerSystemConfig);
}

const getServerSystemConfig = () => DEFAULT_SYSTEM_CONFIG;

/**
 * Logo imprimé sur les documents (factures, devis, certificats) : celui configuré dans l'administration,
 * sinon le logo officiel. `variant` choisit la version officielle par défaut selon la place disponible.
 */
export function documentLogoUrl(
  config: SystemConfig = getActiveSystemConfig(),
  variant: "stacked" | "mark" | "horizontal" = "stacked",
): string {
  const custom = config.branding?.logoUrl?.trim();
  if (custom) return custom;
  return variant === "mark"
    ? "/brand/logo-mark.png"
    : variant === "horizontal"
      ? "/brand/logo-horizontal.png"
      : "/brand/logo-stacked.png";
}
