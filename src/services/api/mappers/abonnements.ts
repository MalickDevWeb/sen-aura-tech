/**
 * Mappeurs du contexte abonnements : formules du catalogue et abonnements du compte.
 * Contrat : contract/domains/abonnements.ts.
 */
import { PLAN_PROFILE_TYPES, type SubscriptionPlanDTO, type SubscriptionRowDTO } from "../contract/domains/abonnements";
import { toProfileSubscriptionRow } from "./account";
import { f, mapper } from "./core";

/** Formule : prix lus tels que fixés par le serveur (« 25000 » texte accepté). */
export const toSubscriptionPlan = mapper<SubscriptionPlanDTO>({
  id: f.str(),
  profileType: f.oneOf(PLAN_PROFILE_TYPES, "PROFESSIONAL"),
  name: f.str(),
  badge: f.optStr(),
  priceMonthlyFCFA: f.num(),
  priceYearlyFCFA: f.num(),
  popular: f.optBool(),
  trialDays: f.num(),
  description: f.str(),
  features: f.strList(),
});

/** Abonnement d'un profil (statut illisible → PENDING_PAYMENT, jamais un faux « payé ») + type du profil. */
export const toSubscriptionRow = mapper<SubscriptionRowDTO>({
  ...toProfileSubscriptionRow.spec,
  profile_type: f.optOneOf(PLAN_PROFILE_TYPES).from("profileType"),
});
