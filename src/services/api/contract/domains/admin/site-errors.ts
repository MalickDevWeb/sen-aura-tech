/**
 * Contrat API, administration : erreurs du site (onglet « Erreurs »), problèmes remontés par Sentry et lus par le
 * serveur (api/contracts/v1/plateforme.yaml, route `nouveau.plateforme.admin.erreurs`). Le jeton Sentry reste sur
 * le serveur : le navigateur ne parle jamais à Sentry, il ouvre seulement le lien `permalink` d'un problème.
 * Permission : plateforme.erreurs (lire) — voir route-permissions.ts.
 */
import type { EndpointSpec } from "../../endpoints";
import { F } from "./schemas";
import { ADMIN, E401, E403 } from "./endpoint-errors";

/** Période d'observation (`?periode=`), 24 h par défaut. */
export const SITE_ERROR_PERIODS = ["24h", "7j", "14j"] as const;
export type SiteErrorPeriod = (typeof SITE_ERROR_PERIODS)[number];

/** Niveaux de Sentry ; une valeur inconnue est gardée telle quelle. */
export const SITE_ISSUE_LEVELS = ["fatal", "error", "warning", "info", "debug"] as const;
export type SiteIssueLevel = (typeof SITE_ISSUE_LEVELS)[number];

/** ProblemeSiteDto — un problème (issue) remonté par Sentry. */
export interface SiteIssueDTO {
  id: string;
  /** Code court Sentry (SEN-AURA-TECH-FRONTEND-1A). */
  shortId: string;
  title: string;
  /** Où l'erreur se produit (fonction, page) ; "" si inconnu. */
  culprit: string;
  level: SiteIssueLevel;
  /** Occurrences. */
  count: number;
  /** Utilisateurs touchés. */
  userCount: number;
  firstSeen: string | null;
  lastSeen: string | null;
  /** Lien https du problème dans Sentry ; "" s'il manque. */
  permalink: string;
}

/** Réponse de GET /api/v1/plateforme/admin/erreurs. */
export interface SiteErrorsDTO {
  /** Faux tant que SENTRY_API_TOKEN manque sur le serveur (issues vide). */
  configured: boolean;
  issues: SiteIssueDTO[];
}

export const ADMIN_SITE_ERRORS_ENDPOINTS: EndpointSpec[] = [
  {
    id: "nouveau.plateforme.admin.erreurs",
    method: "GET",
    path: "/api/v1/plateforme/admin/erreurs",
    auth: ADMIN,
    request: "?periode=24h | 7j | 14j (24h par défaut)",
    response:
      "{ configured: boolean, issues: SiteIssueDTO[] } — problèmes non résolus vus pendant la période, du plus récent " +
      "au plus ancien (50 au plus) ; configured: false (issues vide) tant que SENTRY_API_TOKEN manque sur le serveur",
    errors: [
      { status: 400, when: "Période invalide : 24h, 7j ou 14j. (fieldErrors.periode)" },
      E401,
      E403,
      { status: 503, when: "Sentry refuse le jeton du serveur, ne connaît pas le projet, ou ne répond pas (10 s)" },
    ],
    notes:
      "Onglet « Erreurs » de l'administration. Le serveur appelle l'API REST de Sentry avec son jeton (jamais renvoyé) ; " +
      "variables du serveur : SENTRY_API_TOKEN (obligatoire), SENTRY_ORG, SENTRY_PROJECT, SENTRY_API_URL (facultatives).",
    status: "done",
    owner: F,
  },
];
