/** Configuration d'usine : commissions, finances, paiements, logistique, promotions, academy, sécurité, notifications. */
import type { SystemConfig } from "./types";

export const DEFAULT_COMMISSIONS: SystemConfig["commissions"] = {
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
};
export const DEFAULT_FINANCE: SystemConfig["finance"] = {
  defaultCurrency: "FCFA",
  eurExchangeRate: 655.957,
  usdExchangeRate: 600.0,
  vatTaxPercent: 18,
  applyVat: true,
  minOrderAmountFCFA: 5000,
  companyNinea: "009847321-2A3",
  companyRccm: "SN-DKR-2025-B-14092",
};
export const DEFAULT_PAYMENT_GATEWAYS: SystemConfig["paymentGateways"] = {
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
};
export const DEFAULT_LOGISTICS: SystemConfig["logistics"] = {
  dakarDeliveryFeeFCFA: 2000,
  suburbsDeliveryFeeFCFA: 3500,
  regionsDeliveryFeeFCFA: 5000,
  freeShippingThresholdFCFA: 150000,
  estimatedDakarDeliveryHours: 24,
  estimatedRegionsDeliveryHours: 48,
  unpaidOrderExpiryHours: 72,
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
};
export const DEFAULT_PROMOTIONS: SystemConfig["promotions"] = {
  activePromoCode: "AURA2026",
  promoDiscountPercent: 10,
  promoEnabled: true,
  firstOrderDiscountPercent: 5,
  studentAcademyDiscountPercent: 15,
  promoBannerMessage: "Offre Spéciale : -10% avec le code promo AURA2026 sur tout le catalogue !",
};
export const DEFAULT_ACADEMY: SystemConfig["academy"] = {
  certificateSignerName: "Dr. Amadou Ba",
  certificateSignerRole: "Directeur Pédagogique & Technologies — SEN AURA TECH",
  certificateOrgName: "SEN AURA TECH ACADEMY",
  autoIssueCertificatesOn100Percent: true,
  allowFreePreview: true,
  passingScorePercent: 80,
  bootcamps: {
    title: "Bootcamps intensifs",
    subtitle: "12 à 16 semaines d'immersion, avec des projets d'entreprises sénégalaises et un accès direct aux recruteurs.",
    perks: ["Projets réels d'entreprises", "Mentorat quotidien", "Demo Day avec des recruteurs"],
    items: [],
  },
};
export const DEFAULT_SECURITY: SystemConfig["security"] = {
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
};
export const DEFAULT_NOTIFICATIONS: SystemConfig["notifications"] = {
  notifyAdminOnQuote: true,
  notifyAdminOnOrder: true,
  notifyAdminOnAmbassador: true,
  notifyAdminOnCv: true,
  adminNotificationEmail: "senauratech@gmail.com",
  sendCustomerSmsConfirmation: true,
  sendCustomerEmailInvoice: true,
  highValueAlertThresholdFCFA: 500000,
};
export const DEFAULT_DONATIONS: SystemConfig["donations"] = {
  title: "Soutenir nos projets",
  description: "Chaque contribution aide à faire avancer des projets utiles pour nos communautés.",
  useOfFunds:
    "Les dons sont affectés aux projets sélectionnés. Les montants reçus et leur avancement sont présentés de façon transparente.",
  goalFCFA: 0,
};
export const DEFAULT_ADMIN_DOCUMENTS: SystemConfig["adminDocuments"] = {
  folders: [
    { id: "01-strategie-financement", name: "01 - Stratégie & Financement" },
    { id: "02-fiches-profils", name: "02 - Fiches Profils" },
    { id: "03-contrats-preremplis", name: "03 - Contrats Pré-remplis" },
    { id: "04-fiches-projets-acomptes", name: "04 - Fiches Projets & Acomptes" },
  ],
  items: [],
};
