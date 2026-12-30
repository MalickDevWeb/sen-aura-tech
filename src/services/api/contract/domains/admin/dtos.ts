/** Contrat API, administration : formes des réponses (DTO) et libellés du journal d audit. */
import type { AccountDTO, ProfessionalDTO, ProfileRowDTO, UserRole } from "../../types";
import { email } from "@/shared/validation";
import { ADMIN } from "./endpoints";

/* ================================================================== */
/* Types du domaine                                                    */
/* ================================================================== */

export type AdminAccountStatus = "ACTIVE" | "SUSPENDED";

export type AdminTrashEntityType = "USER" | "PARTNER" | "PROSPECT" | "AMBASSADOR" | "PRODUCT" | "COURSE" | "QUOTE";

export interface AdminTrashItemDTO {
  id: string;
  entityType: AdminTrashEntityType;
  entityId: string;
  label: string;
  deletedBy: string;
  deletedAt: string;
}

/** Compte tel que listé par l'admin (jamais d'empreinte de PIN). */
export interface AdminUserDTO extends AccountDTO {
  status: AdminAccountStatus;
  /** Compte de test (marqué par le backend) : signalé « TEST » dans l'administration. */
  isTestAccount?: boolean;
  lastLoginAt?: string | null;
  /** Bloqué temporairement après trop d'échecs de PIN (ISO), sinon null. */
  lockedUntil?: string | null;
  /** Types de profils métier rattachés au compte, avec leur statut. */
  profiles: { type: ProfileRowDTO["profile_type"]; status: ProfileRowDTO["status"] }[];
  /** Compte rattaché à une fiche partenaire (Partenaire = CLIENT + fiche). */
  partnerCompany?: string | null;
  /** Compte supprimé = anonymisé (nom « Compte supprimé », sans téléphone ni e-mail) : plus aucune action possible. */
  anonymizedAt?: string;
}

/** Profil métier + coordonnées du titulaire (GET /api/admin/profiles). */
export interface AdminProfileDTO extends ProfileRowDTO {
  full_name: string | null;
  email: string | null;
  phone: string | null;
}

export interface SecuritySettingsDTO {
  maxAttempts: number;
  lockDurationMinutes: number;
  purgeCoursesEnabled: boolean;
}

export interface BlockedIpDTO {
  ipAddress: string;
  reason: string;
  attempts: number;
  status: "BLOCKED" | "WARNING";
  unlocksAt: string | null;
  createdAt: string;
}

export interface AuditEntryDTO {
  id: string;
  at: string;
  actorId: string;
  actorName: string | null;
  action: string;
  targetId?: string;
  targetName?: string | null;
  details?: string;
  /** Action d'un membre de l'équipe : nom du rôle au titre duquel il a agi (« au titre de »). */
  teamRole?: string;
}

/** Réponse de POST /api/admin/view-as/:userId (le cookie httpOnly `sat_consultation` est posé ; aucun jeton). */
export interface ViewAsSessionDTO {
  account: AccountDTO;
  activeProfile: UserRole;
  readOnly: true;
  impersonatedBy: string;
  expiresAt: string;
}

/** Réponse de POST /api/admin/view-as/stop : `sat_consultation` effacé, compte admin (sa session `sat_session` reprend). */
export interface ViewAsStopDTO {
  account: AccountDTO;
}

export type SpaceType = "CLIENT" | "PROFESSIONAL" | "VENDEUR" | "FORMATEUR" | "AMBASSADOR" | "PARTENAIRE";

export interface SpaceCandidateDTO {
  userId: string;
  fullName: string;
  phone: string;
  role: UserRole;
  isTestAccount: boolean;
  /** Profil métier en attente / suspendu : l'espace s'affichera avec son bandeau d'attente. */
  pending?: boolean;
  detail?: string | null;
}

/** Un type d'espace à parcourir, et les comptes qui permettent de l'ouvrir (le 1er = recommandé). */
export interface SpaceEntryDTO {
  type: SpaceType;
  label: string;
  description: string;
  candidates: SpaceCandidateDTO[];
}

/** Inscription Academy vue par l'admin (encaissement). */
export interface AdminEnrollmentDTO {
  id: string;
  courseId: string;
  courseTitle: string;
  trainerId: string | null;
  trainerName: string | null;
  userId: string | null;
  studentName: string;
  phone: string | null;
  amountFCFA: number;
  paymentStatus: "EN_ATTENTE" | "PAYE" | "GRATUIT";
  progressPercent: number;
  certificateId?: string;
  certificateRevoked: boolean;
  createdAt: string;
}

/** Demande de retrait d'un formateur vue par l'admin. */
export interface AdminTrainerPayoutDTO {
  id: string;
  trainerId: string;
  trainerName: string | null;
  amountFCFA: number;
  method: "WAVE" | "ORANGE_MONEY" | "VIREMENT";
  phone: string;
  status: "EN_ATTENTE" | "PAYE" | "REJETE";
  requestedAt: string;
  processedAt?: string;
  note?: string;
}

/* ================================================================== */
/* Schémas (formulaires ET backend)                                    */
/* ================================================================== */

export const ADMIN_ROLES = ["CLIENT", "PROFESSIONAL", "FORMATEUR", "VENDEUR", "AMBASSADOR", "ADMIN"] as const;
/** Libellés FR des actions du journal d'audit (affichage). */
export const AUDIT_ACTION_LABELS: Record<string, string> = {
  USER_REGISTERED: "Inscription",
  USER_CREATED_BY_ADMIN: "Compte créé par l'admin",
  USER_UPDATED_BY_ADMIN: "Compte modifié par l'admin",
  USER_ROLE_CHANGED: "Rôle modifié",
  USER_DELETED: "Compte supprimé",
  USER_STATUS_CHANGED: "Statut du compte modifié",
  CERTIFICATE_REVOKED: "Certificat Academy révoqué",
  PIN_UPDATED: "PIN modifié par l'utilisateur",
  PIN_RESET_BY_ADMIN: "PIN réinitialisé par l'admin",
  PROFILE_STATUS_CHANGED: "Statut d'un profil modifié",
  PROFILE_DELETED: "Profil supprimé",
  SECURITY_SETTINGS_UPDATED: "Réglages de sécurité modifiés",
  IP_UNBLOCKED: "Adresse IP débloquée",
  ORDER_STATUS_CHANGED: "Statut de commande modifié",
  PROVIDER_VERIFIED: "Prestataire certifié",
  PROVIDER_UNVERIFIED: "Certification retirée",
  VIEW_AS_START: "Consultation d'un espace (début)",
  VIEW_AS_STOP: "Consultation d'un espace (fin)",
  CONFIG_SAVED: "Configuration du site enregistrée",
  ENROLLMENT_PAID: "Inscription Academy encaissée",
  ENROLLMENT_REFUSED: "Inscription Academy refusée",
  TRAINER_PAYOUT_PAID: "Retrait formateur payé",
  TRAINER_PAYOUT_REJECTED: "Retrait formateur refusé",
  TRAINER_PAYOUT_REQUESTED: "Retrait formateur demandé",
  TRAINER_PROFILE_UPDATED: "Profil formateur modifié",
  CONFIG_UPDATED: "Configuration du site enregistrée",
  PROFILE_REQUESTED: "Profil métier demandé",
  VENDOR_PROFILE_SAVED: "Fiche boutique enregistrée",
  QUOTE_SUBMITTED: "Demande de devis reçue",
  QUOTE_PROPOSAL_PUBLISHED: "Proposition de devis publiée",
  QUOTE_DELETED: "Devis supprimé",
  TICKET_CREATED: "Ticket de support ouvert",
  TICKET_STATUS: "Statut d'un ticket modifié",
  ORDER_CREATED: "Commande passée",
  ORDER_STATUS: "Statut de commande modifié",
  ORDER_ADMIN_UPDATE: "Commande mise à jour par l'admin",
  INVOICE_GENERATED: "Facture générée",
  PRODUCT_CREATED: "Produit publié",
  PRODUCT_UPDATED: "Produit modifié",
  PRODUCT_DELETED: "Produit supprimé",
  COURSE_CREATED: "Formation créée",
  COURSE_UPDATED: "Formation modifiée",
  COURSE_DELETED: "Formation supprimée",
  COURSE_ENROLLED: "Inscription à une formation",
  ENROLLMENT_PROGRESS: "Progression d'un apprenant",
  CERTIFICATE_ISSUED: "Certificat délivré",
  BOOKING_CREATED: "Réservation d'un prestataire",
  PRO_BOOKING_STATUS: "Statut d'une réservation modifié",
  PRO_MISSION_ACCEPT: "Mission acceptée par un prestataire",
  PRO_MISSION_STATUS: "Étape d'une mission modifiée",
  PRO_PAYOUT_REQUEST: "Retrait prestataire demandé",
  PRO_PORTFOLIO_CREATE: "Réalisation ajoutée",
  PRO_PORTFOLIO_UPDATE: "Réalisation modifiée",
  PRO_PORTFOLIO_DELETE: "Réalisation supprimée",
  PRO_PROFILE_CREATE: "Profil prestataire créé",
  PRO_PROFILE_UPDATE: "Profil prestataire modifié",
  PRO_PROFILE_SYNC_ADMIN: "Profil prestataire mis à jour par l'admin",
  PARTNER_APPLIED: "Candidature partenaire",
  PARTNER_STATUS: "Statut d'un partenaire modifié",
  PARTNER_PAYOUT_REQUESTED: "Paiement partenaire demandé",
  "ambassador.apply": "Candidature ambassadeur",
  "ambassador.prospect.create": "Prospect déclaré",
  "ambassador.prospect.delete": "Prospect supprimé",
  "ambassador.prospect.status": "Étape d'un prospect modifiée",
  "ambassador.payout.request": "Retrait ambassadeur demandé",
  "ambassador.payout.paid": "Retrait ambassadeur versé",
  "ambassador.payout.rejected": "Retrait ambassadeur rejeté",
  "ambassador.application.valide": "Candidature ambassadeur validée",
  "ambassador.application.refuse": "Candidature ambassadeur refusée",
  "ambassador.application.complement_demande": "Complément demandé à un candidat ambassadeur",
  "ambassador.application.suspendu": "Ambassadeur suspendu",
  TEAM_ROLE_CREATED: "Rôle d'équipe créé",
  TEAM_ROLE_UPDATED: "Rôle d'équipe modifié",
  TEAM_ROLE_ARCHIVED: "Rôle d'équipe archivé",
  TEAM_DELEGATION_GRANTED: "Rôle attribué à un membre",
  TEAM_DELEGATION_UPDATED: "Délégation modifiée",
  TEAM_DELEGATION_SUSPENDED: "Délégation suspendue",
  TEAM_DELEGATION_RESUMED: "Délégation reprise",
  TEAM_DELEGATION_REVOKED: "Délégation retirée",
};

export type { ProfessionalDTO };
