/** Configuration active : chargement (appareil puis serveur), normalisation, sauvegarde et abonnement React. */
import { useSyncExternalStore } from "react";
import { configApi } from "@/services/api/endpoints/config";
import { DEFAULT_SYSTEM_CONFIG } from "./defaults";
import { STORAGE_KEY, normalizeSystemConfig } from "./store-normalize";
import { syncSocialLinksToLegacy } from "./social-links";
import type { SystemConfig } from "./types";

// ----------------------------------------------------------------------------
// LOCAL STORAGE & REACTIVE SYNC ENGINE (normalisation : ./store-normalize.ts)
// ----------------------------------------------------------------------------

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
    if (JSON.stringify(config) === JSON.stringify(currentConfig)) return;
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
    ...syncSocialLinksToLegacy(newConfig),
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

/** Met à jour le cache après une mutation confirmée par une API non-administrateur. */
export function acceptServerSystemConfig(config: SystemConfig): void {
  config = syncSocialLinksToLegacy(config);
  try {
    if (typeof window !== "undefined") localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch (err) {
    console.error("Failed to cache server configuration:", err);
  }
  notifyConfig(config);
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
