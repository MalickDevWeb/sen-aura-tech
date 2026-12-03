/** DTO du programme ambassadeur (candidatures, prospects, commissions, retraits). */
export interface AmbassadorApplicationDTO {
  id: string; // e.g. "SAT-AMB-0025" or "AMB-1092"
  ambassadorCode?: string; // e.g. "SAT-AMB-0025"
  fullName: string;
  email: string;
  phone: string;
  country: string;
  city: string;
  profession: string;
  experience?: string;
  skills?: string[];
  cvUrl?: string;
  linkedinUrl?: string;
  portfolioUrl?: string;
  githubUrl?: string;
  avatarUrl?: string;
  contactDomains?: string[]; // e.g. ["Entreprises", "Commerces", "Écoles", "ONG"]
  socialNetworks?: {
    tiktok?: string;
    instagram?: string;
    facebook?: string;
    linkedin?: string;
    youtube?: string;
    whatsapp?: string;
    [key: string]: string | undefined;
  };
  motivation?: string;
  commissionRatePercent?: number;
  tier?: "BRONZE" | "SILVER" | "GOLD" | "ELITE" | string;
  /** SUSPENDU = matricule désactivé (carte et QR code refusés à la vérification). */
  status: "EN_ATTENTE" | "VALIDE" | "REFUSE" | "COMPLEMENT_DEMANDE" | "SUSPENDU";
  feedbackNotes?: string;
  /** Date de validation (ambassadeur depuis…) ; absente tant que la candidature n'est pas validée. */
  validatedAt?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface AmbassadorProspectDTO {
  id: string; // e.g. "SAT-P-00852"
  ambassadorId: string;
  ambassadorName?: string;
  ambassadorCode?: string;
  companyName: string;
  contactName: string;
  phone: string;
  email?: string;
  sector?: string;
  city?: string;
  clientNeed?: string;
  estimatedBudgetFCFA: number;
  source?: string;
  notes?: string;
  status: "NOUVEAU" | "CONTACTE" | "PROPOSITION_ENVOYEE" | "NEGOCIATION" | "PROJET_SIGNE" | "PAYE" | "PERDU";
  createdAt: string;
  updatedAt?: string;
}

export interface AmbassadorCommissionDTO {
  id: string;
  ambassadorId: string;
  ambassadorName?: string;
  prospectId?: string;
  projectName?: string;
  clientName?: string;
  projectAmountFCFA: number;
  commissionRatePercent: number; // e.g. 10
  commissionAmountFCFA: number; // e.g. 100000
  status: "EN_ATTENTE_PAIEMENT_CLIENT" | "COMMISSION_VALIDEE" | "PAIEMENT_DEMANDE" | "PAYE" | "ANNULEE";
  payoutMethod?: "WAVE" | "ORANGE_MONEY" | "VIREMENT" | string;
  paymentMethod?: string;
  payoutPhone?: string;
  transactionRef?: string;
  createdAt: string;
  paidAt?: string;
}

export interface AmbassadorPayoutDTO {
  id: string;
  ambassadorId: string;
  ambassadorName: string;
  amountFCFA: number;
  payoutMethod: "WAVE" | "ORANGE_MONEY" | "FREE_MONEY" | "VIREMENT_BANCAIRE" | string;
  payoutPhone: string;
  status: "EN_ATTENTE" | "PAYE" | "REJETE";
  transactionRef?: string;
  notes?: string;
  requestedAt: string;
  processedAt?: string;
}
