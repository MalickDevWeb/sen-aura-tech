/** Formes des contenus de la vitrine : accueil, écosystème, témoignages, équipe. */
export interface ShowcaseProItem {
  id: string;
  fullName: string;
  category: string;
  region: string;
  avatar: string;
  rating: number;
  reviewsCount: number;
  verified: boolean;
  bio: string;
  phone?: string;
  hourlyRateFCFA?: number;
}

export interface ShowcaseProductItem {
  id: string;
  name: string;
  brand: string;
  category: string;
  priceFCFA: number;
  stock: number;
  image: string;
  description?: string;
}

export interface ShowcaseCourseItem {
  id: string;
  title: string;
  category: string;
  priceFCFA: number;
  thumbnail: string;
  durationHours?: number;
  rating?: number;
}

export type ShowcaseProjectType = "FAR" | "APPLICATION" | "FORMATION" | "EDUCATION" | "AUTRE";

export interface ShowcaseProgramItem {
  id: string;
  slug?: string;
  weekNumber: number;
  title: string;
  codename: string;
  type?: ShowcaseProjectType;
  category: string;
  summary?: string;
  problemStatement: string;
  solutionDelivered: string;
  technologies: string[];
  durationDays: number;
  status: "LIVRÉ & OPÉRATIONNEL" | "EN COURS DE SPRINT" | "PROCHAIN SPRINT";
  impactMetric: string;
  demoUrl?: string;
  videoUrl?: string;
  appUrl?: string;
  websiteUrl?: string;
  githubUrl?: string;
  gallery?: string[];
  donationGoalFCFA?: number;
  image: string;
  githubOpenSource?: boolean;
  active: boolean;
  isPublished: boolean;
  featured?: boolean;
}

/** Partenaire affiché sur la page « Partenaires & écosystème » (géré dans l'administration). */
export interface EcosystemPartnerItem {
  id: string;
  name: string;
  /** Logo (Cloudinary) ; sans logo, les initiales sont affichées */
  logo?: string;
  /** Type : partenaire technologique, institution, client de référence… */
  category: string;
  /** Site web (https) */
  website?: string;
  description?: string;
  active: boolean;
}

export interface EcosystemConfig {
  /** Texte « Qui sommes-nous » (vide = texte par défaut) */
  aboutText: string;
  partnersTitle: string;
  partnersSubtitle: string;
  partners: EcosystemPartnerItem[];
  /** Section « Nos ambassadeurs » (ambassadeurs validés, données publiques uniquement) */
  showAmbassadors: boolean;
  ambassadorsTitle: string;
}

export interface TestimonialItem {
  id: string;
  name: string;
  /** Fonction et entreprise, ex. « Gérante, Boutique Ndar » */
  role: string;
  quote: string;
  avatar?: string;
  active: boolean;
}

export interface HomeShowcaseConfig {
  hero: {
    badgeText: string;
    mainTitleLine1: string;
    mainTitleAura: string;
    mainTitleTech: string;
    subtitle: string;
    /** Photo de la bannière d'accueil (vide = photo par défaut) */
    imageUrl?: string;
    quoteButtonText: string;
    aiButtonText: string;
    stats: {
      projectsValue: string;
      projectsLabel: string;
      prosValue: string;
      prosLabel: string;
      studentsValue: string;
      studentsLabel: string;
      satisfactionValue: string;
      satisfactionLabel: string;
    };
  };
  marketplacePros: {
    enabled: boolean;
    eyebrow: string;
    title: string;
    viewAllText: string;
    items: ShowcaseProItem[];
  };
  boutique: {
    enabled: boolean;
    eyebrow: string;
    title: string;
    viewAllText: string;
    items: ShowcaseProductItem[];
  };
  academy: {
    enabled: boolean;
    eyebrow: string;
    title: string;
    subtitle: string;
    viewAllText: string;
    items: ShowcaseCourseItem[];
  };
  weeklySolutions: {
    enabled: boolean;
    eyebrow: string;
    title: string;
    subtitle: string;
    items: ShowcaseProgramItem[];
  };
  /** Avis de vrais clients (accueil) : section masquée tant que la liste est vide */
  testimonials: {
    enabled: boolean;
    title: string;
    items: TestimonialItem[];
  };
  community: {
    enabled: boolean;
    eyebrow: string;
    title: string;
    description: string;
    whatsappGroupLink: string;
    whatsappPhone: string;
    whatsappQrCodeImage?: string;
  };
}

export interface TeamMemberItem {
  id: string;
  name: string;
  role: string;
  focus: string;
  avatar: string;
  email?: string;
  phone?: string;
  linkedin?: string;
  /** Présentation détaillée (fenêtre « présentation complète ») */
  bio?: string;
  /** Domaines d'expertise (puces) */
  expertises?: string[];
  /** Parcours & réalisations (liste) */
  achievements?: string[];
  /** Citation / vision personnelle */
  quote?: string;
  /** Sous-titre de la page de présentation (ex. « Ingénieur passionné • Développeur • Innovateur ») */
  tagline?: string;
  /** Sa vision (carte « Sa Vision ») */
  vision?: string;
  /** Grands domaines (carte « Ses Domaines d'Expertise », 4 conseillés) ; à défaut, les premières expertises */
  domains?: string[];
  /** Chiffres clés, une ligne « valeur|libellé » (ex. « +10 000|Jeunes inspirés ») */
  highlights?: string[];
  /** Vidéo de présentation (YouTube ou lien https) */
  videoUrl?: string;
  active: boolean;
  order: number;
}

export interface LeadershipConfig {
  /** Révision des valeurs par défaut : une révision plus récente remplace une ancienne copie (cache, serveur). */
  revision?: number;
  enabled: boolean;
  eyebrow: string;
  title: string;
  subtitle: string;
  items: TeamMemberItem[];
}
