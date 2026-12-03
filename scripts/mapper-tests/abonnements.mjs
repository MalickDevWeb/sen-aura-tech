/** Abonnements v1 (mappers/abonnements.ts) : réponse type Rust/Postgres et réponses du faux serveur. */
import { call, check, jiti, keeps, login } from "./_harness.mjs";

const m = await jiti.import("@/services/api/mappers/abonnements.ts");

const rustPlan = {
  id: "pro_business",
  profile_type: "professional",
  name: "Pro Business",
  badge: null,
  price_monthly_fcfa: "25000",
  price_yearly_fcfa: 250000,
  popular: "true",
  trial_days: "30",
  description: "Pour les pros actifs.",
  features: ["Badge vérifié", null],
};
const plan = m.toSubscriptionPlan(rustPlan);
check(
  plan.profileType === "PROFESSIONAL" && plan.priceMonthlyFCFA === 25000 && plan.trialDays === 30,
  "formule : snake_case, casse et nombres en texte lus",
);
check(plan.popular === true && plan.badge === undefined, "formule : booléen texte, badge null → absent");
check(plan.features.length === 1, "formule : fonctionnalités illisibles écartées");

const rustRow = {
  id: "9b2e",
  plan_id: "vendeur_pro",
  plan_name: "Vendeur Pro",
  billing_cycle: "YEARLY",
  price_fcfa: "300000",
  status: "pending_payment",
  expires_at: null,
  features: [],
  created_at: "2026-12-01T09:00:00Z",
  profile_type: "VENDEUR",
};
const row = m.toSubscriptionRow(rustRow);
check(row.status === "PENDING_PAYMENT" && row.price_fcfa === 300000, "abonnement : statut et prix lus");
check(row.profile_type === "VENDEUR" && row.expires_at === undefined, "abonnement : type du profil, échéance null");
check(
  m.toSubscriptionRow({ id: "x", status: "PAYE" }).status === "PENDING_PAYMENT",
  "statut inconnu → jamais « payé »",
);
check(m.toSubscriptionRow({ id: "x", profile_type: "CLIENT" }).profile_type === undefined, "type CLIENT → absent");

const plans = await call("GET", "/api/v1/abonnements/formules");
const first = plans.data?.plans?.[0];
if (first) keeps(first, m.toSubscriptionPlan(first), "formule (faux serveur)");
await login("771000003", "3333");
const mine = await call("GET", "/api/v1/abonnements/abonnements");
const sub = mine.data?.subscriptions?.[0];
check(!!sub, "abonnements du faux serveur", mine.error);
if (sub) keeps(sub, m.toSubscriptionRow(sub), "abonnement (faux serveur)");
