/**
 * Base de données du faux serveur : collections JSON persistées dans le localStorage
 * sous une clé versionnée. Changer `MOCK_DB_VERSION` (ex. après une évolution du jeu de données)
 * force un nouveau peuplement chez tous les testeurs.
 */
import type {
  AmbassadorApplicationDTO,
  AmbassadorCommissionDTO,
  AmbassadorPayoutDTO,
  AmbassadorProspectDTO,
  BookingDTO,
  CourseDTO,
  OrderDTO,
  ProAccountStatus,
  ProfileRowDTO,
  ProfileSubscriptionRowDTO,
  ProductDTO,
  ProfessionalDTO,
  QuoteRequestDTO,
  TicketDTO,
  UserRole,
} from "../../contract/types";
import type { VendorShopProfileDTO } from "../../contract/domains/shop.types";
import type { TrainerPayoutDTO } from "../../contract/domains/academy";
import type { MockTeamState } from "./handlers/equipe/state";
import { buildSeed } from "./seed";

export const MOCK_DB_VERSION = 8;
const DB_KEY = `sat_mock_db_v${MOCK_DB_VERSION}`;

/* ------------------------------------------------------------------ */
/* Formes stockées (proches de ce que renverra le backend Rust)        */
/* ------------------------------------------------------------------ */

export interface MockUser {
  id: string;
  /** Format affiché : "+221 77 100 00 01" */
  phone: string;
  /** 9 chiffres sans indicatif : "771000001" */
  cleanPhone: string;
  email: string;
  fullName: string;
  role: UserRole;
  region: string;
  /** Empreinte du PIN (jamais le PIN en clair). */
  pinHash: string;
  status: "ACTIVE" | "SUSPENDED";
  proStatus?: ProAccountStatus;
  proApproved?: boolean;
  trialExpiresAt?: string;
  proFreeTrialActive?: boolean;
  failedAttempts: number;
  lockedUntil: number | null;
  /**
   * Version des sessions du compte (copiée dans chaque session ouverte) : changement ou réinitialisation du PIN,
   * suspension, suppression et changement de rôle l'incrémentent, ce qui ferme les sessions existantes.
   */
  sessionVersion: number;
  /** Compte de démonstration (listé dans API_CONTRACT.md). */
  isTestAccount?: boolean;
  createdAt: string;
  lastLoginAt?: string;
  /** Compte supprimé = anonymisé (identite.yaml) : la ligne reste, plus aucune connexion. */
  anonymizedAt?: string;
}

/** Profil métier et abonnements : stockés sous leur forme « fil » (GET /api/profiles). */
export type MockSubscriptionRow = ProfileSubscriptionRowDTO;
export type MockProfileRow = ProfileRowDTO;

export type MockProduct = ProductDTO & {
  ownerId: string;
  status: "PUBLIE" | "BROUILLON" | "SUSPENDU";
  rating?: number;
};
export type MockCourse = CourseDTO & {
  ownerId: string;
  /** Alias attendus par certains écrans (forme du backend actuel). */
  instructor: string;
  duration: string;
  studentsCount: number;
  description: string;
  status: "PUBLIE" | "BROUILLON";
  /** Formation « supprimée » alors qu'elle avait des inscrits : archivée (hors catalogue et listes). */
  archivedAt?: string;
  coverImage?: string;
  videoUrl?: string;
  mainMediaUrl?: string;
  attachmentImages?: string[];
  curriculum?: string[];
  createdAt?: string;
  updatedAt?: string;
};
export type MockProvider = ProfessionalDTO & {
  userId?: string;
  name: string;
  location: string;
  coverageAreas?: string[];
  isOnline?: boolean;
  updatedAt?: string;
};
export type MockOrder = OrderDTO & {
  vendorIds: string[];
  status: "EN_ATTENTE" | "EN_PREPARATION" | "EXPEDIEE" | "LIVREE" | "ANNULEE";
};

export interface MockMission {
  id: string;
  /** null = mission ouverte, visible par les prestataires de la catégorie. */
  proId: string | null;
  proUserId: string | null;
  category: string;
  clientId: string;
  clientName: string;
  clientPhone: string;
  title: string;
  description: string;
  region: string;
  address: string;
  budgetFCFA: number;
  status: "NOUVELLE" | "ACCEPTEE" | "EN_COURS" | "TERMINEE" | "ANNULEE";
  scheduledAt: string;
  createdAt: string;
  /** Étape terrain quand status = EN_COURS. */
  step?: "EN_ROUTE" | "SUR_SITE" | "TRAVAUX_EN_COURS";
  acceptedAt?: string;
  completedAt?: string;
  technicianReport?: string;
  completionPhoto?: string;
  /** Devis accepté d'où vient la mission (publiée par l'admin). */
  devisId?: string;
  /** Montant à encaisser auprès du client à la fin (0 = rien ; toujours 0 pour une mission issue d'un devis). */
  clientPriceFCFA?: number;
  cancelledAt?: string;
  cancelReason?: string;
  /** ANNULEE après le départ du prestataire (interruption par l'admin). */
  interrupted?: boolean;
}

export interface MockEnrollment {
  id: string;
  /** null = apprenant sans compte de démonstration. */
  userId: string | null;
  studentName: string;
  courseId: string;
  progressPercent: number;
  certificateId?: string;
  createdAt: string;
  /** GRATUIT = formation gratuite ; EN_ATTENTE → PAYE uniquement par l'admin. */
  paymentStatus?: "EN_ATTENTE" | "PAYE" | "GRATUIT";
  certificateIssuedAt?: string;
  certificateMention?: string;
  certificateIssuedBy?: string;
  /** Part formateur (%) figée à l'inscription (version du barème Academy alors en vigueur). */
  trainerPercent?: number;
}

export interface MockPartner {
  id: string;
  userId?: string;
  companyName: string;
  contactName: string;
  phone: string;
  email: string;
  sector: string;
  city: string;
  partnershipType: string;
  status: "EN_ATTENTE" | "VALIDE" | "REFUSE" | "SUSPENDU";
  validatedAt?: string;
  /** Compte supprimé : contact effacé, fiche gardée (projets et argent). */
  anonymizedAt?: string;
  createdAt: string;
}

export interface MockPortfolioItem {
  id: string;
  proUserId: string;
  title: string;
  description: string;
  category: string;
  mainMediaUrl: string;
  mainMediaType: "image" | "video";
  galleryImages: string[];
  completedAt: string;
  createdAt: string;
  specialty?: string;
  location?: string;
  estimatedCostFCFA?: number;
  executionTime?: string;
  guaranteePeriod?: string;
  isActive?: boolean;
  updatedAt?: string;
}

export interface MockProPayout {
  id: string;
  proUserId: string;
  amountFCFA: number;
  method: "WAVE" | "ORANGE_MONEY" | "FREE_MONEY" | "VIREMENT";
  phone: string;
  status: "EN_ATTENTE" | "PAYE" | "REJETE";
  requestedAt: string;
  processedAt?: string;
}

export interface MockPartnerProject {
  id: string;
  partnerId: string;
  title: string;
  clientName: string;
  amountFCFA: number;
  commissionFCFA: number;
  status: "EN_COURS" | "LIVRE" | "PAYE" | "ANNULE";
  /** Devis d'origine (projet créé à l'acceptation d'un devis apporté par le partenaire). */
  devisId?: string;
  cancelledAt?: string;
  createdAt: string;
}

export interface MockAuditEntry {
  id: string;
  at: string;
  actorId: string;
  action: string;
  targetId?: string;
  details?: string;
  /** Action d'un membre de l'équipe : nom du rôle au titre duquel elle a été faite. */
  teamRole?: string;
}

export interface MockDbData {
  version: number;
  seededAt: string;
  users: MockUser[];
  profiles: MockProfileRow[];
  products: MockProduct[];
  courses: MockCourse[];
  enrollments: MockEnrollment[];
  providers: MockProvider[];
  missions: MockMission[];
  bookings: BookingDTO[];
  quotes: QuoteRequestDTO[];
  orders: MockOrder[];
  tickets: TicketDTO[];
  ambassadorApplications: (AmbassadorApplicationDTO & { userId?: string })[];
  prospects: AmbassadorProspectDTO[];
  commissions: AmbassadorCommissionDTO[];
  payouts: AmbassadorPayoutDTO[];
  partners: MockPartner[];
  partnerProjects: MockPartnerProject[];
  portfolio: MockPortfolioItem[];
  proPayouts: MockProPayout[];
  /** Fiches boutique des vendeurs (créée au premier accès par le handler shop). */
  vendorShops?: VendorShopProfileDTO[];
  /** Demandes de retrait des formateurs (handler academy ; traitées par l'admin). */
  trainerPayouts?: TrainerPayoutDTO[];
  academySeedVersion?: number;
  /** Configuration globale du site (`null` = valeurs par défaut du frontend). */
  config: { site: Record<string, any> | null; updatedAt: string | null };
  auditLog: MockAuditEntry[];
  /** Équipe : rôles sur mesure et délégations (créée au premier accès, voir handlers/equipe/state.ts). */
  team?: MockTeamState;
}

/* ------------------------------------------------------------------ */
/* Accès                                                               */
/* ------------------------------------------------------------------ */

let cache: MockDbData | null = null;

function canUseStorage(): boolean {
  try {
    return typeof window !== "undefined" && !!window.localStorage;
  } catch {
    return false;
  }
}

/** Base courante (chargée du localStorage, ou peuplée au premier accès). */
export function db(): MockDbData {
  if (cache) return cache;
  if (canUseStorage()) {
    try {
      const raw = window.localStorage.getItem(DB_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as MockDbData;
        if (parsed?.version === MOCK_DB_VERSION) {
          cache = parsed;
          return cache;
        }
      }
    } catch {
      // données illisibles : on repeuple
    }
  }
  cache = buildSeed();
  commit();
  return cache;
}

/** Enregistre la base (à appeler après chaque écriture). */
export function commit(): void {
  if (!cache || !canUseStorage()) return;
  try {
    window.localStorage.setItem(DB_KEY, JSON.stringify(cache));
  } catch (err) {
    // Quota dépassé (ex. médias volumineux) : la donnée reste en mémoire jusqu'au rechargement.
    console.warn("[mode démo] Impossible d'enregistrer les données simulées :", err);
  }
}

/** Remet les données de démonstration à zéro (comptes TEST, catalogue, config…). */
export function resetMockDb(): MockDbData {
  cache = buildSeed();
  commit();
  return cache;
}

/** Identifiant lisible et unique : `PREFIX-xxxxxx`. */
export function newId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `${prefix}-${Date.now().toString(36).toUpperCase().slice(-4)}${rand}`;
}

/** Empreinte du PIN (simulation : non cryptographique, mais jamais le PIN en clair). */
export function hashPin(pin: string): string {
  let h = 0x811c9dc5;
  const input = `SEN-AURA-MOCK-${pin}`;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return `fnv1a:${h.toString(16).padStart(8, "0")}`;
}

/** 9 derniers chiffres d'un numéro sénégalais. */
export function cleanPhone(phone: string): string {
  const digits = String(phone || "").replace(/\D/g, "");
  return digits.length > 9 && digits.startsWith("221") ? digits.slice(3) : digits.slice(-9);
}

/** "771000001" → "+221 77 100 00 01" */
export function formatPhone(clean: string): string {
  const d = cleanPhone(clean);
  return d.length === 9 ? `+221 ${d.slice(0, 2)} ${d.slice(2, 5)} ${d.slice(5, 7)} ${d.slice(7, 9)}` : `+221 ${d}`;
}

export function audit(actorId: string, action: string, targetId?: string, details?: string): void {
  db().auditLog.unshift({ id: newId("AUD"), at: new Date().toISOString(), actorId, action, targetId, details });
  if (db().auditLog.length > 500) db().auditLog.length = 500;
}
