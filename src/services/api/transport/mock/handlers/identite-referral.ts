/**
 * Faux serveur — inscription parrainée (M12) : le `referrerCode` n'est jamais enregistré sur le compte. Si le code
 * désigne un ambassadeur actif, la réaction « ambassadeurs » à CompteInscrit est simulée : un prospect
 * « Parrainage inscription » pour lui, sans commission. Code mal formé, inconnu ou suspendu : ignoré sans erreur.
 */
import { normalizeReferrerCode } from "../../../contract/domains/ambassadors/referral";
import { newId, type MockDbData, type MockUser } from "../db";
import { acceptedReferrer, sentReferrerCode } from "./shop/checkout-v1";

/** `{ referrerAccepted }` à ajouter à la réponse si un code a été envoyé, sinon `{}`. */
export function registerReferral(db: MockDbData, rawCode: unknown, user: MockUser): { referrerAccepted?: boolean } {
  if (!sentReferrerCode({ referrerCode: rawCode })) return {};
  const referrer = acceptedReferrer(db, normalizeReferrerCode(rawCode), user);
  if (referrer) {
    db.prospects.push({
      id: newId("SAT-P"),
      ambassadorId: referrer.referrerCode,
      ambassadorCode: referrer.referrerCode,
      ambassadorName: referrer.referrerName,
      companyName: user.fullName,
      contactName: user.fullName,
      phone: user.phone,
      email: user.email || undefined,
      city: user.region,
      estimatedBudgetFCFA: 0,
      source: "Parrainage inscription",
      status: "NOUVEAU",
      createdAt: user.createdAt,
    });
  }
  return { referrerAccepted: !!referrer };
}
