/**
 * Catalogue des formules d'abonnement du faux serveur (données de référence du contexte abonnements) :
 * source unique des prix, servie par GET /api/v1/abonnements/formules et appliquée aux demandes.
 */
import type { PlanProfileType, SubscriptionPlanDTO } from "../../../contract/domains/abonnements";
import { FORMATEUR_PLANS, PROFESSIONAL_PLANS } from "./plans-pro";

const VENDEUR_PLANS: SubscriptionPlanDTO[] = [
  {
    id: "vendeur_starter",
    profileType: "VENDEUR",
    name: "Vendeur Starter",
    priceMonthlyFCFA: 15000,
    priceYearlyFCFA: 150000,
    trialDays: 30,
    description: "Idéal pour lancer sa première boutique en ligne.",
    features: [
      "Jusqu'à 25 produits dans le catalogue",
      "Photos HD Cloudinary",
      "Gestion des commandes & factures PDF",
      "Paiements Wave & Orange Money directs",
      "30 jours d'essai gratuit inclus",
    ],
  },
  {
    id: "vendeur_pro",
    profileType: "VENDEUR",
    name: "Vendeur Pro",
    badge: "Recommandé",
    popular: true,
    priceMonthlyFCFA: 30000,
    priceYearlyFCFA: 300000,
    trialDays: 30,
    description: "Pour les commerçants établis voulant maximiser leurs ventes.",
    features: [
      "Catalogue produits illimité",
      "Boutique mise en avant sur la marketplace",
      "Gestion des codes promos et soldes",
      "Statistiques avancées des ventes & conversion",
      "Génération automatique des factures et bordereaux",
      "Support prioritaire WhatsApp 7j/7",
    ],
  },
  {
    id: "vendeur_vip",
    profileType: "VENDEUR",
    name: "Grossiste & Distributeur VIP",
    priceMonthlyFCFA: 55000,
    priceYearlyFCFA: 550000,
    trialDays: 30,
    description: "Pour les grands distributeurs et grossistes régionaux.",
    features: [
      "Tout l'accès Pro illimité",
      "Ventes B2B avec devis sur-mesure",
      "Badge Vendeur Officiel Certifié SEN AURA",
      "0% commission sur les 50 premières ventes",
      "Accompagnement commercial dédié",
    ],
  },
];

const AMBASSADOR_PLANS: SubscriptionPlanDTO[] = [
  {
    id: "ambassador_free",
    profileType: "AMBASSADOR",
    name: "Programme Ambassadeur Gratuit",
    priceMonthlyFCFA: 0,
    priceYearlyFCFA: 0,
    trialDays: 0,
    description: "Accès sur candidature validée.",
    features: [
      "Commissions sur chaque contrat signé",
      "Badge officiel Ambassadeur SEN AURA",
      "Kit commercial de prospection",
    ],
  },
];

/** Catalogue proposé (hors formules techniques). */
export const SUBSCRIPTION_PLANS: SubscriptionPlanDTO[] = [
  ...PROFESSIONAL_PLANS,
  ...VENDEUR_PLANS,
  ...FORMATEUR_PLANS,
  ...AMBASSADOR_PLANS,
];

/** Formules internes (jamais proposées ni choisies par un titulaire). */
export const TECHNICAL_PLAN_IDS = ["pending", "admin-grant", "admin-validation"];

/** Formule du catalogue pour ce type de profil (undefined si inconnue, technique ou d'un autre type). */
export function findPlan(planId: string, type: string): SubscriptionPlanDTO | undefined {
  return SUBSCRIPTION_PLANS.find((p) => p.id === planId && p.profileType === type);
}

/** Prix figé par le serveur : formule × cycle (0 pour un cycle gratuit). */
export function planPrice(plan: SubscriptionPlanDTO, cycle: string): number {
  if (cycle === "YEARLY") return plan.priceYearlyFCFA;
  if (cycle === "MONTHLY") return plan.priceMonthlyFCFA;
  return 0;
}

/** Ligne d'abonnement de démo, prix et fonctionnalités tirés du catalogue. */
export function seedPlanFields(type: PlanProfileType, planId: string, cycle: "MONTHLY" | "YEARLY" | "FREE") {
  const plan = findPlan(planId, type);
  if (!plan) throw new Error(`Formule de démo inconnue : ${planId}`);
  return {
    plan_id: plan.id,
    plan_name: plan.name,
    billing_cycle: cycle,
    price_fcfa: planPrice(plan, cycle),
    features: plan.features,
  };
}
