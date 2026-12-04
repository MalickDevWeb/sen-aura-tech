/**
 * Textes de la page d'accueil : à modifier ici (pas dans les composants).
 * Chaque texte décrit une fonctionnalité réellement disponible sur la plateforme.
 */
import type { LucideIcon } from "lucide-react";
import {
  BadgeCheck,
  BriefcaseBusiness,
  ClipboardList,
  CreditCard,
  GraduationCap,
  Handshake,
  LayoutDashboard,
  Lightbulb,
  MapPin,
  Megaphone,
  Search,
  ShieldCheck,
  Store,
  UserRound,
  UserPlus,
  Wrench,
} from "lucide-react";

/** Détail des 6 pôles (icône et libellé : SERVICE_LINKS, source unique). */
export const SERVICE_DETAILS: Record<string, { text: string; benefits: [string, string] }> = {
  solutions_numeriques: {
    text: "Sites web, applications mobiles, ERP / CRM, agents IA et cloud, avec paiement Wave et Orange Money intégré.",
    benefits: ["Devis gratuit et chiffré", "Simulateur de budget en ligne"],
  },
  infrastructures_techniques: {
    text: "Vidéosurveillance, réseaux et fibre, contrôle d'accès et énergie solaire : étude, installation et maintenance.",
    benefits: ["Étude sur mesure", "Simulateur caméras et solaire"],
  },
  conseil: {
    text: "Audit de sécurité, transformation digitale, cahier des charges et gestion de projet.",
    benefits: ["De l'idée au résultat", "PME, startups et administrations"],
  },
  academy: {
    text: "Formations pratiques, bootcamps et certificats, encadrés par des formateurs professionnels.",
    benefits: ["Suivi de votre progression", "Certificat vérifiable en ligne"],
  },
  marketplace: {
    text: "Trouvez et réservez un professionnel vérifié près de chez vous : électricien, technicien, développeur…",
    benefits: ["Filtres métier, ville et note", "Réservation suivie en ligne"],
  },
  boutique: {
    text: "Matériel informatique, caméras et kits solaires, vendus par SEN AURA TECH et des boutiques partenaires.",
    benefits: ["Paiement Wave / Orange Money", "Suivi de commande et reçu PDF"],
  },
};

/** « À quoi sert SEN AURA TECH ? » : un besoin → notre réponse. */
export const PROBLEMS: { icon: LucideIcon; need: string; answer: string }[] = [
  {
    icon: Search,
    need: "Trouver un prestataire fiable",
    answer: "Des professionnels et partenaires vérifiés, avec badge officiel contrôlable en un scan.",
  },
  {
    icon: Lightbulb,
    need: "Digitaliser son activité",
    answer: "Des experts pour concevoir, installer et maintenir vos solutions numériques et techniques.",
  },
  {
    icon: GraduationCap,
    need: "Monter en compétences",
    answer: "Des formations pratiques qui débouchent sur un certificat au numéro unique.",
  },
  {
    icon: Store,
    need: "Vendre et gagner sa vie",
    answer: "Une boutique en ligne, des missions et des paiements Wave et Orange Money garantis.",
  },
];

export const VALUES = ["Innovation", "Proximité", "Confiance"];

/** « Comment ça marche ? » : les premiers pas d'un nouvel utilisateur. */
export const STEPS: { icon: LucideIcon; title: string; text: string }[] = [
  {
    icon: UserPlus,
    title: "Créez votre espace",
    text: "Gratuit, avec votre numéro de téléphone et un code PIN personnel.",
  },
  {
    icon: ClipboardList,
    title: "Choisissez ou demandez",
    text: "Un service, une formation, un produit… ou un devis gratuit pour votre projet.",
  },
  {
    icon: LayoutDashboard,
    title: "Suivez tout au même endroit",
    text: "Devis, commandes, réservations, formations et factures dans votre tableau de bord.",
  },
  {
    icon: CreditCard,
    title: "Payez simplement",
    text: "Par Wave ou Orange Money ; vos reçus et factures sont disponibles en PDF.",
  },
];

/** « Un espace pour chaque profil » : ce que chacun peut faire. */
export type SpaceAction = "register" | "ambassadeur" | "ecosystem";
export const SPACES: { icon: LucideIcon; title: string; text: string; action: SpaceAction; cta: string }[] = [
  {
    icon: UserRound,
    title: "Client",
    text: "Demandez des devis, commandez, réservez un pro, suivez vos formations, factures et demandes de support.",
    action: "register",
    cta: "Créer mon espace",
  },
  {
    icon: Wrench,
    title: "Prestataire Pro",
    text: "Recevez des missions et des réservations, suivez vos interventions, publiez vos réalisations, gérez vos gains.",
    action: "register",
    cta: "Devenir prestataire",
  },
  {
    icon: Store,
    title: "Vendeur",
    text: "Ouvrez votre boutique, publiez vos produits, gérez stock et commandes, consultez vos ventes.",
    action: "register",
    cta: "Ouvrir ma boutique",
  },
  {
    icon: BriefcaseBusiness,
    title: "Formateur",
    text: "Publiez vos formations, suivez vos apprenants, délivrez des certificats et suivez vos honoraires.",
    action: "register",
    cta: "Devenir formateur",
  },
  {
    icon: Megaphone,
    title: "Ambassadeur",
    text: "Recommandez nos solutions avec votre QR code personnel et touchez une commission sur chaque projet signé.",
    action: "ambassadeur",
    cta: "Découvrir le programme",
  },
  {
    icon: Handshake,
    title: "Partenaire",
    text: "Apportez des projets, suivez vos commissions et présentez votre badge de partenaire officiel.",
    action: "ecosystem",
    cta: "Devenir partenaire",
  },
];

/** « Pourquoi SEN AURA TECH ? » */
export const REASONS: { icon: LucideIcon; title: string; text: string }[] = [
  {
    icon: MapPin,
    title: "Une équipe locale",
    text: "Basée au Sénégal, au plus près de vos réalités et de vos contraintes.",
  },
  {
    icon: ShieldCheck,
    title: "Des intervenants vérifiés",
    text: "Pros validés par notre équipe ; ambassadeurs et partenaires vérifiables par QR code.",
  },
  { icon: CreditCard, title: "Paiement mobile", text: "Wave et Orange Money, avec reçus et factures téléchargeables." },
  {
    icon: BadgeCheck,
    title: "Suivi transparent",
    text: "Chaque devis, commande ou formation est suivi en temps réel depuis votre espace.",
  },
];

/** Questions fréquentes (réponses conformes aux fonctionnalités disponibles). */
export const FAQ: { q: string; a: string }[] = [
  {
    q: "Comment demander un devis ?",
    a: "Cliquez sur « Demander un devis » et décrivez votre besoin en quelques étapes. Notre équipe vous envoie une proposition chiffrée, que vous acceptez ou refusez depuis votre espace.",
  },
  {
    q: "La création d'un compte est-elle payante ?",
    a: "Non, l'espace client est gratuit. Les profils Prestataire, Vendeur et Formateur sont étudiés par notre équipe avant activation et peuvent relever d'une formule d'abonnement.",
  },
  {
    q: "Comment se passe le paiement ?",
    a: "Vous payez par Wave ou Orange Money. Le paiement est confirmé par notre équipe, puis votre commande ou inscription suit son cours ; reçus et factures sont disponibles en PDF.",
  },
  {
    q: "Comment vérifier un certificat, un ambassadeur ou un partenaire ?",
    a: "Scannez le QR code de son badge ou de son certificat, ou saisissez son numéro sur la page Academy, Ambassadeurs ou Partenaires : l'authenticité s'affiche immédiatement.",
  },
  {
    q: "Comment devenir ambassadeur ou partenaire ?",
    a: "Déposez votre candidature depuis la page du programme. Après validation, vous recevez votre matricule ou numéro officiel, votre QR code et l'accès à votre espace.",
  },
];
