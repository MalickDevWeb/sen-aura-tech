/**
 * Faux serveur — domaine e. Ambassadeurs.
 * Fichier propre à ce domaine (aucun autre agent ne le modifie). Déjà enregistré dans mock/index.ts.
 * Données de démo supplémentaires : ajoutées par `ensureAmbassadorsSeed` (idempotente, appelée à l'import et
 * avant chaque requête du domaine), sans modifier seed.ts.
 *
 * Règles (identiques au contrat contract/domains/ambassadors.ts) :
 * - périmètre ambassadeur = candidature VALIDE rattachée au compte de la session (sinon 403) ; l'admin voit tout ;
 * - chaque corps est revalidé avec LE MÊME schéma zod que le formulaire (400 + fieldErrors) ;
 * - « Projet signé » / « Payé » réservés à l'admin ; retrait plafonné au solde disponible ;
 * - vérification publique d'un matricule : jamais de téléphone ni d'email.
 */
// Point d'entrée : les routes sont rangées par sujet dans ./ambassadors/
import type { MockRoute } from "../router";
import { applicationRoutes } from "./ambassadors/applications";
import { profileRoutes } from "./ambassadors/profile";
import { prospectRoutes } from "./ambassadors/prospects";
import { payoutRoutes } from "./ambassadors/payouts";
import { leaderboardRoutes } from "./ambassadors/leaderboard";
export { ensureAmbassadorsSeed } from "./ambassadors/shared";

/** Ordre conservé : le routeur prend la première route qui correspond. */
export const ambassadorsRoutes: MockRoute[] = [
  ...applicationRoutes,
  ...profileRoutes,
  ...prospectRoutes,
  ...payoutRoutes,
  ...leaderboardRoutes,
];
