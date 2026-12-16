/** Formes de la configuration du site (hors vitrine de l'accueil). */
import type { HomeSectionsConfig, ModulesConfig } from "./modules";
import type { ModulePagesConfig } from "./module-pages";
import type { EcosystemConfig, HomeShowcaseConfig, LeadershipConfig } from "./types-showcase";
import type { CategoriesConfig } from "./categories";
import type { SocialLinkConfig } from "./social-links";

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
  links: SocialLinkConfig[];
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
  /** Numéro du récépissé de déclaration à la CDP (loi n° 2008-12), affiché dans la politique de confidentialité. */
  cdpDeclaration: string;
  hostName: string;
  hostAddress: string;
}

export interface CommissionConfig {
  proServicesPercent: number; // Commission on Pro interventions (e.g. 10%)
  marketplaceVendorPercent: number; // Commission on vendor sales (e.g. 8%)
  academyTrainerPercent: number; // Share going to Academy trainer (e.g. 70%)
  academyPlatformPercent: number; // Share going to Platform (e.g. 30%)
  ambassadorLevel1Percent: number; // Direct referral signed project commission (e.g. 10%)
  ambassadorLevel2Percent: number; // Sub-ambassador referral commission (e.g. 3%)
  ambassadorPartnerBonusPercent: number; // Partner project margin (e.g. 2%)
  enterpriseQuoteMarginPercent: number; // Margin on digital enterprise projects (e.g. 12%)
  ambassadorWelcomeBonusFCFA: number; // Welcome credit on validated registration (e.g. 5000 FCFA)
  minWithdrawalAmountFCFA: number; // Minimum cashout request (e.g. 10000 FCFA)
  maxDailyWithdrawalFCFA: number; // Max daily cashout (e.g. 1500000 FCFA)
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
  eurExchangeRate: number; // 1 EUR = X FCFA (e.g. 655.957)
  usdExchangeRate: number; // 1 USD = X FCFA (e.g. 600.0)
  vatTaxPercent: number; // Senegal VAT (e.g. 18%)
  applyVat: boolean;
  minOrderAmountFCFA: number; // Minimum cart total (e.g. 5000 FCFA)
  companyNinea: string; // Official tax registration number
  companyRccm: string; // Commercial registry number
}

export interface LogisticsConfig {
  dakarDeliveryFeeFCFA: number;
  suburbsDeliveryFeeFCFA: number;
  regionsDeliveryFeeFCFA: number;
  freeShippingThresholdFCFA: number;
  estimatedDakarDeliveryHours: number;
  estimatedRegionsDeliveryHours: number;
  activeRegions: string[];
  /**
   * Délai pour payer une commande, en heures (1 à 720). Passé ce délai, l'API annule la commande impayée et remet
   * son stock en vente (lu par l'API : `logistics.unpaidOrderExpiryHours`, 72 h si absent).
   */
  unpaidOrderExpiryHours: number;
}

export interface PromoConfig {
  activePromoCode: string;
  promoDiscountPercent: number;
  promoEnabled: boolean;
  firstOrderDiscountPercent: number;
  studentAcademyDiscountPercent: number;
  promoBannerMessage: string;
}

export interface BootcampItem {
  id: string;
  title: string;
  duration: string;
  tag: string;
  desc: string;
  active?: boolean;
}

export interface BootcampsSectionConfig {
  title: string;
  subtitle: string;
  perks: string[];
  items: BootcampItem[];
}

export interface AcademyConfig {
  certificateSignerName: string;
  certificateSignerRole: string;
  certificateOrgName: string;
  autoIssueCertificatesOn100Percent: boolean;
  allowFreePreview: boolean;
  passingScorePercent: number;
  bootcamps: BootcampsSectionConfig;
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

export interface AdminDocumentFolder {
  id: string;
  name: string;
}

export interface AdminDocumentItem {
  id: string;
  folderId: string;
  title: string;
  description?: string;
  fileName: string;
  url: string;
  sizeBytes?: number;
  updatedAt: string;
}

export interface AdminDocumentsConfig {
  folders: AdminDocumentFolder[];
  items: AdminDocumentItem[];
}

export interface DonationsConfig {
  title: string;
  description: string;
  useOfFunds: string;
  goalFCFA: number;
}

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
  donations: DonationsConfig;
  categories: CategoriesConfig;
  homeShowcase: HomeShowcaseConfig;
  modules: ModulesConfig;
  homeSections: HomeSectionsConfig;
  ecosystem: EcosystemConfig;
  /** Contenus des pages des services (bandeau, message de fermeture) */
  modulePages: ModulePagesConfig;
  /** Coffre-fort de documents & dossiers PDF de l'administration */
  adminDocuments: AdminDocumentsConfig;
}
