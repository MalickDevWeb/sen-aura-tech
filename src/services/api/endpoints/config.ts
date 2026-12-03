/** Configuration globale du site et santé du service. Voir contract/endpoints.ts (domaine « config »). */
import { request } from "../transport";

export const configApi = {
  /** Public. `config: null` = rien en base, le frontend garde ses valeurs par défaut. */
  get<T = Record<string, unknown>>() {
    return request<{ config: T | null }>("GET", "/api/config");
  },

  /** Admin uniquement. 400 = invalide, 413 = > 1 Mo. */
  save<T extends object>(config: T) {
    return request<{ updatedAt: string }>("PUT", "/api/admin/config", { body: { config } });
  },
};

export const healthApi = {
  get() {
    return request<{ service: string; mode?: "mock" | "http"; databaseConfigured: boolean; timestamp: string }>(
      "GET",
      "/api/health",
    );
  },
};
