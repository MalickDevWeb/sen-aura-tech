/**
 * Abonnements des profils pro (contrat : contract/domains/abonnements.ts, routes v1).
 * Réponses passées par ../mappers/abonnements.ts. Le renouvellement porte un Idempotency-Key (transport).
 */
import type { PlanProfileType, SubscriptionRenewInput } from "../contract/domains/abonnements";
import { request } from "../transport";
import { f, mapped, shape } from "../mappers/core";
import { toSubscriptionPlan, toSubscriptionRow } from "../mappers/abonnements";

const A = "/api/v1/abonnements";

export const subscriptionsApi = {
  /** Catalogue public des formules (prix fixés par le serveur) ; sans type = toutes. */
  plans(profileType?: PlanProfileType) {
    return mapped(
      request("GET", `${A}/formules`, { query: profileType ? { profileType } : undefined }),
      shape({ plans: f.list(toSubscriptionPlan) }),
    );
  },
  /** Abonnements de tous les profils du compte, du plus récent au plus ancien. */
  mine() {
    return mapped(request("GET", `${A}/abonnements`), shape({ subscriptions: f.list(toSubscriptionRow) }));
  },
  /** Nouvel abonnement EN ATTENTE DE PAIEMENT (même formule / cycle si absents). */
  renew(subscriptionId: string, input: SubscriptionRenewInput) {
    return mapped(
      request("POST", `${A}/abonnements/${encodeURIComponent(subscriptionId)}/renouvellement`, { body: input }),
      shape({ subscription: f.obj(toSubscriptionRow) }),
    );
  },
};
