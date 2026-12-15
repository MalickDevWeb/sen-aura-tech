/**
 * Configuration globale du site et santé du service. Voir contract/endpoints.ts (domaine « config »).
 * Réponses passées par ../mappers/platform.ts.
 */
import { request } from "../transport";
import { f, mapped, mapper, shape } from "../mappers/core";
import { toConfigSaved, toHealth, toSiteConfigResponse } from "../mappers/platform";
import type { BusinessCategory, CategoryScope } from "@/config/system-config";

const toBusinessCategory = mapper<BusinessCategory>({
  id: f.str(),
  label: f.str(),
  active: f.optBool(),
  keywords: f.strList(),
  aliases: f.strList(),
  parentId: f.optStr(),
  createdByUserId: f.optStr(),
  createdByRole: f.optOneOf(["VENDEUR", "FORMATEUR", "ADMIN"] as const),
  createdAt: f.optStr(),
});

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

export const categoryApi = {
  create(scope: CategoryScope, label: string, parentId?: string) {
    return mapped(
      request("POST", "/api/v1/contenu/categories", { body: { scope, label, parentId } }),
      shape({ category: f.obj(toBusinessCategory) }),
    );
  },
  delete(scope: CategoryScope, id: string) {
    return mapped(
      request("DELETE", `/api/v1/contenu/categories/${encodeURIComponent(scope)}/${encodeURIComponent(id)}`),
      shape({ id: f.str(), scope: f.str() }),
    );
  },
};

export const healthApi = {
  get() {
    return mapped(request("GET", "/api/health"), toHealth);
  },
};
