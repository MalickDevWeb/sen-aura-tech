/**
 * Contrat API — domaine e. Ambassadeurs.
 * Fichier propre à ce domaine : chaque route spécifiée ici remplace automatiquement l'entrée « todo »
 * correspondante (même méthode + chemin) dans contract/endpoints.ts. Types du domaine : déclarés ici (export).
 *
 * Règles du domaine (mêmes pour le faux serveur et le futur backend Rust) :
 * - Un ambassadeur = une candidature au statut VALIDE, rattachée à un compte (userId), avec un matricule UNIQUE
 *   (`ambassadorCode`, ex. "SAT-AMB-0007"). Le rôle du compte n'est pas déterminant : c'est la candidature validée
 *   rattachée au compte qui ouvre l'espace ambassadeur (sinon 403 « Accès réservé aux ambassadeurs validés »).
 * - Cloisonnement : un ambassadeur ne lit / modifie que SES prospects, commissions et retraits (matricule de sa session ;
 *   jamais celui envoyé dans le corps). L'admin voit et gère tout.
 * - Les étapes « Projet signé » et « Payé » d'un prospect (qui génèrent / valident une commission) sont réservées à l'admin.
 * - Solde disponible = commissions gagnées (COMMISSION_VALIDEE, PAIEMENT_DEMANDE, PAYE) − retraits versés − retraits en attente.
 *   Une demande de retrait ne peut jamais dépasser ce solde.
 * - QR code / lien public : chaque ambassadeur validé a SON lien `${origin}/ambassadeurs?amb=<MATRICULE>` (ancien format /?tab=ambassadeur&amb= accepté).
 *   Le site vérifie le matricule à l'arrivée (GET /api/ambassadors/verify/:code) et, s'il est actif, mémorise le parrain
 *   30 jours (clé AMBASSADOR_REFERRER_STORAGE_KEY, via @/shared/storage) : il est joint aux inscriptions, commandes et
 *   demandes de devis suivantes (`referrerCode`).
 */
// Point d'entrée : parrainage, DTO et routes rangés dans ./ambassadors/
import type { EndpointSpec } from "../endpoints";
import { AMBASSADORS_NETWORK_ENDPOINTS } from "./ambassadors/endpoints-network";
import { AMBASSADORS_PROSPECTS_ENDPOINTS } from "./ambassadors/endpoints-prospects";
import { AMBASSADORS_EARNINGS_ENDPOINTS } from "./ambassadors/endpoints-earnings";

export {
  AMBASSADOR_REFERRER_STORAGE_KEY,
  AMBASSADOR_LINK_PARAM,
  REFERRER_TTL_DAYS,
  buildAmbassadorLink,
  normalizeReferrerCode,
  referrerCodeField,
} from "./ambassadors/referral";
export type { AmbassadorReferrer } from "./ambassadors/referral";
export type {
  AmbassadorApplicationStatus,
  AmbassadorMeDTO,
  AmbassadorPublicCardDTO,
  AmbassadorCommissionSummaryDTO,
  AmbassadorLeaderboardRowDTO,
  AmbassadorStatsDTO,
  AmbassadorProspectConflictDTO,
} from "./ambassadors/dtos";

export const AMBASSADORS_ENDPOINTS: EndpointSpec[] = [
  ...AMBASSADORS_NETWORK_ENDPOINTS,
  ...AMBASSADORS_PROSPECTS_ENDPOINTS,
  ...AMBASSADORS_EARNINGS_ENDPOINTS,
];
