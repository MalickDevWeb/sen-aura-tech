/** Contrat API — Recrutement : formes renvoyées (DTO de api/contracts/v1/contenu.yaml, champ pour champ). */
import type { CvPurpose, CvStatus, OfferStatus, OfferType, WorkMode } from "@/domains/contenu";

/** OffreRecrutementDto — lecture de l'équipe (contenu.recrutement). */
export interface RecruitmentOfferDTO {
  /** OFR-AAAA-NNNN */
  id: string;
  title: string;
  type?: OfferType;
  location?: string;
  workMode?: WorkMode;
  description: string;
  profile?: string;
  /** Dernier jour de dépôt (AAAA-MM-JJ, inclus) ; absent = sans limite. */
  deadline?: string;
  /** Photo facultative de l'offre. */
  imageUrl?: string;
  /** E-mail de candidature externe ; absent = candidature interne. */
  applicationEmail?: string;
  status: OfferStatus;
  applicationsCount: number;
  publishedAt?: string;
  createdAt: string;
  updatedAt?: string;
}

/** OffreRecrutementPubliqueDto — ce que voit le public (sans statut, compteur ni dates internes). */
export type PublicOfferDTO = Omit<RecruitmentOfferDTO, "status" | "applicationsCount" | "createdAt" | "updatedAt">;

/** CandidatureCvDto — lecture de l'équipe (contenu.talents) ; jamais renvoyée au public. */
export interface CvSubmissionDTO {
  /** CV-… */
  id: string;
  userId?: string;
  purpose: CvPurpose;
  offerId?: string;
  /** Titre de l'offre recopié au dépôt. */
  offerTitle?: string;
  fullName: string;
  email: string;
  phone: string;
  speciality: string;
  experienceLevel: string;
  linkedinUrl?: string;
  bioSkills?: string;
  cvUrl?: string;
  cvFileName?: string;
  status: CvStatus;
  internalNote?: string;
  decidedAt?: string;
  createdAt: string;
  updatedAt?: string;
}

/** Réponse de GET /api/v1/contenu/admin/candidatures-cv. */
export interface CvSubmissionPageDTO {
  submissions: CvSubmissionDTO[];
  total: number;
  page: number;
  pageSize: number;
}

/** Filtres de la liste des candidatures (paramètres d'URL du contrat). */
export interface CvSubmissionFilters {
  q?: string;
  purpose?: CvPurpose;
  status?: CvStatus;
  offerId?: string;
  page?: number;
}
