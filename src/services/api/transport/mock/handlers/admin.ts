/**
 * Faux serveur — domaine f. Administration (comptes, profils, sécurité, Voir comme, visite des espaces).
 * Fichier propre à ce domaine (aucun autre agent ne le modifie). Déjà enregistré dans mock/index.ts.
 * Données de démo supplémentaires (réglages de sécurité, IP surveillées, premières entrées du journal) :
 * `ensureAdminSeed`, idempotente, appelée à l'import et avant chaque handler (survit à une remise à zéro).
 *
 * Règles : voir contract/domains/admin.ts (mêmes schémas que les formulaires → 400 + fieldErrors).
 */
// Point d'entrée : les routes sont rangées par sujet dans ./admin/
import type { MockRoute } from "../router";
import { accountRoutes } from "./admin/accounts";
import { profileAdminRoutes } from "./admin/profiles";
import { securityRoutes } from "./admin/security";
import { providerRoutes } from "./admin/providers";
import { academyPayoutRoutes } from "./admin/academy-payouts";
import { auditSpaceRoutes } from "./admin/audit-spaces";
export { ensureAdminSeed } from "./admin/shared";

/** Ordre conservé : le routeur prend la première route qui correspond. */
export const adminRoutes: MockRoute[] = [
  ...accountRoutes,
  ...profileAdminRoutes,
  ...securityRoutes,
  ...providerRoutes,
  ...academyPayoutRoutes,
  ...auditSpaceRoutes,
];
