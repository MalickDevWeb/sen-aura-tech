/** Contrat API, espaces client et prestataire : formes des réponses (DTO) et limites. */
import type { CourseDTO, OrderDTO, ProfessionalDTO, ServiceOfferDTO, TicketDTO } from "../../types";
import { amountFCFA, z } from "@/shared/validation";
import type { OrderCancellationFields } from "../shop/commerce-v1";

/* ================================================================== */
/* Types du domaine                                                    */
/* ================================================================== */

/** Commande telle que vue par le client (statut logistique, annulation et droit d'annuler en plus du paiement). */
export type ClientOrderDTO = OrderDTO &
  OrderCancellationFields & {
    status?: "EN_ATTENTE" | "EN_PREPARATION" | "EXPEDIEE" | "LIVREE" | "ANNULEE";
  };

/** Formation suivie par le client : fiche formation + son inscription. */
export type ClientCourseDTO = CourseDTO & {
  enrollmentId: string;
  progressPercent: number;
  certificateId?: string;
  enrolledAt: string;
  description?: string;
};

/** Ticket de support du client (champs optionnels renvoyés par l'API devis/support). */
export type ClientTicketDTO = TicketDTO & {
  category?: string;
  description?: string;
  userPhone?: string;
  /** Demandeur supprimé (compte anonymisé) : ticket clos. */
  anonymizedAt?: string;
};

export interface ClientStatsDTO {
  quotes: number;
  /** Propositions chiffrées en attente de la décision du client. */
  quotesAwaitingDecision: number;
  orders: number;
  /** Commandes non livrées et non annulées. */
  ordersInProgress: number;
  /** Total des commandes payées (paymentStatus SUCCES), en FCFA. */
  totalPaidFCFA: number;
  bookings: number;
  /** Réservations confirmées ou en cours. */
  upcomingBookings: number;
  courses: number;
  certificates: number;
  openTickets: number;
}

/** Statut d'une mission tel que vu par le prestataire (étapes terrain détaillées). */
export type ProMissionStatus =
  "DISPONIBLE" | "ACCEPTEE" | "EN_ROUTE" | "SUR_SITE" | "TRAVAUX_EN_COURS" | "TERMINEE" | "ANNULEE";
/** Étapes que le prestataire assigné peut déclarer (dans cet ordre). */
export type ProMissionStep = "EN_ROUTE" | "SUR_SITE" | "TRAVAUX_EN_COURS" | "TERMINEE";

export interface ProMissionDTO {
  id: string;
  title: string;
  description: string;
  clientName: string;
  /** Masqué (chaîne vide) tant que la mission n'est pas acceptée par CE prestataire. */
  clientPhone: string;
  /** Adresse + région. */
  location: string;
  region: string;
  /** Spécialité demandée (ex. « Électricité »). */
  pole: string;
  rewardFCFA: number;
  scheduledDate: string;
  status: ProMissionStatus;
  /** Vrai si la demande est adressée nominativement à ce prestataire (réservation directe). */
  isDirect: boolean;
  /** Nom du prestataire assigné (vide pour une mission ouverte). */
  assignedPro?: string;
  acceptedAt?: string;
  completedAt?: string;
  technicianReport?: string;
  completionPhoto?: string;
  createdAt: string;
}

/** Fiche prestataire du compte connecté (fiche Marketplace + réglages). */
export type ProProfileDTO = ProfessionalDTO & {
  userId: string;
  /** Villes / quartiers d'intervention. */
  coverageAreas: string[];
  /** Disponible pour de nouvelles demandes (interrupteur En ligne / Indisponible). */
  isOnline: boolean;
  /** Statut du profil Prestataire du compte. */
  profileStatus: "ACTIVE" | "PENDING";
  /** false tant que le prestataire n'a jamais enregistré sa fiche. */
  exists: boolean;
};

/** Champs que le prestataire peut modifier (POST/PUT /api/pro/profile). Tous facultatifs en PUT. */
export interface ProProfileUpdateDTO {
  fullName?: string;
  category?: ProfessionalDTO["category"];
  region?: string;
  /** 9 chiffres (avec ou sans +221). */
  phone?: string;
  avatar?: string;
  hourlyRateFCFA?: number;
  serviceOffers?: ServiceOfferDTO[];
  skills?: string[];
  bio?: string;
  coverageAreas?: string[];
  /** Alias : `available`. */
  isOnline?: boolean;
  available?: boolean;
}

export interface ProStatsDTO {
  isOnline: boolean;
  availableMissions: number;
  activeMissions: number;
  completedMissions: number;
  totalEarnedFCFA: number;
  availableBalanceFCFA: number;
  rating: number;
  reviewsCount: number;
  verified: boolean;
  portfolioCount: number;
}

export type ProPayoutMethod = "WAVE" | "ORANGE_MONEY" | "FREE_MONEY";

export interface ProPayoutDTO {
  id: string;
  /** Référence affichée au prestataire (= id). */
  transactionRef: string;
  amountFCFA: number;
  paymentMethod: ProPayoutMethod | "VIREMENT";
  phone: string;
  status: "EN_ATTENTE" | "PAYE" | "REJETE";
  requestedAt: string;
  processedAt?: string;
}

export interface ProEarningsDTO {
  /** Somme des rémunérations des missions TERMINEE du prestataire. */
  totalEarnedFCFA: number;
  /** Retraits demandés ou payés (hors rejetés). */
  paidOutFCFA: number;
  /** Dont retraits encore en attente de traitement. */
  pendingPayoutFCFA: number;
  /** totalEarned − paidOut (jamais négatif) : plafond d'une demande de retrait. */
  availableBalanceFCFA: number;
}

export interface PortfolioItemDTO {
  id: string;
  proUserId: string;
  proName: string;
  title: string;
  description: string;
  /** Spécialité affichée (ex. « Installation Solaire & Onduleurs »). */
  specialty: string;
  category: string;
  location: string;
  estimatedCostFCFA?: number;
  executionTime?: string;
  guaranteePeriod?: string;
  mainMediaUrl: string;
  mainMediaType: "image" | "video";
  /** 0 à 3 photos (URL renvoyées par POST /api/upload). */
  galleryImages: string[];
  /** false = masquée du profil public. */
  isActive: boolean;
  completedAt?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface PortfolioInputDTO {
  title: string;
  description?: string;
  specialty?: string;
  location: string;
  estimatedCostFCFA?: number;
  executionTime?: string;
  guaranteePeriod?: string;
  mainMediaUrl: string;
  mainMediaType?: "image" | "video";
  galleryImages?: string[];
  isActive?: boolean;
}

/** Limites appliquées par l'API (vérifiées aussi par l'écran). */
export const WORKSPACE_LIMITS = {
  minPayoutFCFA: 5000,
  maxPayoutFCFA: 5_000_000,
  maxPortfolioItems: 30,
  maxGalleryImages: 3,
  maxServiceOffers: 10,
  maxServiceOfferPhotos: 5,
  minHourlyRateFCFA: 500,
  maxHourlyRateFCFA: 1_000_000,
  maxSkills: 20,
  maxCoverageAreas: 30,
} as const;

export const SERVICE_PRICING_MODES = ["HOURLY", "FIXED", "FROM", "QUOTE"] as const;

/* ================================================================== */
/* Schémas de validation (formulaires ET backend, mêmes règles)        */
/* ================================================================== */

/** Spécialités acceptées pour une fiche prestataire (= ProfessionalDTO["category"]). */
export const PRO_CATEGORIES = [
  "Réseau & Fibre",
  "Vidéosurveillance",
  "Électricité",
  "Développement Software",
  "Plomberie",
  "Climatisation",
  "Mécanique Auto",
  "Comptabilité",
  "Droit / Juridique",
  "Architecture",
] as const;

export const PRO_PAYOUT_METHODS = ["WAVE", "ORANGE_MONEY", "FREE_MONEY"] as const;
export const PRO_MISSION_STEPS = ["EN_ROUTE", "SUR_SITE", "TRAVAUX_EN_COURS", "TERMINEE"] as const;

/** Catégories proposées pour un ticket créé depuis l'espace client (champ `category` de ticketCreateSchema, domaine support). */
export const CLIENT_TICKET_CATEGORIES = [
  "Devis & projets",
  "Commande & livraison",
  "Intervention d'un technicien",
  "Formation Academy",
  "Facturation & paiement",
  "Compte & sécurité",
  "Autre demande",
] as const;

/**
 * URL d'un média déjà téléversé (POST /api/upload) : https://, chemin du site (/images/…), blob:
 * ou data:image|video;base64 (petits fichiers). Tout autre schéma (javascript:, http:…) est refusé.
 */
const MEDIA_URL =
  /^(https:\/\/[^\s<>"']+|\/(?!\/)[^\s<>"']*|blob:[^\s<>"']+|data:(image|video)\/[\w.+-]+;base64,[A-Za-z0-9+/=]+)$/;
export const mediaUrl = (label = "Le média") =>
  z
    .string({ message: `${label} est obligatoire.` })
    .trim()
    .min(1, `${label} est obligatoire.`)
    .max(1_500_000, `${label} : fichier trop volumineux.`)
    .refine((v) => MEDIA_URL.test(v), `${label} n'est pas valide : téléversez le fichier depuis ce formulaire.`);

/** "" (champ vide d'un formulaire) → undefined. */
export const emptyToUndefined = <T extends z.ZodTypeAny>(schema: T) =>
  z.union([z.literal("").transform(() => undefined), schema]).optional();
