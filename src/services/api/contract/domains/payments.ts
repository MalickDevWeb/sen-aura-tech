/**
 * Contrat API — domaine PAIEMENTS (futur paiements-service, routes v1). Référence : api/contracts/v1/paiements.yaml.
 * Types et schémas : payments.schemas.ts. Le faux serveur simule tout, y compris le mode AUTOMATIQUE (opérateur simulé).
 *
 * Règles :
 * - un paiement naît EN_ATTENTE (événement du contexte d'origine) ; seules l'action de l'admin et le rappel SIGNÉ de
 *   l'opérateur (montant identique) le confirment ; le montant n'est jamais lu dans une requête du payeur ;
 * - un seul paiement actif par objet : initier deux fois renvoie le même paiement ;
 * - l'étape renvoyée dépend du moyen configuré par l'admin : AUTOMATIQUE → redirection vers l'opérateur,
 *   MANUEL → numéro marchand + WhatsApp. AUTOMATIQUE exige les clés de l'opérateur dans l'environnement du serveur ;
 * - les clés ne sortent jamais du serveur (ni GET /api/config, ni la route publique des moyens).
 */
import type { EndpointSpec } from "../endpoints";

const E400 = { status: 400, when: "Requête invalide : `{ error, fieldErrors }` (un message par champ)" };
const E400_IDEM = { status: 400, when: "En-tête Idempotency-Key absent ou mal formé (8 à 128 caractères)" };
const E401 = { status: 401, when: "Pas de session valide" };
const E403 = { status: 403, when: "Rôle insuffisant ou jeton « Voir comme » (écriture)" };
const E404 = { status: 404, when: "Paiement introuvable" };

const spec = (e: Omit<EndpointSpec, "status" | "owner">): EndpointSpec => ({ ...e, status: "done", owner: "socle" });
const P = "/api/v1/paiements";

export const PAYMENTS_ENDPOINTS: EndpointSpec[] = [
  spec({
    id: "nouveau.paiements.moyensPublics",
    method: "GET",
    path: `${P}/moyens`,
    auth: "public",
    response:
      "{ methods: PaymentMethodPublicDTO[] } — moyens activés (operator, label, mode, merchantNumber? en MANUEL)",
  }),
  spec({
    id: "nouveau.paiements.moyensAdmin",
    method: "GET",
    path: `${P}/admin/moyens`,
    auth: ["ADMIN"],
    response: "{ methods: PaymentMethodAdminDTO[] } — + enabled, keysConfigured (booléen, jamais la clé)",
    errors: [E401, E403],
  }),
  spec({
    id: "nouveau.paiements.moyenModifier",
    method: "PUT",
    path: `${P}/admin/moyens/:operateur`,
    auth: ["ADMIN"],
    request:
      "paymentMethodUpdateSchema { enabled, mode: MANUEL | AUTOMATIQUE, merchantNumber? (obligatoire en MANUEL activé) }",
    response: "{ method: PaymentMethodAdminDTO }",
    errors: [
      E400,
      E401,
      E403,
      { status: 404, when: "Moyen de paiement inconnu." },
      { status: 422, when: "AUTOMATIQUE sans clés configurées (fieldErrors.mode)" },
    ],
  }),
  spec({
    id: "nouveau.paiements.initier",
    method: "POST",
    path: `${P}/paiements`,
    auth: "public",
    request:
      "paymentInitiateSchema { purpose, reference (id de l'objet), method: wave | orange_money, phone? (invité) } + Idempotency-Key",
    response:
      "201 { payment: PaymentDTO, next: PaymentStartDTO { mode: redirect | manual, url, instructions?, merchantNumber? } }",
    errors: [
      E400,
      E400_IDEM,
      { status: 403, when: "Paiement d'un autre compte, ou téléphone différent (invité), ou lecture seule" },
      { status: 404, when: "Aucun paiement en attente pour cette référence." },
      { status: 409, when: "Paiement déjà confirmé, remboursé ou annulé" },
      { status: 422, when: "Moyen de paiement désactivé" },
    ],
    notes:
      "Depuis ECHOUE : le paiement repasse EN_ATTENTE (nouvel essai). Mode démo : redirection vers /paiement/simulation.",
  }),
  spec({
    id: "nouveau.paiements.mesPaiements",
    method: "GET",
    path: `${P}/paiements`,
    auth: "user",
    response: "{ count, payments: PaymentDTO[] } — paiements du compte connecté, plus récents d'abord",
    errors: [E401],
  }),
  spec({
    id: "nouveau.paiements.lire",
    method: "GET",
    path: `${P}/paiements/:id`,
    auth: "public",
    request: "?phone= (obligatoire sans session : téléphone enregistré du paiement invité)",
    response: "{ payment: PaymentDTO } — statut à jour (page /paiement/retour)",
    errors: [{ status: 401, when: "Ni session ni téléphone" }, E404],
  }),
  spec({
    id: "nouveau.paiements.adminLister",
    method: "GET",
    path: `${P}/admin/paiements`,
    auth: ["ADMIN"],
    request: "?status= (défaut EN_ATTENTE, ALL) &purpose= &method= &refundRequired=",
    response: "{ count, payments: PaymentDTO[] }",
    errors: [E400, E401, E403],
  }),
  spec({
    id: "nouveau.paiements.confirmer",
    method: "POST",
    path: `${P}/paiements/:id/confirmation`,
    auth: ["ADMIN"],
    request: "paymentConfirmSchema { operatorReference?, note? } + Idempotency-Key",
    response: "{ payment: PaymentDTO }",
    errors: [
      E400,
      E400_IDEM,
      E401,
      E403,
      E404,
      { status: 409, when: "Paiement annulé, ou référence opérateur déjà utilisée" },
    ],
    notes: "L'objet est servi : commande → paiement SUCCES, inscription → PAYE.",
  }),
  spec({
    id: "nouveau.paiements.declarerEchec",
    method: "POST",
    path: `${P}/paiements/:id/echec`,
    auth: ["ADMIN"],
    request: "paymentFailSchema { reason? }",
    response: "{ payment: PaymentDTO }",
    errors: [E400, E401, E403, E404, { status: 409, when: "Déjà confirmé, annulé ou déjà en échec" }],
  }),
  spec({
    id: "nouveau.paiements.annuler",
    method: "POST",
    path: `${P}/paiements/:id/annulation`,
    auth: ["ADMIN"],
    request: "cancelReasonSchema { reason 5–1000 } + Idempotency-Key",
    response: "{ payment: PaymentDTO } — EN_ATTENTE / ECHOUE → ANNULE ; déjà ANNULE : même réponse",
    errors: [E400, E400_IDEM, E401, E403, E404, { status: 409, when: "Paiement confirmé ou remboursé" }],
    notes: "Paiement resté sans suite ; l'objet d'origine n'est pas modifié. Journalisé PAYMENT_CANCELLED.",
  }),
  spec({
    id: "nouveau.paiements.rembourser",
    method: "POST",
    path: `${P}/paiements/:id/remboursements`,
    auth: ["ADMIN"],
    request: "paymentRefundSchema { amountFCFA ≥ 1, reason 5–1000, operatorReference (unique) } + Idempotency-Key",
    response: "201 { payment: PaymentDTO, refund: RefundDTO }",
    errors: [
      E400,
      E400_IDEM,
      E401,
      E403,
      E404,
      { status: 409, when: "Paiement non confirmé, ou référence déjà utilisée" },
      { status: 422, when: "Montant supérieur au reste remboursable" },
    ],
  }),
  spec({
    id: "nouveau.paiements.rappelOperateur",
    method: "POST",
    path: `${P}/rappels/:operateur`,
    auth: "public",
    request:
      "Corps brut de l'opérateur + en-tête de signature (mode démo : X-Sat-Demo-Signature, voir services/payments/demo-callback.ts)",
    response: "{ received: true }",
    errors: [
      { status: 401, when: "Signature absente ou invalide" },
      { status: 404, when: "Opérateur inconnu" },
    ],
  }),
  spec({
    id: "nouveau.paiements.reversementsLister",
    method: "GET",
    path: `${P}/admin/reversements`,
    auth: ["ADMIN"],
    request: "?status= (défaut EN_ATTENTE, ALL) &origin= ACADEMY | PRESTATIONS | AMBASSADEURS | PARTENAIRES",
    response: "{ count, payouts: PayoutDTO[] }",
    errors: [E400, E401, E403],
  }),
  spec({
    id: "nouveau.paiements.reversementTraiter",
    method: "POST",
    path: `${P}/admin/reversements/:id/decision`,
    auth: ["ADMIN"],
    request:
      "payoutDecisionSchema { decision: PAYE | REJETE, transactionRef (si PAYE, unique), notes (si REJETE, ≥ 5) } + Idempotency-Key",
    response: "{ payout: PayoutDTO, message }",
    errors: [
      E400,
      E400_IDEM,
      E401,
      E403,
      { status: 404, when: "Demande de retrait introuvable." },
      { status: 409, when: "Déjà traitée, ou référence déjà utilisée" },
    ],
  }),
];
