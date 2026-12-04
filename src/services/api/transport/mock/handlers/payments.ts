/**
 * Faux serveur — PAIEMENTS (routes v1 du futur paiements-service, contrat : contract/domains/payments.ts).
 * Simule les deux modes d'encaissement : MANUEL (numéro marchand + validation par l'admin) et AUTOMATIQUE
 * (opérateur simulé : page /paiement/simulation, puis rappel signé). Données propres au domaine : payments/state.ts.
 */
import type { MockRoute } from "../router";
import { methodRoutes } from "./payments/methods";
import { payerRoutes } from "./payments/payer";
import { adminPaymentRoutes } from "./payments/admin";
import { paymentCancelRoutes } from "./payments/cancel";
import { callbackRoutes } from "./payments/callbacks";
import { payoutRoutes } from "./payments/payouts";

export const paymentsRoutes: MockRoute[] = [
  ...methodRoutes,
  ...payerRoutes,
  ...adminPaymentRoutes,
  ...paymentCancelRoutes,
  ...callbackRoutes,
  ...payoutRoutes,
];
