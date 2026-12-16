/** Profils métier : métadonnées de l'ambassadeur et de l'administration. */
import type { ProfileMetadata } from "./types";

export const AMBASSADOR_METADATA: ProfileMetadata = {
  id: "AMBASSADOR",
  title: "Ambassadeur d'Affaires",
  subtitle: "Réseau d'Apporteurs d'Affaires",
  emoji: "🤝",
  badgeColor: "bg-amber-500/20 text-amber-300 border-amber-500/30",
  requiresSubscription: false,
  description: "Programme d'apport d'affaires avec commissions selon le barème en vigueur et les conditions du projet.",
  targetAudience: "Commerciaux, apporteurs d'affaires, consultants terrain.",
  coreFeatures: [
    "Code Ambassadeur unique et lien de parrainage",
    "Suivi des prospects et contrats signés",
    "Calcul des commissions (10 % à 20 % selon le montant du projet)",
    "Portefeuille de commissions avec versements Wave / OM",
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
};
