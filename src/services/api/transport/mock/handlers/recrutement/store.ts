/**
 * Faux serveur — Recrutement : collection des offres (ajoutée à la base à la volée, comme `domainA`), données de
 * démo (offres et candidatures de chaque objet) et formes renvoyées, champ pour champ du contrat
 * (api/contracts/v1/contenu.yaml : OffreRecrutementDto, OffreRecrutementPubliqueDto, CandidatureCvDto).
 */
import type { CvPurpose, CvStatus } from "@/domains/contenu";
import type { CvSubmissionDTO, PublicOfferDTO, RecruitmentOfferDTO } from "../../../../contract/domains/recrutement";
import { commit, type MockDbData } from "../../db";
import { daysAgo, domainA, year, type CvSubmission, type DomainA } from "../quotes/shared";
import { DEMO_CANDIDATES, DEMO_OFFERS } from "./demo";

/** Offre stockée : le compteur de candidatures est calculé à la lecture. */
export type OfferRow = Omit<RecruitmentOfferDTO, "applicationsCount"> & { createdBy: string };

/** Candidature stockée : les dépôts antérieurs au recrutement n'ont ni objet ni statut (→ valeurs par défaut). */
export type CvRow = CvSubmission & {
  purpose?: CvPurpose;
  offerId?: string;
  offerTitle?: string;
  status?: CvStatus;
  internalNote?: string;
  decidedAt?: string;
  decidedBy?: string;
};

export type RecruitmentDb = MockDbData & DomainA & { recruitmentOffers: OfferRow[] };

/** Ajoute (une seule fois) les offres de démo et des candidatures de chaque objet. */
export function recruitment(d: MockDbData): RecruitmentDb {
  const x = domainA(d) as RecruitmentDb;
  if (!x.recruitmentOffers) {
    const y = year();
    x.recruitmentOffers = DEMO_OFFERS.map(({ ageDays, deadlineInDays, ...o }, i) => ({
      ...o,
      id: `OFR-${y}-${String(i + 1).padStart(4, "0")}`,
      deadline: deadlineInDays === undefined ? undefined : daysAgo(-deadlineInDays).slice(0, 10),
      createdAt: daysAgo(ageDays),
      publishedAt: o.status === "PUBLIEE" ? daysAgo(ageDays - 1) : undefined,
      createdBy: "usr-test-admin",
    }));
    for (const { ageDays, offerIndex, ...c } of DEMO_CANDIDATES) {
      const offer = offerIndex === undefined ? undefined : x.recruitmentOffers[offerIndex];
      if (x.cvSubmissions.some((row) => row.id === c.id)) continue;
      x.cvSubmissions.push({
        ...c,
        offerId: offer?.id,
        offerTitle: offer?.title,
        createdAt: daysAgo(ageDays),
        decidedAt: c.status && c.status !== "NOUVELLE" ? daysAgo(ageDays - 1) : undefined,
      } as CvRow);
    }
    commit();
  }
  return x;
}

export const cvRows = (d: RecruitmentDb) => d.cvSubmissions as CvRow[];
export const purposeOf = (c: CvRow): CvPurpose => c.purpose ?? "CANDIDATURE_SPONTANEE";
export const statusOf = (c: CvRow): CvStatus => c.status ?? "NOUVELLE";

export function toPublicOfferDTO(o: OfferRow): PublicOfferDTO {
  const { id, title, type, location, workMode, description, profile, deadline, publishedAt } = o;
  return { id, title, type, location, workMode, description, profile, deadline, publishedAt };
}

export function toOfferDTO(d: RecruitmentDb, o: OfferRow): RecruitmentOfferDTO {
  return {
    ...toPublicOfferDTO(o),
    status: o.status,
    applicationsCount: cvRows(d).filter((c) => c.offerId === o.id).length,
    createdAt: o.createdAt,
    updatedAt: o.updatedAt,
  };
}

export function toCvDTO(c: CvRow): CvSubmissionDTO {
  return {
    id: c.id,
    userId: c.userId,
    purpose: purposeOf(c),
    offerId: c.offerId,
    offerTitle: c.offerTitle,
    fullName: c.fullName,
    email: c.email,
    phone: c.phone,
    speciality: c.speciality,
    experienceLevel: c.experienceLevel,
    linkedinUrl: c.linkedinUrl,
    bioSkills: c.bioSkills,
    cvUrl: c.cvUrl,
    cvFileName: c.cvFileName,
    status: statusOf(c),
    internalNote: c.internalNote,
    decidedAt: c.decidedAt,
    createdAt: c.createdAt,
    updatedAt: c.updatedAt,
  };
}
