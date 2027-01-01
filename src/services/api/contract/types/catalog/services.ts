/** DTO des pôles, services, devis, prestataires et réservations. */
export type PoleType =
  "SOLUTIONS_NUMERIQUES" | "INFRASTRUCTURES_TECHNIQUES" | "CONSEIL" | "ACADEMY" | "MARKETPLACE" | "BOUTIQUE";

export interface ServiceDTO {
  id: string;
  pole: PoleType;
  title: string;
  description: string;
  iconName: string;
  tags: string[];
  startingPriceFCFA?: number;
  popular?: boolean;
}

export interface QuoteItemDTO {
  description: string;
  quantity: number;
  unitPriceFCFA: number;
  totalFCFA: number;
}

export interface QuoteRequestDTO {
  id: string;
  userId: string;
  prospectId?: string;
  userName: string;
  userPhone: string;
  userEmail?: string;
  userRegion?: string;
  pole: PoleType;
  serviceTitle: string;
  projectType?: string;
  description: string;
  region: string;
  budgetFCFA?: number;
  options?: string[];
  timeframe?: string;
  items?: QuoteItemDTO[];
  proposalAmountFCFA?: number;
  adminNotes?: string;
  assignedExpertName?: string;
  assignedExpertPhone?: string;
  validUntil?: string;
  publishedAt?: string;
  clientDecision?: "ACCEPTED" | "REJECTED" | "PENDING";
  clientNotes?: string;
  /** ANNULE : devis accepté puis annulé par l'admin (motif dans cancelReason). */
  status: "EN_ATTENTE" | "EN_ETUDE" | "PROPOSITION_ENVOYEE" | "VALIDE" | "REFUSE" | "ANNULE";
  /** Règlement du devis (présent pour un devis VALIDE ou ANNULE). */
  paymentStatus?: "EN_ATTENTE" | "PAYE" | "PARTIELLEMENT_REMBOURSE" | "REMBOURSE";
  paidAt?: string;
  cancelledAt?: string;
  cancelReason?: string;
  /** Partenaire apporteur retenu (code PART-… et entreprise). */
  partnerCode?: string;
  partnerName?: string;
  /** Ambassadeur parrain retenu (matricule et nom). */
  referrerCode?: string;
  referrerName?: string;
  createdAt: string;
}

export interface ProfessionalDTO {
  id: string;
  fullName: string;
  category: string;
  region: string;
  phone: string;
  avatar: string;
  rating: number;
  reviewsCount: number;
  hourlyRateFCFA: number;
  serviceOffers?: ServiceOfferDTO[];
  verified: boolean;
  skills: string[];
  bio: string;
  completedJobs: number;
  available: boolean;
}

export interface ServiceOfferDTO {
  id: string;
  title: string;
  description: string;
  pricingMode: "HOURLY" | "FIXED" | "FROM" | "QUOTE";
  amountFCFA?: number;
  photos: string[];
  videos: string[];
  isActive: boolean;
  isArchived: boolean;
}

export interface BookingDTO {
  id: string;
  clientId: string;
  clientName: string;
  clientPhone: string;
  proId: string;
  proName: string;
  proCategory: string;
  date: string;
  time: string;
  region: string;
  address: string;
  description: string;
  estimatedFCFA: number;
  status: "EN_ATTENTE" | "CONFIRMEE" | "EN_COURS" | "TERMINEE" | "ANNULEE";
  createdAt: string;
}
