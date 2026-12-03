/**
 * Configuration globale du site et santé du service. Voir contract/endpoints.ts (domaine « config »).
 * Réponses passées par ../mappers/platform.ts.
 */
import { request } from "../transport";
import { mapped } from "../mappers/core";
import { toConfigSaved, toHealth, toSiteConfigResponse } from "../mappers/platform";

export const configApi = {
  /** Public. `config: null` = rien en base, le frontend garde ses valeurs par défaut. Réglages transmis tels quels (JSON libre). */
  get<T = Record<string, unknown>>() {
    return mapped(request("GET", "/api/config"), (raw) => toSiteConfigResponse<T>(raw));
  },

  /** Admin uniquement. 400 = invalide, 413 = > 1 Mo. */
  save<T extends object>(config: T) {
    return mapped(request("PUT", "/api/admin/config", { body: { config } }), toConfigSaved);
  },
};

export const healthApi = {
  get() {
    return mapped(request("GET", "/api/health"), toHealth);
  },
};
