/**
 * Faux serveur — domaine d. Espace client, espace prestataire.
 * Mêmes règles que la future API (voir contract/domains/workspace.ts) :
 * - /api/client/* : uniquement les données de l'utilisateur du jeton ;
 * - /api/pro/*    : rôle PROFESSIONAL, profil validé, SA fiche / SES missions / SES réalisations / SES retraits ;
 * - chaque écriture revalide le corps avec le schéma zod du contrat (400 + fieldErrors).
 * Données de démo supplémentaires : `ensureWorkspaceSeed` (idempotente, rejouée après une remise à zéro).
 */
// Point d'entrée : les routes sont rangées par sujet dans ./workspace/
import type { MockRoute } from "../router";
import { clientRoutes } from "./workspace/client";
import { proProfileRoutes } from "./workspace/pro-profile";
import { proMissionRoutes } from "./workspace/pro-missions";
import { proEarningRoutes } from "./workspace/pro-earnings";
import { proPortfolioRoutes } from "./workspace/pro-portfolio";
import { adminMissionRoutes } from "./workspace/admin-missions";
import { clientBookingRoutes } from "./workspace/client-bookings";
export { ensureWorkspaceSeed } from "./workspace/shared";

/** Ordre conservé : le routeur prend la première route qui correspond. */
export const workspaceRoutes: MockRoute[] = [
  ...clientRoutes,
  ...proProfileRoutes,
  ...proMissionRoutes,
  ...proEarningRoutes,
  ...proPortfolioRoutes,
  ...adminMissionRoutes,
  ...clientBookingRoutes,
];
