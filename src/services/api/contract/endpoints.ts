/**
 * Registre déclaratif de l'API SEN AURA TECH — LA spécification que le backend Rust implémente
 * et que le faux serveur (mode démo) simule. `API_CONTRACT.md` en est la version lisible.
 *
 * Conventions communes à toutes les routes :
 * - Corps JSON. Réponse `{ success: true, ...données }` ou `{ success: false, error: "message en français" }`.
 * - Auth « httpOnly pur » : la session est portée UNIQUEMENT par des cookies httpOnly posés par le serveur —
 *   `sat_session` (7 jours) et `sat_consultation` (« Voir comme », 15 min, prioritaire s'il est valable). Le
 *   navigateur les renvoie seul (`credentials: "include"`) ; le frontend ne reçoit, ne garde et n'envoie AUCUN jeton
 *   (pas d'en-tête `Authorization`, pas de `token` dans les réponses, pas de décodage côté client).
 * - Révocation : chaque compte a une `sessionVersion` recopiée dans ses sessions ; changement ou réinitialisation du
 *   PIN, suspension, suppression et changement de rôle l'incrémentent → 401 sur les sessions existantes (après son
 *   propre changement de PIN, la session de l'appareil est réémise).
 * - CSRF (serveur réel) : toute méthode autre que GET dont l'en-tête `Origin` n'est pas autorisé → 403 « Origine de la
 *   requête non autorisée. » (le faux serveur, sans origine, ne le simule pas).
 * - `auth` : "public" | "user" (toute session valide) | liste de rôles (l'ADMIN passe toujours).
 * - Session « Voir comme » (`readOnly`) : toute méthode autre que GET → 403 (sauf POST /api/auth/logout).
 * - 401 = pas de session valide ; 403 = rôle / propriétaire / lecture seule ; 404 = introuvable ;
 *   409 = conflit (doublon) ; 413 = trop volumineux ; 415 = type de fichier refusé.
 * - Cloisonnement : chaque utilisateur ne lit / modifie que SES données (vendeur → ses produits et les
 *   commandes qui les contiennent ; formateur → ses formations ; client / pro / ambassadeur / partenaire → les
 *   leurs). L'admin voit tout.
 * - `Idempotency-Key` : envoyé automatiquement sur les routes qui créent une commande, un paiement, un retrait ou un
 *   abonnement (liste dans transport/idempotence.ts). Même clé + même corps → le serveur renvoie la première réponse
 *   sans refaire l'opération ; même clé + autre corps → 422.
 * - Routes nouvelles du backend Rust : chemins `/api/v1/<contexte>/...` (voir api/contracts/v1/ du dépôt backend).
 *
 * `status` : "done" = contrat figé + simulé ; "todo" = appelé par le frontend, à spécifier/simuler par l'agent
 * du domaine indiqué dans `owner` (puis migrer les appels de ses features vers `endpoints/<domaine>.ts`).
 */
import type { UserRole } from "./types";
import { FOUNDATION_AUTH } from "./endpoints/foundation-auth";
import { FOUNDATION_PLATFORM } from "./endpoints/foundation-platform";
import { TODO } from "./legacy-todo";
import { QUOTES_ENDPOINTS } from "./domains/quotes";
import { SHOP_ENDPOINTS } from "./domains/shop";
import { ACADEMY_ENDPOINTS } from "./domains/academy";
import { WORKSPACE_ENDPOINTS } from "./domains/workspace";
import { AMBASSADORS_ENDPOINTS } from "./domains/ambassadors";
import { ADMIN_ENDPOINTS } from "./domains/admin";
import { REVIEWS_ENDPOINTS } from "./domains/reviews";
import { CLASSROOM_ENDPOINTS } from "./domains/classroom";
import { TECHNIQUES_V1_ENDPOINTS } from "./domains/techniques-v1";
import { IDENTITE_V1_ENDPOINTS } from "./domains/identite-v1";
import { DEVIS_V1_ENDPOINTS } from "./domains/devis-v1";
import { PAYMENTS_ENDPOINTS } from "./domains/payments";
import { DOCUMENTS_ENDPOINTS } from "./domains/documents";
import { PRESTATIONS_V1_ENDPOINTS } from "./domains/prestations-v1";
import { PARTENAIRES_V1_ENDPOINTS } from "./domains/partenaires-v1";
import { ABONNEMENTS_ENDPOINTS } from "./domains/abonnements";
import { BAREMES_ENDPOINTS } from "./domains/baremes";
import { EQUIPE_ENDPOINTS } from "./domains/equipe";
import { RECRUTEMENT_ENDPOINTS } from "./domains/recrutement";
import { SITE_VISUALS_ENDPOINTS } from "./domains/site-visuals";
import { ROUTE_PERMISSIONS } from "./route-permissions";
import type { TeamAction } from "@/domains/identite";

export type EndpointAuth = "public" | "user" | UserRole[];

export type EndpointOwner =
  | "socle"
  | "a-devis-contact-communaute-partenaires-documents-ia"
  | "b-boutique-marketplace-vendeur"
  | "c-academy-formateur"
  | "d-client-prestataire"
  | "e-ambassadeurs"
  | "f-admin";

export interface EndpointError {
  status: number;
  when: string;
}

export interface EndpointSpec {
  id: string;
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  path: string;
  auth: EndpointAuth;
  /** Forme du corps / des paramètres (types de `contract/types.ts` ou description). */
  request?: string;
  /** Forme de la réponse en cas de succès (hors `success: true`). */
  response?: string;
  errors?: EndpointError[];
  notes?: string;
  status: "done" | "todo";
  owner: EndpointOwner;
  /** Fichiers du frontend qui appellent encore la route directement (à migrer). */
  usedBy?: string[];
  /**
   * Permission d'équipe exigée (contrat backend, champ `permission`) : l'ADMIN passe toujours ; un membre d'équipe
   * passe s'il la détient (ressource non réservée) — et, sur une route partagée, il obtient la vue « admin : tous ».
   */
  permission?: { resource: string; action: TeamAction };
}

/* ================================================================== */
/* SOCLE — contrat figé et simulé (rangé dans ./endpoints/)            */
/* ================================================================== */

const FOUNDATION: EndpointSpec[] = [...FOUNDATION_AUTH, ...FOUNDATION_PLATFORM];

/** Routes spécifiées par les domaines : chacune remplace l'entrée « todo » de même méthode + chemin. */
const DOMAINS: EndpointSpec[] = [
  ...QUOTES_ENDPOINTS,
  ...SHOP_ENDPOINTS,
  ...ACADEMY_ENDPOINTS,
  ...WORKSPACE_ENDPOINTS,
  ...AMBASSADORS_ENDPOINTS,
  ...ADMIN_ENDPOINTS,
  ...REVIEWS_ENDPOINTS,
  ...CLASSROOM_ENDPOINTS,
  ...TECHNIQUES_V1_ENDPOINTS,
  ...IDENTITE_V1_ENDPOINTS,
  ...DEVIS_V1_ENDPOINTS,
  ...PAYMENTS_ENDPOINTS,
  ...DOCUMENTS_ENDPOINTS,
  ...PRESTATIONS_V1_ENDPOINTS,
  ...PARTENAIRES_V1_ENDPOINTS,
  ...ABONNEMENTS_ENDPOINTS,
  ...BAREMES_ENDPOINTS,
  ...EQUIPE_ENDPOINTS,
  ...RECRUTEMENT_ENDPOINTS,
  ...SITE_VISUALS_ENDPOINTS,
];
const specified = new Set(DOMAINS.map((e) => `${e.method} ${e.path}`));

/** Permission déclarée par le contrat backend (route-permissions.ts), rattachée par identifiant de route. */
const withPermission = (e: EndpointSpec): EndpointSpec => {
  const p = ROUTE_PERMISSIONS[e.id];
  return p && !e.permission ? { ...e, permission: { resource: p[0], action: p[1] } } : e;
};

export const ENDPOINTS: EndpointSpec[] = [
  ...FOUNDATION,
  ...DOMAINS,
  ...TODO.filter((t) => !specified.has(`${t.method} ${t.path}`)),
].map(withPermission);
