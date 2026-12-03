import { useSyncExternalStore } from "react";
import { configApi } from "@/services/api/endpoints/config";
const mamadouSowImg = "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=800&auto=format&fit=crop&q=80";
const sambaNdiayeImg = "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=800&auto=format&fit=crop&q=80";
const aissatouDialloImg = "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=800&auto=format&fit=crop&q=80";
const ousmaneKaneImg = "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=800&auto=format&fit=crop&q=80";
const khadijaBaImg = "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=800&auto=format&fit=crop&q=80";

export const SEN_LEADERSHIP_DEFAULT_PHOTOS = {
  mamadouSow: mamadouSowImg,
  sambaNdiaye: sambaNdiayeImg,
  aissatouDiallo: aissatouDialloImg,
  ousmaneKane: ousmaneKaneImg,
  khadijaBa: khadijaBaImg,
};

export const PRESET_SEN_AVATARS = [
  { label: "Mamadou Sow (CEO)", url: mamadouSowImg },
  { label: "Samba Ndiaye (CTO)", url: sambaNdiayeImg },
  { label: "Aïssatou Diallo (Product)", url: aissatouDialloImg },
  { label: "Ousmane Kane (Ops)", url: ousmaneKaneImg },
  { label: "Khadija Ba (Academy)", url: khadijaBaImg },
];

// ============================================================================
// SYSTEM CONFIGURATION & SUPER ADMIN MANAGEMENT ENGINE - SEN AURA TECH
// ============================================================================

export interface TopBannerConfig {
  enabled: boolean;
  text: string;
  badge: string;
  linkText: string;
  linkTab: string;
  badgeColor: string;
}

export interface ContactConfig {
  phone: string;
  whatsapp: string;
  email: string;
  supportEmail: string;
  recruitmentEmail: string;
  address: string;
  city: string;
  country: string;
  openingHours: string;
  googleMapsEmbedUrl?: string;
}

export interface SocialsConfig {
  linkedin: string;
  twitter: string;
  x: string;
  instagram: string;
  youtube: string;
  facebook: string;
  tiktok: string;
  whatsappGroup: string;
  whatsappChannel: string;
  telegramChannel: string;
  whatsappQrCodeImage?: string;
}

/** Informations légales (mentions légales, factures) : un champ vide n'est jamais affiché. */
export interface LegalConfig {
  companyName: string;
  legalForm: string;
  headOffice: string;
  ninea: string;
  rccm: string;
  publicationDirector: string;
  dataProtectionEmail: string;
  hostName: string;
  hostAddress: string;
}

export interface CommissionConfig {
  proServicesPercent: number;        // Commission on Pro interventions (e.g. 10%)
  marketplaceVendorPercent: number;  // Commission on vendor sales (e.g. 8%)
  academyTrainerPercent: number;     // Share going to Academy trainer (e.g. 70%)
  academyPlatformPercent: number;    // Share going to Platform (e.g. 30%)
  ambassadorLevel1Percent: number;   // Direct referral signed project commission (e.g. 10%)
  ambassadorLevel2Percent: number;   // Sub-ambassador referral commission (e.g. 3%)
  ambassadorPartnerBonusPercent: number; // Partner project margin (e.g. 2%)
  enterpriseQuoteMarginPercent: number;  // Margin on digital enterprise projects (e.g. 12%)
  ambassadorWelcomeBonusFCFA: number;    // Welcome credit on validated registration (e.g. 5000 FCFA)
  minWithdrawalAmountFCFA: number;       // Minimum cashout request (e.g. 10000 FCFA)
  maxDailyWithdrawalFCFA: number;        // Max daily cashout (e.g. 1500000 FCFA)
  withdrawalProcessingDelayHours: number; // Delay in hours (e.g. 24)
}

export interface PaymentGatewayItem {
  id: string;
  name: string;
  enabled: boolean;
  accountNumber: string;
  merchantName: string;
  feePercent: number;
  badge: string;
  instructions: string;
}

export interface FinanceConfig {
  defaultCurrency: "FCFA" | "EUR";
  eurExchangeRate: number;     // 1 EUR = X FCFA (e.g. 655.957)
  usdExchangeRate: number;     // 1 USD = X FCFA (e.g. 600.0)
  vatTaxPercent: number;       // Senegal VAT (e.g. 18%)
  applyVat: boolean;
  minOrderAmountFCFA: number;  // Minimum cart total (e.g. 5000 FCFA)
  companyNinea: string;        // Official tax registration number
  companyRccm: string;         // Commercial registry number
}

export interface LogisticsConfig {
  dakarDeliveryFeeFCFA: number;
  suburbsDeliveryFeeFCFA: number;
  regionsDeliveryFeeFCFA: number;
  freeShippingThresholdFCFA: number;
  estimatedDakarDeliveryHours: number;
  estimatedRegionsDeliveryHours: number;
  activeRegions: string[];
}

export interface PromoConfig {
  activePromoCode: string;
  promoDiscountPercent: number;
  promoEnabled: boolean;
  firstOrderDiscountPercent: number;
  studentAcademyDiscountPercent: number;
  promoBannerMessage: string;
}

export interface AcademyConfig {
  certificateSignerName: string;
  certificateSignerRole: string;
  certificateOrgName: string;
  autoIssueCertificatesOn100Percent: boolean;
  allowFreePreview: boolean;
  passingScorePercent: number;
}

export interface SecurityConfig {
  maintenanceMode: boolean;
  maintenanceMessage: string;
  estimatedReopenDate: string;
  allowClientRegistrations: boolean;
  allowProRegistrations: boolean;
  allowFormateurRegistrations: boolean;
  allowAmbassadorRegistrations: boolean;
  requireAdminApprovalForPros: boolean;
  requireOtpForLargeOrders: boolean;
  otpThresholdFCFA: number;
}

export interface NotificationsConfig {
  notifyAdminOnQuote: boolean;
  notifyAdminOnOrder: boolean;
  notifyAdminOnAmbassador: boolean;
  notifyAdminOnCv: boolean;
  adminNotificationEmail: string;
  sendCustomerSmsConfirmation: boolean;
  sendCustomerEmailInvoice: boolean;
  highValueAlertThresholdFCFA: number;
}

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

export interface ShowcaseProgramItem {
  id: string;
  weekNumber: number;
  title: string;
  codename: string;
  category: string;
  problemStatement: string;
  solutionDelivered: string;
  technologies: string[];
  durationDays: number;
  status: "LIVRÉ & OPÉRATIONNEL" | "EN COURS DE SPRINT" | "PROCHAIN SPRINT";
  impactMetric: string;
  demoUrl?: string;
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
  /** Révision des valeurs par défaut : une révision plus récente remplace une ancienne copie (cache, mode démo). */
  revision?: number;
  enabled: boolean;
  eyebrow: string;
  title: string;
  subtitle: string;
  items: TeamMemberItem[];
}

/* ---------------- Pilotage : services et sections activables ---------------- */

/** Services de la plateforme que l'administration peut ouvrir ou fermer aux visiteurs. */
export type ModuleKey = "boutique" | "marketplace" | "academy" | "ambassadeurs" | "partenaires" | "weeklyApps" | "quotes" | "aiAssistant";
export type ModulesConfig = Record<ModuleKey, boolean>;

/** Sections de la page d'accueil (titre / sous-titre vides = textes par défaut). */
export type HomeSectionKey = "services" | "about" | "steps" | "spaces" | "why" | "team" | "faq" | "cta";
export interface HomeSectionConfig {
  enabled: boolean;
  title: string;
  subtitle: string;
}
export type HomeSectionsConfig = Record<HomeSectionKey, HomeSectionConfig>;

/** Page (onglet) → service dont elle dépend. */
export const TAB_MODULES: Partial<Record<string, ModuleKey>> = {
  boutique: "boutique",
  marketplace: "marketplace",
  academy: "academy",
  ambassadeur: "ambassadeurs",
  ecosystem: "partenaires",
  une_semaine_une_solution: "weeklyApps",
};

export function isModuleOn(config: Pick<SystemConfig, "modules"> | null | undefined, key: ModuleKey): boolean {
  return config?.modules?.[key] !== false;
}

/** Une page est-elle ouverte aux visiteurs ? (les pages sans service associé le sont toujours) */
export function isTabOpen(config: Pick<SystemConfig, "modules"> | null | undefined, tab: string): boolean {
  const key = TAB_MODULES[tab];
  return !key || isModuleOn(config, key);
}

const HOME_SECTION_DEFAULT: HomeSectionConfig = { enabled: true, title: "", subtitle: "" };

export interface SystemConfig {
  version: string;
  lastUpdated: string;
  updatedBy: string;
  branding: {
    name: string;
    acronym: string;
    tagline: string;
    slogan: string;
    vision: string;
    logoUrl?: string;
    topBanner: TopBannerConfig;
  };
  contacts: ContactConfig;
  legal: LegalConfig;
  socials: SocialsConfig;
  leadership: LeadershipConfig;
  commissions: CommissionConfig;
  finance: FinanceConfig;
  paymentGateways: {
    wave: PaymentGatewayItem;
    orangeMoney: PaymentGatewayItem;
    freeMoney: PaymentGatewayItem;
    bankTransfer: PaymentGatewayItem;
    cashOnDelivery: PaymentGatewayItem;
  };
  logistics: LogisticsConfig;
  promotions: PromoConfig;
  academy: AcademyConfig;
  security: SecurityConfig;
  notifications: NotificationsConfig;
  homeShowcase: HomeShowcaseConfig;
  modules: ModulesConfig;
  homeSections: HomeSectionsConfig;
  ecosystem: EcosystemConfig;
}

// ----------------------------------------------------------------------------
// DEFAULT FACTORY CONFIGURATION (modules / homeSections ajoutés en fin d'objet)
// ----------------------------------------------------------------------------
const HERO_SUBTITLE =
  "Projets numériques, installations techniques, formations, professionnels vérifiés et boutique : la plateforme complète pour réussir votre transformation digitale au Sénégal.";
const LEGACY_HERO_SUBTITLE =
  "L'écosystème numérique numéro 1 réunissant solutions logiciels, équipements techniques, professionnels certifiés, académie certifiante et marketplace.";

export const DEFAULT_MODULES: ModulesConfig = {
  boutique: true,
  marketplace: true,
  academy: true,
  ambassadeurs: true,
  partenaires: true,
  weeklyApps: true,
  quotes: true,
  aiAssistant: true,
};

export const DEFAULT_HOME_SECTIONS: HomeSectionsConfig = {
  services: { ...HOME_SECTION_DEFAULT },
  about: { ...HOME_SECTION_DEFAULT },
  steps: { ...HOME_SECTION_DEFAULT },
  spaces: { ...HOME_SECTION_DEFAULT },
  why: { ...HOME_SECTION_DEFAULT },
  team: { ...HOME_SECTION_DEFAULT },
  faq: { ...HOME_SECTION_DEFAULT },
  cta: { ...HOME_SECTION_DEFAULT },
};

export const DEFAULT_SYSTEM_CONFIG: SystemConfig = {
  version: "3.1.0",
  lastUpdated: new Date().toISOString(),
  updatedBy: "Super Admin (senauratech@gmail.com)",
  branding: {
    name: "SEN AURA TECH",
    acronym: "SAT",
    tagline: "INNOVER • CONNECTER • TRANSFORMER",
    slogan: "SEN-AURA-TECH — Le digital au service des entreprises, des compétences et des opportunités",
    vision: "La première plateforme africaine réunissant solutions numériques, infrastructures techniques, prestations de professionnels, formation et opportunités professionnelles.",
    topBanner: {
      enabled: false,
      text: "Rejoignez le Programme Officiel Ambassadeurs & Partenaires SEN-AURA-TECH 2026",
      badge: "NOUVEAU",
      linkText: "En savoir plus",
      linkTab: "ambassadeur",
      badgeColor: "bg-gold-500 text-navy-950",
    },
  },
  contacts: {
    phone: "+221 70 533 46 11",
    whatsapp: "+221 70 533 46 11",
    email: "senauratech@gmail.com",
    supportEmail: "support@senauratech.sn",
    recruitmentEmail: "carrieres@senauratech.sn",
    address: "Avenue Léopold Sédar Senghor, Thiès, Sénégal",
    city: "Thiès",
    country: "Sénégal",
    openingHours: "Lundi - Samedi : 08h00 - 19h00 (Service Client 24/7 en ligne)",
    googleMapsEmbedUrl: "https://maps.google.com/?q=Thies+Senegal",
  },
  legal: {
    companyName: "SEN AURA TECH",
    legalForm: "",
    headOffice: "",
    ninea: "",
    rccm: "",
    publicationDirector: "",
    dataProtectionEmail: "",
    hostName: "Vercel Inc.",
    hostAddress: "440 N Barranca Ave #4133, Covina, CA 91723, États-Unis",
  },
  socials: {
    linkedin: "https://www.linkedin.com/in/senauratech",
    twitter: "https://x.com/senauratech",
    x: "https://x.com/senauratech",
    instagram: "https://www.instagram.com/senauratech",
    youtube: "https://www.youtube.com/channel/UCHgfiEEEzZ5-0BPgK1QvUOg",
    facebook: "https://www.facebook.com/senauratech/",
    tiktok: "https://www.tiktok.com/@senauratech5",
    whatsappGroup: "https://chat.whatsapp.com/LK5n8rhjbtfD4RVMeeZmon?s=cl&p=a&ilr=4",
    whatsappChannel: "https://chat.whatsapp.com/LK5n8rhjbtfD4RVMeeZmon?s=cl&p=a&ilr=4",
    telegramChannel: "https://t.me/senauratech",
    whatsappQrCodeImage: "",
  },
  leadership: {
    revision: 9,
    enabled: true,
    eyebrow: "Co-fondateurs",
    title: "Notre Équipe",
    subtitle: "Une équipe d'experts engagés pour une Afrique numérique.",
    items: [
      {
        id: "cf-1",
        name: "Papa Malick Teuw",
        role: "Co-fondateur — Full-Stack Engineer, Mobile Developer & AI Engineer",
        tagline: "Ingénieur passionné • Développeur • Innovateur",
        vision: "Partager ses compétences, accompagner les jeunes talents et contribuer au développement du numérique en Afrique.",
        domains: ["Développement Web & Mobile", "IA & Data Science", "Formation & Certification", "Innovation pour l'Afrique"],
        highlights: ["+10 000|Jeunes inspirés", "Plusieurs|Projets innovants", "Une communauté|engagée"],
        quote: "L'Afrique doit être actrice de sa propre transformation technologique.",
        expertises: ["Laravel", "Spring Boot", "Node.js", "React", "Vue.js", "TypeScript", "Flutter", "PostgreSQL", "Conception d'API", "Architectures logicielles", "Systèmes distribués", "Intelligence artificielle", "Systèmes agentiques"],
        achievements: ["Études en MPI (Mathématiques, Physique et Informatique)", "Formation en développement web et mobile — ISEP de Thiès", "Sonatel Academy — diplômes et certifications du numérique", "Plus de sept formations et certifications professionnelles (dont freeCodeCamp et Force-N)", "Sonatel — Squad Mini Apps de MAXIT", "Membre d'AI4Africa Ignition (activités au Sénégal)"],
        bio: "Papa Malick Teuw est un ingénieur passionné par les technologies numériques, le développement logiciel et l'intelligence artificielle. Son parcours académique débute par des études en MPI (Mathématiques, Physique et Informatique), qui lui ont permis d'acquérir de solides bases scientifiques et analytiques.\n\nIl s'est ensuite spécialisé dans le développement web et mobile, avec une formation à l'ISEP de Thiès et à la Sonatel Academy, où il a obtenu des diplômes et certifications dans le domaine du numérique. Il a également suivi plus de sept formations et certifications professionnelles, notamment à travers des programmes de formation en ligne tels que freeCodeCamp et Force-N, renforçant continuellement ses compétences en développement logiciel et en intelligence artificielle.\n\nIl travaille actuellement chez Sonatel, au sein du Squad Mini Apps de MAXIT, où il participe à la conception et au développement de mini-applications intégrées à l'écosystème MAXIT, contribuant ainsi à la création de nouveaux services numériques.\n\nSon expertise couvre plusieurs technologies et domaines : Laravel, Spring Boot, Node.js, React, Vue.js, TypeScript, Flutter, PostgreSQL, conception d'API, architectures logicielles et intelligence artificielle. Il s'intéresse particulièrement aux systèmes distribués, aux architectures évolutives et aux systèmes agentiques.\n\nEngagé dans le développement de l'écosystème technologique africain, il fait également partie d'AI4Africa Ignition, une initiative panafricaine qui rassemble experts, chercheurs et acteurs de l'innovation autour des enjeux stratégiques de l'intelligence artificielle en Afrique. Il participe notamment au développement des activités de cette initiative au Sénégal.\n\nEn parallèle, en tant que co-fondateur de SEN AURA TECH, il contribue à la conception et au développement de solutions technologiques innovantes destinées aux entreprises, aux institutions et aux collectivités.\n\nConvaincu que l'Afrique doit être actrice de sa propre transformation technologique, il ambitionne de mettre ses compétences au service de la création de solutions numériques utiles, accessibles, performantes et adaptées aux réalités du continent.",
        focus: "Conception et développement de solutions technologiques innovantes pour les entreprises, les institutions et les collectivités.",
        avatar: "/images/team/papa-malick-teuw.webp",
        email: "",
        phone: "",
        active: true,
        order: 1,
      },
      {
        id: "cf-2",
        name: "Mouhamed Kandji",
        role: "Co-fondateur — Communication Digitale & Développement Web",
        tagline: "Communication digitale • Développement web • Innovation",
        quote: "Le numérique prend tout son sens quand il rapproche les personnes et les idées.",
        expertises: ["Communication digitale", "Création de sites web", "Développement web", "Solutions numériques", "Transformation digitale", "Entrepreneuriat"],
        achievements: [
          "Licence en Communication Digitale (Université numérique Cheikh Hamidou Kane — UN-CHK)",
          "Certification en développement web",
          "SEN AURA TECH — développement des projets et stratégie de communication digitale",
        ],
        bio: "Titulaire d'une licence en Communication Digitale à l'Université numérique Cheikh Hamidou Kane (UN-CHK), Mouhamed Kandji est passionné par les technologies numériques, la communication et l'innovation. Il dispose également d'une certification en développement web.\n\nSon parcours lui a permis de développer un intérêt particulier pour la communication digitale, la création de sites web et les solutions numériques. Il s'intéresse notamment aux opportunités qu'offrent les technologies pour accompagner les entreprises, les institutions et les communautés dans leur transformation digitale.\n\nAnimé par l'esprit d'initiative et l'entrepreneuriat, il s'investit dans le développement de projets numériques et la valorisation des initiatives innovantes.\n\nAu sein de SEN AURA TECH, il participe au développement des projets, à la stratégie de communication digitale et à la conception de solutions numériques, avec l'ambition de contribuer à l'évolution de l'écosystème technologique au Sénégal.",
        focus: "Développement des projets, stratégie de communication digitale et conception de solutions numériques.",
        vision: "Accompagner les entreprises, les institutions et les communautés dans leur transformation digitale, et contribuer à l'évolution de l'écosystème technologique au Sénégal.",
        domains: ["Communication digitale", "Développement web", "Solutions numériques", "Transformation digitale"],
        avatar: "/images/team/mouhamed.webp",
        email: "",
        phone: "",
        active: true,
        order: 2,
      },
      {
        id: "cf-3",
        name: "Yaye Khady Gueye",
        role: "Co-fondatrice — Administration Réseaux & Télécommunications",
        quote: "Connecter les territoires, c'est ouvrir à chacun les portes du numérique.",
        expertises: ["Réseaux informatiques", "Développement web", "Cloud computing (AWS)", "Solutions digitales", "Transformation digitale"],
        achievements: ["Licence professionnelle en Administration Réseaux et Télécommunications"],
        bio:
          "Titulaire d'une Licence professionnelle en Administration Réseaux et Télécommunications, Yaye Khady Gueye est une passionnée des technologies numériques, de l'innovation et de la transformation digitale. Elle possède des compétences en réseaux informatiques, développement web, cloud computing et solutions digitales, notamment autour des technologies AWS.\n\nAnimée par l'esprit d'initiative et l'entrepreneuriat technologique, elle s'investit dans le développement de solutions numériques innovantes visant à répondre aux besoins des entreprises, des institutions et des collectivités.\n\nAu sein de SEN AURA TECH, elle contribue à la conception et à la mise en œuvre de projets technologiques à fort impact.",
        focus: "Conception et mise en œuvre de projets technologiques à fort impact.",
        tagline: "Réseaux & télécoms • Cloud • Transformation digitale",
        vision: "Mettre les réseaux, le cloud et les solutions digitales au service des entreprises, des institutions et des collectivités.",
        domains: ["Réseaux informatiques", "Cloud computing (AWS)", "Développement web", "Transformation digitale"],
        avatar: "/images/team/ya-khady-gueye.webp",
        email: "",
        phone: "",
        active: true,
        order: 3,
      },
    ],
  },
  commissions: {
    proServicesPercent: 10,
    marketplaceVendorPercent: 8,
    academyTrainerPercent: 70,
    academyPlatformPercent: 30,
    ambassadorLevel1Percent: 10,
    ambassadorLevel2Percent: 3,
    ambassadorPartnerBonusPercent: 2,
    enterpriseQuoteMarginPercent: 12,
    ambassadorWelcomeBonusFCFA: 5000,
    minWithdrawalAmountFCFA: 5000,
    maxDailyWithdrawalFCFA: 1500000,
    withdrawalProcessingDelayHours: 24,
  },
  finance: {
    defaultCurrency: "FCFA",
    eurExchangeRate: 655.957,
    usdExchangeRate: 600.0,
    vatTaxPercent: 18,
    applyVat: true,
    minOrderAmountFCFA: 5000,
    companyNinea: "009847321-2A3",
    companyRccm: "SN-DKR-2025-B-14092",
  },
  paymentGateways: {
    wave: {
      id: "wave",
      name: "Wave Sénégal",
      enabled: true,
      accountNumber: "+221 70 533 46 11",
      merchantName: "SEN AURA TECH SARL",
      feePercent: 1,
      badge: "Instantané 1%",
      instructions: "Scannez le QR Code ou validez directement sur votre application Wave.",
    },
    orangeMoney: {
      id: "orange_money",
      name: "Orange Money Sénégal",
      enabled: true,
      accountNumber: "+221 77 555 00 00",
      merchantName: "SEN AURA TECH OM",
      feePercent: 1,
      badge: "Code OTP Sécurisé",
      instructions: "Composez le #144#391# pour obtenir votre code de paiement temporaire.",
    },
    freeMoney: {
      id: "free_money",
      name: "Free Money",
      enabled: true,
      accountNumber: "+221 76 800 00 00",
      merchantName: "SEN AURA TECH FREE",
      feePercent: 1,
      badge: "Validation SMS",
      instructions: "Validez la demande de paiement reçue sur votre ligne Free.",
    },
    bankTransfer: {
      id: "bank_transfer",
      name: "Virement Bancaire & Carte",
      enabled: true,
      accountNumber: "SN012 01001 03618920019 45 (CBAO Dakar)",
      merchantName: "SEN AURA TECH SARL",
      feePercent: 0,
      badge: "Sécurisé SSL / RIB",
      instructions: "Effectuez votre virement avec la référence de commande en libellé.",
    },
    cashOnDelivery: {
      id: "cash_on_delivery",
      name: "Paiement à la Livraison",
      enabled: true,
      accountNumber: "Espèces au livreur",
      merchantName: "Livreur Agréé SAT",
      feePercent: 0,
      badge: "Dakar Uniquement",
      instructions: "Réglez directement en espèces au coursier lors de la réception.",
    },
  },
  logistics: {
    dakarDeliveryFeeFCFA: 2000,
    suburbsDeliveryFeeFCFA: 3500,
    regionsDeliveryFeeFCFA: 5000,
    freeShippingThresholdFCFA: 150000,
    estimatedDakarDeliveryHours: 24,
    estimatedRegionsDeliveryHours: 48,
    activeRegions: [
      "Dakar",
      "Thiès",
      "Saint-Louis",
      "Ziguinchor",
      "Kaolack",
      "Touba / Mbacké",
      "Fatick",
      "Kolda",
      "Tambacounda",
      "Louga",
      "Diourbel",
      "Matam",
      "Kédougou",
      "Sédhiou",
    ],
  },
  promotions: {
    activePromoCode: "AURA2026",
    promoDiscountPercent: 10,
    promoEnabled: true,
    firstOrderDiscountPercent: 5,
    studentAcademyDiscountPercent: 15,
    promoBannerMessage: "Offre Spéciale : -10% avec le code promo AURA2026 sur tout le catalogue !",
  },
  academy: {
    certificateSignerName: "Dr. Amadou Ba",
    certificateSignerRole: "Directeur Pédagogique & Technologies — SEN AURA TECH",
    certificateOrgName: "SEN AURA TECH ACADEMY",
    autoIssueCertificatesOn100Percent: true,
    allowFreePreview: true,
    passingScorePercent: 80,
  },
  security: {
    maintenanceMode: false,
    maintenanceMessage: "Plateforme en maintenance programmée pour amélioration de vos services. Retour imminent !",
    estimatedReopenDate: "2026-08-16T12:00:00",
    allowClientRegistrations: true,
    allowProRegistrations: true,
    allowFormateurRegistrations: true,
    allowAmbassadorRegistrations: true,
    requireAdminApprovalForPros: true,
    requireOtpForLargeOrders: true,
    otpThresholdFCFA: 200000,
  },
  notifications: {
    notifyAdminOnQuote: true,
    notifyAdminOnOrder: true,
    notifyAdminOnAmbassador: true,
    notifyAdminOnCv: true,
    adminNotificationEmail: "senauratech@gmail.com",
    sendCustomerSmsConfirmation: true,
    sendCustomerEmailInvoice: true,
    highValueAlertThresholdFCFA: 500000,
  },
  homeShowcase: {
    hero: {
      badgeText: "Plateforme Unifiée Technologique & Services au Sénégal",
      mainTitleLine1: "Innovez, Connectez & Transformez votre avenir avec",
      mainTitleAura: "SEN AURA",
      mainTitleTech: "TECH",
      subtitle: HERO_SUBTITLE,
      imageUrl: "",
      quoteButtonText: "Demander un Devis Gratuit",
      aiButtonText: "Consulter SEN AURA AI",
      stats: {
        projectsValue: "+250",
        projectsLabel: "Projets livrés",
        prosValue: "+10K",
        prosLabel: "Utilisateurs",
        studentsValue: "6",
        studentsLabel: "Pôles d'expertise",
        satisfactionValue: "99%",
        satisfactionLabel: "Satisfaction",
      },
    },
    marketplacePros: {
      enabled: true,
      eyebrow: "MARKETPLACE PROS SÉNÉGAL",
      title: "Professionnels Certifiés Récents",
      viewAllText: "Voir tous les pros",
      items: [],
    },
    boutique: {
      enabled: true,
      eyebrow: "ÉQUIPEMENTS TECHNOLOGIQUES",
      title: "Sélection Boutique SEN AURA",
      viewAllText: "Accéder au catalogue",
      items: [],
    },
    academy: {
      enabled: true,
      eyebrow: "SEN AURA ACADEMY",
      title: "Formations & Certifications Professionnelles",
      subtitle: "Montez en compétences sur les technologies d'avenir avec nos experts sénégalais et internationaux.",
      viewAllText: "Voir toutes les formations",
      items: [],
    },
    testimonials: {
      enabled: true,
      title: "Ils nous font confiance",
      items: [],
    },
    weeklySolutions: {
      enabled: true,
      eyebrow: "INITIATIVE FLAGSHIP NATIONALE • SEN AURA TECH",
      title: "Programme « 1 SEMAINE = 1 APPLICATION = 1 SOLUTION »",
      subtitle: "Chaque semaine, l'équipe d'ingénieurs et les talents certifiés de SEN AURA TECH & ACADEMY conçoivent, développent et déploient une solution 100% opérationnelle.",
      items: [],
    },
    community: {
      enabled: true,
      eyebrow: "REJOIGNEZ LA NOUVELLE VAGUE TECH AFRICAINE",
      title: "Construisons l'Avenir Technologique du Sénégal",
      description: "SEN AURA TECH fédère développeurs, ingénieurs, techniciens certifiés et porteurs de projets dans un écosystème dynamique.",
      whatsappGroupLink: "https://chat.whatsapp.com/LK5n8rhjbtfD4RVMeeZmon?s=cl&p=a&ilr=4",
      whatsappPhone: "+221 70 533 46 11",
      whatsappQrCodeImage: "",
    },
  },
  modules: DEFAULT_MODULES,
  homeSections: DEFAULT_HOME_SECTIONS,
  ecosystem: {
    aboutText: "",
    partnersTitle: "Nos partenaires",
    partnersSubtitle: "Entreprises, institutions et experts qui construisent avec nous l'écosystème numérique sénégalais.",
    partners: [],
    showAmbassadors: true,
    ambassadorsTitle: "Nos ambassadeurs",
  },
};

// ----------------------------------------------------------------------------
// LOCAL STORAGE & REACTIVE SYNC ENGINE
// ----------------------------------------------------------------------------
const STORAGE_KEY = "senauratech_superadmin_system_config_v2";

type ConfigListener = (config: SystemConfig) => void;
const listeners = new Set<ConfigListener>();

export function loadSystemConfig(): SystemConfig {
  if (typeof window === "undefined") {
    return DEFAULT_SYSTEM_CONFIG;
  }
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return DEFAULT_SYSTEM_CONFIG;
    return normalizeSystemConfig(JSON.parse(saved));
  } catch (err) {
    console.error("Failed to load system config from storage, using defaults:", err);
    return DEFAULT_SYSTEM_CONFIG;
  }
}

/** Complète une configuration enregistrée avec les valeurs par défaut et applique les migrations. */
function normalizeSystemConfig(parsed: any): SystemConfig {

    // === VERSION GUARD: force-clear all mock showcase items on upgrade to v3.1.0 ===
    const savedVersion = parsed?.version || "0.0.0";
    const isPreV31 = savedVersion < "3.1.0";
    if (isPreV31) {
      // Wipe cached mock items — they are now managed exclusively via Admin Dashboard
      if (parsed.homeShowcase?.marketplacePros) parsed.homeShowcase.marketplacePros.items = [];
      if (parsed.homeShowcase?.boutique) parsed.homeShowcase.boutique.items = [];
      if (parsed.homeShowcase?.academy) parsed.homeShowcase.academy.items = [];
      // Also purge the hardcoded weekly solution programs
      if (parsed.homeShowcase?.weeklySolutions) parsed.homeShowcase.weeklySolutions.items = [];
      parsed.version = "3.1.0";
      // Persist the cleaned config back to localStorage
      localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
    }

    // Auto-migrate legacy default WhatsApp link if previously cached
    const legacyWhatsApp = "https://chat.whatsapp.com/FX3lEsEqU0CLD4xesnsDg9";
    const currentWhatsApp = "https://chat.whatsapp.com/LK5n8rhjbtfD4RVMeeZmon?s=cl&p=a&ilr=4";
    if (parsed.socials?.whatsappGroup && parsed.socials.whatsappGroup.includes(legacyWhatsApp)) {
      parsed.socials.whatsappGroup = currentWhatsApp;
    }
    if (parsed.socials?.whatsappChannel && parsed.socials.whatsappChannel.includes(legacyWhatsApp)) {
      parsed.socials.whatsappChannel = currentWhatsApp;
    }
    if (parsed.homeShowcase?.community?.whatsappGroupLink && parsed.homeShowcase.community.whatsappGroupLink.includes(legacyWhatsApp)) {
      parsed.homeShowcase.community.whatsappGroupLink = currentWhatsApp;
    }

    if (parsed.leadership?.title === "Les 5 Cofondateurs SEN AURA TECH") parsed.leadership.title = "Les 3 Cofondateurs SEN AURA TECH";
    {
      // Les 5 membres d'exemple d'origine (photos de stock) → les 3 cofondateurs, sans photo de stock
      const ids = (parsed.leadership?.items || []).map((m: any) => m?.id).join(",");
      if (ids === "cf-1,cf-2,cf-3,cf-4,cf-5") parsed.leadership.items = DEFAULT_SYSTEM_CONFIG.leadership.items;
    }

    // Équipe dirigeante : une révision par défaut plus récente remplace une ancienne copie enregistrée
    const loadedLeadership =
      (parsed.leadership?.revision ?? 0) < (DEFAULT_SYSTEM_CONFIG.leadership.revision ?? 0)
        ? DEFAULT_SYSTEM_CONFIG.leadership
        : parsed.leadership || DEFAULT_SYSTEM_CONFIG.leadership;

    // Deep merge with default to ensure any new keys exist
    return {
      ...DEFAULT_SYSTEM_CONFIG,
      ...parsed,
      branding: { ...DEFAULT_SYSTEM_CONFIG.branding, ...parsed.branding },
      contacts: { ...DEFAULT_SYSTEM_CONFIG.contacts, ...parsed.contacts },
      legal: { ...DEFAULT_SYSTEM_CONFIG.legal, ...parsed.legal },
      socials: { ...DEFAULT_SYSTEM_CONFIG.socials, ...parsed.socials },
      leadership: {
        ...DEFAULT_SYSTEM_CONFIG.leadership,
        ...(loadedLeadership || {}),
        // Une liste enregistrée (même vide) est respectée : l'admin doit pouvoir retirer des membres
        items: Array.isArray(loadedLeadership?.items) ? loadedLeadership.items : DEFAULT_SYSTEM_CONFIG.leadership.items,
      },
      commissions: { ...DEFAULT_SYSTEM_CONFIG.commissions, ...parsed.commissions },
      finance: { ...DEFAULT_SYSTEM_CONFIG.finance, ...parsed.finance },
      paymentGateways: { ...DEFAULT_SYSTEM_CONFIG.paymentGateways, ...parsed.paymentGateways },
      logistics: { ...DEFAULT_SYSTEM_CONFIG.logistics, ...parsed.logistics },
      promotions: { ...DEFAULT_SYSTEM_CONFIG.promotions, ...parsed.promotions },
      academy: { ...DEFAULT_SYSTEM_CONFIG.academy, ...parsed.academy },
      security: { ...DEFAULT_SYSTEM_CONFIG.security, ...parsed.security },
      notifications: { ...DEFAULT_SYSTEM_CONFIG.notifications, ...parsed.notifications },
      modules: { ...DEFAULT_MODULES, ...(parsed.modules || {}) },
      ecosystem: {
        ...DEFAULT_SYSTEM_CONFIG.ecosystem,
        ...(parsed.ecosystem || {}),
        partners: Array.isArray(parsed.ecosystem?.partners) ? parsed.ecosystem.partners : [],
      },
      homeSections: Object.fromEntries(
        (Object.keys(DEFAULT_HOME_SECTIONS) as HomeSectionKey[]).map((k) => [k, { ...HOME_SECTION_DEFAULT, ...(parsed.homeSections?.[k] || {}) }])
      ) as HomeSectionsConfig,
      homeShowcase: {
        ...DEFAULT_SYSTEM_CONFIG.homeShowcase,
        ...(parsed.homeShowcase || {}),
        hero: {
          ...DEFAULT_SYSTEM_CONFIG.homeShowcase.hero,
          ...(parsed.homeShowcase?.hero || {}),
          // ancien sous-titre par défaut enregistré → texte actuel
          ...(parsed.homeShowcase?.hero?.subtitle === LEGACY_HERO_SUBTITLE ? { subtitle: HERO_SUBTITLE } : {}),
        },
        marketplacePros: {
          ...DEFAULT_SYSTEM_CONFIG.homeShowcase.marketplacePros,
          ...(parsed.homeShowcase?.marketplacePros || {}),
          // Always use DEFAULT (empty []) — admins manage items via Dashboard
          items: [],
        },
        boutique: {
          ...DEFAULT_SYSTEM_CONFIG.homeShowcase.boutique,
          ...(parsed.homeShowcase?.boutique || {}),
          items: [],
        },
        academy: {
          ...DEFAULT_SYSTEM_CONFIG.homeShowcase.academy,
          ...(parsed.homeShowcase?.academy || {}),
          items: [],
        },
        weeklySolutions: {
          ...DEFAULT_SYSTEM_CONFIG.homeShowcase.weeklySolutions,
          ...(parsed.homeShowcase?.weeklySolutions || {}),
          items: parsed.homeShowcase?.weeklySolutions?.items || DEFAULT_SYSTEM_CONFIG.homeShowcase.weeklySolutions.items,
        },
        community: { ...DEFAULT_SYSTEM_CONFIG.homeShowcase.community, ...(parsed.homeShowcase?.community || {}) },
        testimonials: {
          ...DEFAULT_SYSTEM_CONFIG.homeShowcase.testimonials,
          ...(parsed.homeShowcase?.testimonials || {}),
          items: Array.isArray(parsed.homeShowcase?.testimonials?.items) ? parsed.homeShowcase.testimonials.items : [],
        },
      },
    };
}

/* ------------------------------------------------------------------
 * Synchronisation serveur : la configuration est stockée en base
 * (GET /api/config public, PUT /api/admin/config admin) pour s'appliquer à
 * tous les visiteurs. Le localStorage ne sert plus que de cache local.
 * ------------------------------------------------------------------ */
let lastServerSync: Promise<boolean> = Promise.resolve(true);

/** Résultat du dernier envoi au serveur (true = enregistré pour tous). */
export function getLastConfigSync(): Promise<boolean> {
  return lastServerSync;
}

function notifyConfig(config: SystemConfig) {
  listeners.forEach((listener) => {
    try {
      listener(config);
    } catch (e) {
      console.error("Config listener error:", e);
    }
  });
}

/** Charge la configuration du serveur (appelé au démarrage de l'application). */
export async function hydrateSystemConfigFromServer(): Promise<void> {
  if (typeof window === "undefined") return;
  try {
    const res = await configApi.get<SystemConfig>();
    if (!res.ok || !res.data?.config) return; // rien en base : on garde le cache / les valeurs par défaut
    const config = normalizeSystemConfig(res.data.config);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    } catch {}
    notifyConfig(config);
  } catch {
    // hors ligne : le cache local reste en vigueur
  }
}

async function pushSystemConfig(config: SystemConfig): Promise<boolean> {
  const res = await configApi.save(config);
  return res.ok;
}

export function saveSystemConfig(newConfig: SystemConfig, updatedBy = "Super Admin"): SystemConfig {
  const finalConfig: SystemConfig = {
    ...newConfig,
    lastUpdated: new Date().toISOString(),
    updatedBy,
  };
  try {
    if (typeof window !== "undefined") {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(finalConfig));
    }
  } catch (err) {
    console.error("Failed to write system config to localStorage:", err);
  }
  notifyConfig(finalConfig);
  lastServerSync = pushSystemConfig(finalConfig);
  return finalConfig;
}

export function resetSystemConfigToDefaults(): SystemConfig {
  return saveSystemConfig(DEFAULT_SYSTEM_CONFIG, "Super Admin (Restauration Usine)");
}

export function subscribeSystemConfig(listener: ConfigListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

// Current memory singleton
let currentConfig = loadSystemConfig();
subscribeSystemConfig((cfg) => {
  currentConfig = cfg;
});

export function getActiveSystemConfig(): SystemConfig {
  return currentConfig;
}

// React Hook for dynamic configuration subscription
/**
 * Configuration du site, réactive. Pendant l'hydratation, React utilise les valeurs par défaut (identiques au rendu
 * serveur : pas d'erreur « Hydration failed »), puis affiche aussitôt la configuration enregistrée.
 */
export function useSystemConfig(): SystemConfig {
  return useSyncExternalStore(subscribeSystemConfig, getActiveSystemConfig, getServerSystemConfig);
}

const getServerSystemConfig = () => DEFAULT_SYSTEM_CONFIG;

/**
 * Logo imprimé sur les documents (factures, devis, certificats) : celui configuré dans l'administration,
 * sinon le logo officiel. `variant` choisit la version officielle par défaut selon la place disponible.
 */
export function documentLogoUrl(config: SystemConfig = getActiveSystemConfig(), variant: "stacked" | "mark" | "horizontal" = "stacked"): string {
  const custom = config.branding?.logoUrl?.trim();
  if (custom) return custom;
  return variant === "mark" ? "/brand/logo-mark.png" : variant === "horizontal" ? "/brand/logo-horizontal.png" : "/brand/logo-stacked.png";
}
