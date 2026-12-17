/**
 * Mappeurs du recrutement : offres (équipe et public) et candidatures reçues.
 * Contrat : contract/domains/recrutement.ts (api/contracts/v1/contenu.yaml).
 */
import { CV_PURPOSES, CV_STATUSES, OFFER_STATUSES, OFFER_TYPES, WORK_MODES } from "@/domains/contenu";
import type { CvSubmissionDTO, PublicOfferDTO, RecruitmentOfferDTO } from "../contract/domains/recrutement";
import { f, mapper, shape } from "./core";

const publicFields = {
  id: f.str(),
  title: f.str(),
  type: f.optOneOf(OFFER_TYPES),
  location: f.optStr(),
  workMode: f.optOneOf(WORK_MODES),
  description: f.str(),
  profile: f.optStr(),
  deadline: f.optStr(),
  imageUrl: f.optStr(),
  applicationEmail: f.optStr(),
  publishedAt: f.optDate(),
};

export const toPublicOffer = mapper<PublicOfferDTO>(publicFields);

export const toRecruitmentOffer = mapper<RecruitmentOfferDTO>({
  ...publicFields,
  /** Statut illisible → BROUILLON (jamais une fausse publication). */
  status: f.oneOf(OFFER_STATUSES, "BROUILLON"),
  applicationsCount: f.num(),
  createdAt: f.date(),
  updatedAt: f.optDate(),
});

export const toCvSubmission = mapper<CvSubmissionDTO>({
  id: f.str(),
  userId: f.optStr(),
  purpose: f.oneOf(CV_PURPOSES, "CANDIDATURE_SPONTANEE"),
  offerId: f.optStr(),
  offerTitle: f.optStr(),
  fullName: f.str(),
  email: f.str(),
  phone: f.str(),
  speciality: f.str(),
  experienceLevel: f.str(),
  linkedinUrl: f.optStr(),
  bioSkills: f.optStr(),
  cvUrl: f.optStr(),
  cvFileName: f.optStr(),
  /** Statut illisible → NOUVELLE (jamais une fausse décision). */
  status: f.oneOf(CV_STATUSES, "NOUVELLE"),
  internalNote: f.optStr(),
  decidedAt: f.optDate(),
  createdAt: f.date(),
  updatedAt: f.optDate(),
});

export const toPublicOffers = shape({ offers: f.list(toPublicOffer) });
export const toRecruitmentOffers = shape({ offers: f.list(toRecruitmentOffer) });
export const toOneOffer = shape({ offer: f.obj(toRecruitmentOffer) });
export const toCvSubmissionPage = shape({
  submissions: f.list(toCvSubmission),
  total: f.num(),
  page: f.num(1),
  pageSize: f.num(20),
});
export const toOneCvSubmission = shape({ submission: f.obj(toCvSubmission) });
/** Fiche complète : + lien signé (10 min) pour ouvrir le CV — le lien public du PDF est refusé par le stockage. */
export const toCvSubmissionDetail = shape({ submission: f.obj(toCvSubmission), cvDownloadUrl: f.optStr() });
