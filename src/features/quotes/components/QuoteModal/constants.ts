/** Demande de devis : pôles, types de projet, délais, étapes et validation. */
import type { PoleType } from "@/services/api/contract/types";
import { getSession } from "@/shared/shell";
import { quoteContactSchema, quoteDetailsSchema, quoteProjectSchema } from "@/services/api/contract/domains/quotes";

export interface QuoteModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultPole?: PoleType;
  defaultServiceTitle?: string;
  onOpenAuthModal?: () => void;
}

export const POLES: { value: PoleType; label: string }[] = [
  { value: "SOLUTIONS_NUMERIQUES", label: "Solutions numériques & logiciels" },
  { value: "INFRASTRUCTURES_TECHNIQUES", label: "Infrastructures, solaire & réseaux" },
  { value: "CONSEIL", label: "Conseil, audit & cybersécurité" },
  { value: "ACADEMY", label: "Academy & formations certifiantes" },
  { value: "MARKETPLACE", label: "Marketplace & interventions d'experts" },
  { value: "BOUTIQUE", label: "Matériel & équipements pro" },
];

export const POLE_OPTIONS_MAP: Record<PoleType, string[]> = {
  SOLUTIONS_NUMERIQUES: [
    "Application Web & Mobile",
    "Design UI/UX & Prototypes",
    "Paiements Wave / OM intégrés",
    "Intelligence Artificielle & Agents",
    "Hébergement Cloud Sécurisé",
    "Maintenance & Support 12 Mois",
  ],
  INFRASTRUCTURES_TECHNIQUES: [
    "Vidéosurveillance CCTV IP",
    "Kit Solaire Photovoltaïque",
    "Câblage Réseau & Baie de Brassage",
    "Contrôle d'Accès Biométrique",
    "Domotique & Objets Connectés",
    "Audit & Mise en Conformité",
  ],
  CONSEIL: [
    "Audit de Sécurité & Pentesting",
    "Schéma Directeur & Roadmap IT",
    "Assistance à Maîtrise d'Ouvrage (AMO)",
    "Transformation Digitale",
    "Accompagnement & Formation Équipes",
  ],
  ACADEMY: [
    "Formation Entreprise sur-mesure",
    "Certification Développeur Full-Stack",
    "Bootcamp IA & Automatisation",
    "Ateliers Pratiques sur Site",
    "Suivi Pédagogique Individuel",
  ],
  MARKETPLACE: [
    "Intervention Express (< 4h)",
    "Contrat d'Entretien Annuel",
    "Technicien Dédié sur Chantier",
    "Garantie Pièces & Main d'Œuvre",
  ],
  BOUTIQUE: [
    "Commande Groupée / Matériel Pro",
    "Livraison Express Partout au Sénégal",
    "Installation & Mise en Service",
    "Garantie Constructeur 12/24 Mois",
  ],
};

export const PROJECT_TYPES = [
  "Création / Nouveau Projet",
  "Refonte & Évolution",
  "Maintenance & Audit",
  "Déploiement Clé en Main",
];
export const TIMEFRAMES = ["Urgent (< 1 semaine)", "Standard (1 à 2 semaines)", "Moyen terme (1 mois)", "Flexible"];
export const STEPS = ["Projet", "Détails", "Contact", "Récapitulatif"];
export const DEFAULT_TIMEFRAME = "Standard (1 à 2 semaines)";

/** Champs de chaque étape (pour ramener l'utilisateur à l'étape d'une erreur renvoyée par le serveur). */
export const STEP_FIELDS: string[][] = [
  ["pole", "serviceTitle", "projectType", "description"],
  ["options", "budgetFCFA", "timeframe", "region"],
  ["userName", "userPhone", "userEmail"],
];
export const STEP_SCHEMAS = [quoteProjectSchema, quoteDetailsSchema, quoteContactSchema] as const;

export const isAuthenticated = () =>
  Boolean(getSession().isLoggedIn && getSession().user && getSession().user.id !== "guest");
export const poleLabel = (p: PoleType) => POLES.find((x) => x.value === p)?.label ?? p;
