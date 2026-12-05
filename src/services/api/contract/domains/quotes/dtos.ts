/** Contrat API, domaine a : formes des réponses (DTO). */
import type { PoleType, QuoteRequestDTO, TicketDTO } from "../../types";
import { amountFCFA, email } from "@/shared/validation";
import { PARTNER_STATUSES, PAYOUT_METHODS } from "./schemas";

/* ================================================================== */
/* Types de réponse du domaine                                          */
/* ================================================================== */

export interface QuoteDTO extends QuoteRequestDTO {
  projectType?: string;
  /** Matricule de l'ambassadeur parrain (validé et actif au moment de la demande). */
  referrerCode?: string;
  referrerName?: string;
  decidedAt?: string;
  updatedAt?: string;
}

export type SupportTicketDTO = TicketDTO & {
  category?: string;
  userPhone?: string;
  updatedAt?: string;
  /** Demandeur supprimé (compte anonymisé) : ticket clos, plus aucune réponse ni changement de statut. */
  anonymizedAt?: string;
};

export interface PartnerDTO {
  id: string;
  userId?: string;
  companyName: string;
  contactName: string;
  phone: string;
  email: string;
  sector: string;
  city: string;
  partnershipType: string;
  status: (typeof PARTNER_STATUSES)[number];
  motivation?: string;
  /** Date de validation (début du partenariat officiel) */
  validatedAt?: string;
  /** Compte supprimé : contact effacé, fiche gardée (projets et argent), plus aucun changement de statut. */
  anonymizedAt?: string;
  createdAt: string;
}

/** Fiche publique d'un partenaire vérifié : jamais de téléphone ni d'e-mail. */
export interface PartnerPublicCardDTO {
  partnerId: string;
  companyName: string;
  contactName: string;
  sector: string;
  city: string;
  partnershipType: string;
  /** Vrai seulement pour un partenaire VALIDE (SUSPENDU = carte non valable) */
  active: boolean;
  memberSince: string | null;
}

export interface PartnerProjectDTO {
  id: string;
  partnerId: string;
  title: string;
  clientName: string;
  amountFCFA: number;
  commissionFCFA: number;
  status: "EN_COURS" | "LIVRE" | "PAYE" | "ANNULE";
  createdAt: string;
}

export interface PartnerPayoutDTO {
  id: string;
  partnerId: string;
  amountFCFA: number;
  method: (typeof PAYOUT_METHODS)[number];
  phone: string;
  status: "EN_ATTENTE" | "PAYE" | "REJETE";
  requestedAt: string;
  processedAt?: string;
}

export interface PartnerStatsDTO {
  projectsCount: number;
  inProgressCount: number;
  deliveredCount: number;
  paidCount: number;
  totalBusinessFCFA: number;
  /** Commissions sur projets payés par le client (acquises). */
  earnedCommissionFCFA: number;
  /** Commissions sur projets livrés, en attente du paiement client. */
  pendingCommissionFCFA: number;
  /** Commissions des projets en cours (prévisionnel). */
  forecastCommissionFCFA: number;
  paidOutFCFA: number;
  requestedFCFA: number;
  /** Disponible au retrait = acquis − (versé + demandes en attente). */
  availableFCFA: number;
}

export interface InvoiceDocumentDTO {
  invoiceNumber: string;
  transactionRef: string;
  issueDate: string;
  paymentStatus: "PAYEE" | "EN_ATTENTE" | "ANNULEE";
  documentType?: string;
  sellerInfo: {
    companyName: string;
    tagline: string;
    address: string;
    phone: string;
    email: string;
    website: string;
    ninea: string;
    rccm: string;
  };
  clientInfo: { name: string; phone: string; email?: string; address?: string };
  items: { description: string; quantity?: number; unitPriceFCFA?: number; totalFCFA: number }[];
  subtotalFCFA: number;
  vatRate: number;
  vatFCFA: number;
  totalFCFA: number;
  totalEUR: number;
  totalUSD: number;
  paymentMethod: string;
  notes?: string;
  verificationUrl?: string;
}

export interface AiChatResponseDTO {
  response: string;
  /** true si le backend n'a pas de fournisseur d'IA configuré : réponse préparée, aucun modèle appelé. */
  demo?: boolean;
  /** Pôle recommandé pour pré-remplir la demande de devis. */
  suggestedPole?: PoleType;
  suggestedServiceTitle?: string;
}
