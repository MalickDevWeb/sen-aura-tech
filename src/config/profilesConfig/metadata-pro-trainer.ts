/** Profils métier : métadonnées du prestataire pro et du formateur. */
import type { ProfileMetadata } from "./types";

export const PROFESSIONAL_METADATA: ProfileMetadata = {
  id: "PROFESSIONAL",
  title: "Prestataire Professionnel",
  subtitle: "Informaticien, Ingénieur, Consultant, Artisan...",
  emoji: "👨‍💼",
  badgeColor: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30",
  requiresSubscription: true,
  description: "Destiné aux professionnels et experts proposant des services qualifiés.",
  targetAudience:
    "Informaticiens, architectes, comptables, consultants, électriciens, plombiers, designers, juristes, médecins, coachs, etc.",
  coreFeatures: [
    "Création et personnalisation d'un profil professionnel soumis à validation par l'équipe",
    "Présentation détaillée des services et tarifs",
    "Publication de réalisations / portfolio en photos HD",
    "Gestion et réponse aux demandes de devis clients",
    "Gestion des rendez-vous et calendrier d'interventions",
    "Suivi des paiements et des reversements selon les modalités affichées par la plateforme",
    "Gestion des avis et notations clients vérifiés",
    "Tableau de bord et statistiques d'activité",
  ],
};
export const FORMATEUR_METADATA: ProfileMetadata = {
  id: "FORMATEUR",
  title: "Formateur / Academy",
  subtitle: "Enseignants, Écoles & Centres de Formation",
  emoji: "🎓",
  badgeColor: "bg-indigo-500/20 text-indigo-300 border-indigo-500/30",
  requiresSubscription: true,
  description: "Destiné aux enseignants, centres de formation, écoles ou experts souhaitant vendre des formations.",
  targetAudience: "Enseignants, formateurs indépendants, écoles, centres certifiés, experts académiques.",
  coreFeatures: [
    "Création d'un espace Academy personnalisé",
    "Publication de formations multimédias (vidéos HD, PDF, supports)",
    "Gestion structurée des cours, modules et leçons",
    "Création de Quiz interactifs et examens finaux",
    "Délivrance de certificats numériques vérifiables par QR code",
    "Gestion et suivi de progression des étudiants",
    "Suivi des inscriptions et des paiements, avec confirmation selon le mode configuré",
    "Statistiques d'engagement, complétion et revenus",
  ],
};
