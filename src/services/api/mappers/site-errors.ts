/**
 * Mappeurs des erreurs du site (onglet « Erreurs » de l'administration). Contrat : contract/domains/admin/site-errors.ts.
 * Un niveau inconnu de Sentry est gardé tel quel (l'écran l'affiche en neutre) ; un lien qui n'est pas en https est
 * vidé (l'écran n'ouvre jamais autre chose qu'une page Sentry).
 */
import { SITE_ISSUE_LEVELS, type SiteErrorsDTO, type SiteIssueDTO } from "../contract/domains/admin/site-errors";
import { f, mapper, shape } from "./core";

const httpsOnly = (v: unknown): string => (typeof v === "string" && v.trim().startsWith("https://") ? v.trim() : "");

export const toSiteIssue = mapper<SiteIssueDTO>({
  id: f.str(),
  shortId: f.str(),
  title: f.str(),
  culprit: f.str(),
  level: f.knownOrRaw(SITE_ISSUE_LEVELS, "error"),
  count: f.num(),
  userCount: f.num(),
  firstSeen: f.orNull(f.optDate()),
  lastSeen: f.orNull(f.optDate()),
  permalink: f.custom(httpsOnly),
});

export const toSiteErrors: (raw: unknown) => SiteErrorsDTO = shape({
  configured: f.bool(),
  issues: f.list(toSiteIssue),
});
