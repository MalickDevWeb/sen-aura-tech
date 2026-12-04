/**
 * Faux serveur — ABONNEMENTS (routes v1) : catalogue des formules, abonnements du compte, renouvellement.
 * Mêmes règles que api/contracts/v1/abonnements.yaml : prix du catalogue (jamais ceux du navigateur),
 * renouvellement EN ATTENTE DE PAIEMENT, une seule demande en attente par profil.
 */
import {
  INVALID_PLAN,
  subscriptionPlansQuerySchema,
  subscriptionRenewSchema,
  type SubscriptionRowDTO,
} from "../../../contract/domains/abonnements";
import { validate, type z } from "@/shared/validation";
import { audit, commit, newId, type MockProfileRow, type MockSubscriptionRow } from "../db";
import { fail, ok, type MockContext, type MockResponse, type MockRoute } from "../router";
import { findPlan, planPrice, SUBSCRIPTION_PLANS } from "../seed/plans";
import { pricedPlan } from "./baremes/state";

const A = "/api/v1/abonnements";
export const PENDING_REQUEST_EXISTS = "Une demande d'abonnement est déjà en attente de paiement pour ce profil.";

function check<S extends z.ZodTypeAny>(schema: S, values: unknown): { data: z.output<S> } | { error: MockResponse } {
  const res = validate(schema, values);
  if (res.ok) return { data: res.data };
  return { error: fail(400, Object.values(res.errors)[0] || INVALID_PLAN, { fieldErrors: res.errors }) };
}

/** Le profil a-t-il déjà une demande en attente de paiement ? */
export const hasPendingRequest = (row: MockProfileRow) => row.subscriptions.some((s) => s.status === "PENDING_PAYMENT");

/** Le compte a-t-il déjà eu un essai pour ce profil (essai démarré : TRIAL ou fin d'essai fixée) ? */
export const trialAlreadyUsed = (row: MockProfileRow | undefined, except?: MockSubscriptionRow) =>
  !!row?.subscriptions.some((s) => s !== except && (s.status === "TRIAL" || !!s.trial_ends_at));

/** Échéance (ACTIVE) ou fin d'essai (TRIAL) dépassée → EXPIRED. Renvoie vrai si une ligne a changé. */
function expireOverdue(row: MockProfileRow, now = Date.now()): boolean {
  let changed = false;
  for (const s of row.subscriptions) {
    const end = s.status === "ACTIVE" ? s.expires_at : s.status === "TRIAL" ? s.trial_ends_at : null;
    if (end && Date.parse(end) < now) {
      s.status = "EXPIRED";
      changed = true;
    }
  }
  return changed;
}

const withType = (row: MockProfileRow, s: MockSubscriptionRow): SubscriptionRowDTO => ({
  ...s,
  profile_type: row.profile_type,
});

function missingIdempotencyKey(ctx: MockContext): MockResponse | null {
  const key = ctx.headers["idempotency-key"] || "";
  return key.length >= 8 && key.length <= 128
    ? null
    : fail(400, "En-tête Idempotency-Key obligatoire (8 à 128 caractères).");
}

export const abonnementsRoutes: MockRoute[] = [
  {
    method: "GET",
    path: `${A}/formules`,
    auth: "public",
    handler: (ctx) => {
      const q = check(subscriptionPlansQuerySchema, { profileType: ctx.query.get("profileType") || undefined });
      if ("error" in q) return q.error;
      const type = q.data.profileType;
      return ok({
        plans: SUBSCRIPTION_PLANS.filter((p) => !type || p.profileType === type).map((p) => pricedPlan(ctx.db, p)),
      });
    },
  },
  {
    method: "GET",
    path: `${A}/abonnements`,
    auth: "user",
    handler: (ctx) => {
      const rows = ctx.db.profiles.filter((p) => p.user_id === ctx.user!.id);
      if (rows.map((r) => expireOverdue(r)).some(Boolean)) commit();
      const subscriptions = rows
        .flatMap((row) => row.subscriptions.map((s) => withType(row, s)))
        .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
      return ok({ subscriptions });
    },
  },
  {
    method: "POST",
    path: `${A}/abonnements/:id/renouvellement`,
    auth: "user",
    handler: (ctx) => {
      const missing = missingIdempotencyKey(ctx);
      if (missing) return missing;
      const v = check(subscriptionRenewSchema, ctx.body);
      if ("error" in v) return v.error;
      const row = ctx.db.profiles.find(
        (p) => p.user_id === ctx.user!.id && p.subscriptions.some((s) => s.id === ctx.params.id),
      );
      const base = row?.subscriptions.find((s) => s.id === ctx.params.id);
      if (!row || !base) return fail(404, "Abonnement introuvable.");
      if (row.status !== "ACTIVE")
        return fail(422, "Cet abonnement ne peut pas être renouvelé (profil suspendu ou en attente de validation).");
      if (hasPendingRequest(row)) return fail(409, PENDING_REQUEST_EXISTS);
      // Absent = même formule (une formule technique ou gratuite ne se renouvelle pas) et même cycle.
      const plan = pricedPlan(ctx.db, findPlan(v.data.planId ?? base.plan_id, row.profile_type));
      if (!plan || plan.priceMonthlyFCFA <= 0) return fail(400, INVALID_PLAN);
      const cycle = v.data.billingCycle ?? (base.billing_cycle === "YEARLY" ? "YEARLY" : ("MONTHLY" as const));
      const previousMethod = base.payment_method && base.payment_method !== "FREE" ? base.payment_method : undefined;
      const sub: MockSubscriptionRow = {
        id: newId("SUB"),
        user_profile_id: row.id,
        plan_id: plan.id,
        plan_name: plan.name,
        billing_cycle: cycle,
        price_fcfa: planPrice(plan, cycle),
        payment_method: v.data.paymentMethod ?? previousMethod,
        status: "PENDING_PAYMENT",
        trial_ends_at: null,
        expires_at: null,
        features: plan.features,
        created_at: new Date().toISOString(),
      };
      row.subscriptions.unshift(sub);
      audit(ctx.user!.id, "SUBSCRIPTION_RENEWAL_REQUESTED", sub.id, `${row.profile_type} ${plan.id} ${cycle}`);
      commit();
      return ok({ subscription: withType(row, sub) }, 201);
    },
  },
];
