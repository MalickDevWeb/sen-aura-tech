/** Configuration globale du site + santé du service. */
import { audit, commit } from "../db";
import { fail, ok, type MockRoute } from "../router";
import { isObject } from "./shared";
import { siteConfigSchema } from "../../../contract/domains/admin";
import { validate } from "@/shared/validation";

const MAX_CONFIG_BYTES = 1_000_000;

export const configRoutes: MockRoute[] = [
  {
    method: "GET",
    path: "/api/config",
    auth: "public",
    handler: (ctx) => ok({ config: ctx.db.config.site ?? null }),
  },
  {
    method: "PUT",
    path: "/api/admin/config",
    auth: ["ADMIN"],
    handler: (ctx) => {
      const config = ctx.body?.config;
      if (!isObject(config)) return fail(400, "Configuration invalide.");
      // Même schéma que le formulaire de configuration (textes, liens, médias) → 400 + fieldErrors.
      const checked = validate(siteConfigSchema, config);
      if (!checked.ok) {
        return fail(400, Object.values(checked.errors)[0] || "Configuration invalide.", {
          fieldErrors: checked.errors,
        });
      }
      if (new Blob([JSON.stringify(config)]).size > MAX_CONFIG_BYTES) {
        return fail(413, "Configuration trop volumineuse (images à téléverser plutôt qu'intégrer).");
      }
      const updatedAt = new Date().toISOString();
      ctx.db.config = { site: { ...config, updatedBy: ctx.user!.email || ctx.user!.phone }, updatedAt };
      audit(ctx.user!.id, "CONFIG_UPDATED");
      commit();
      return ok({ updatedAt });
    },
  },
  {
    method: "GET",
    path: "/api/health",
    auth: "public",
    handler: () =>
      ok({
        service: "sen-aura-tech-api",
        databaseConfigured: false,
        readDatabase: false,
        outboxLagSeconds: 0,
        timestamp: new Date().toISOString(),
      }),
  },
];
