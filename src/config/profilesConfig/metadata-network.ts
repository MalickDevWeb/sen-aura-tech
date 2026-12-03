/** Profils métier : métadonnées de l'ambassadeur et de l'administration. */
import type { ProfileMetadata } from "./types";

export const AMBASSADOR_METADATA: ProfileMetadata = {
  id: "AMBASSADOR",
  title: "Ambassadeur d'Affaires",
  subtitle: "Réseau d'Apporteurs d'Affaires",
  emoji: "🤝",
  badgeColor: "bg-amber-500/20 text-amber-300 border-amber-500/30",
  requiresSubscription: false,
  description: "Programme d'apport d'affaires avec commissions garanties sur les projets signés.",
  targetAudience: "Commerciaux, apporteurs d'affaires, consultants terrain.",
  coreFeatures: [
    "Code Ambassadeur unique et lien de parrainage",
    "Suivi des prospects et contrats signés",
    "Calcul des commissions (5% à 15%)",
    "Portefeuille de commissions avec versements Wave / OM",
  ],
  subscriptionPlans: [
    {
      id: "ambassador_free",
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
  ],
};
export const ADMIN_METADATA: ProfileMetadata = {
  id: "ADMIN",
  title: "Administration Centrale",
  subtitle: "Supervision Globale & Gouvernance",
  emoji: "⚡",
  badgeColor: "bg-purple-500/20 text-purple-300 border-purple-500/30",
  requiresSubscription: false,
  description: "Accès réservé à la direction générale et aux administrateurs système.",
  targetAudience: "Équipe dirigeante SEN AURA TECH.",
  coreFeatures: [
    "Validation des devis et publication des propositions chiffrées",
    "Supervision des utilisateurs, vendeurs, prestataires et formateurs",
    "Gestion des transactions, commandes et commissions",
    "Paramétrage de la plateforme et logs de sécurité",
  ],
  subscriptionPlans: [
    {
      id: "admin_internal",
      name: "Accès Direction",
      priceMonthlyFCFA: 0,
      priceYearlyFCFA: 0,
      trialDays: 0,
      description: "Compte administrateur système interne.",
      features: ["Accès SuperAdmin intégral"],
    },
  ],
};
