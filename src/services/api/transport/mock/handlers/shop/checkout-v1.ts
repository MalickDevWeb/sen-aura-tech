/**
 * Faux serveur (commerce) : règles v1 du passage de commande — moyen de paiement activé par l'admin (port
 * MoyensPaiementActifs, 422 sinon) et parrain vérifié (port VerificationParrain, M11).
 */
import { PAYMENT_METHOD_UNAVAILABLE_MESSAGE } from "../../../../contract/domains/shop/commerce-v1";
import type { CheckoutPaymentMethod } from "../../../../contract/domains/shop.types";
import type { MockDbData, MockUser } from "../../db";
import { fail, type MockResponse } from "../../router";
import { paymentsDb } from "../payments/state";
import { activeAmbassador } from "../quotes/shared";
import { ensureAmbassadorsSeed } from "../ambassadors/shared";

/** Moyen désactivé dans « Paiements → Moyens de paiement » : 422, rien n'est enregistré. */
export function paymentMethodRefusal(db: MockDbData, method: CheckoutPaymentMethod): MockResponse | null {
  if (paymentsDb(db).paymentMethods[method]?.enabled !== false) return null;
  return fail(422, PAYMENT_METHOD_UNAVAILABLE_MESSAGE, {
    fieldErrors: { paymentMethod: PAYMENT_METHOD_UNAVAILABLE_MESSAGE },
  });
}

/**
 * Parrain retenu : ambassadeur ACTIF (candidature VALIDE) qui n'est pas le client lui-même. Sinon `undefined`
 * (ignoré sans erreur : la réponse dit `referrerAccepted: false`).
 */
export function acceptedReferrer(
  db: MockDbData,
  code: string | undefined,
  user: MockUser | null | undefined,
): { referrerCode: string; referrerName: string } | undefined {
  if (!code) return undefined;
  ensureAmbassadorsSeed(db);
  const amb = activeAmbassador(db, code);
  if (!amb || (user && amb.userId === user.id)) return undefined;
  return { referrerCode: amb.ambassadorCode || amb.id, referrerName: amb.fullName };
}

/** Le corps brut contenait-il un `referrerCode` (même mal formé) ? Si oui, la réponse dit `referrerAccepted`. */
export function sentReferrerCode(body: unknown): boolean {
  const raw = (body as { referrerCode?: unknown } | null | undefined)?.referrerCode;
  return raw !== undefined && raw !== null && raw !== "";
}
