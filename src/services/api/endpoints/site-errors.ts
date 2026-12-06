/**
 * Erreurs du site (onglet « Erreurs » de l'administration) : problèmes remontés par Sentry, lus par le serveur avec
 * son propre jeton (le navigateur ne parle jamais à Sentry). Contrat : contract/domains/admin/site-errors.ts.
 * Réponse passée par ../mappers/site-errors.ts.
 */
import type { SiteErrorPeriod } from "../contract/domains/admin/site-errors";
import { request } from "../transport";
import { mapped } from "../mappers/core";
import { toSiteErrors } from "../mappers/site-errors";

export const siteErrorsApi = {
  /** `configured: false` (liste vide) tant que SENTRY_API_TOKEN manque sur le serveur. */
  list(periode: SiteErrorPeriod = "24h") {
    return mapped(request("GET", "/api/v1/plateforme/admin/erreurs", { query: { periode } }), toSiteErrors);
  },
};
