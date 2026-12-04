/**
 * Domaine CONTENU — recrutement (futur contenu-service) : offres publiées par l'équipe et candidatures reçues.
 * Règles pures, partagées par la page « Rejoindre », l'administration et le faux serveur.
 * Référence : api/specs/contenu.yaml (OffreRecrutement, CandidatureCv) et api/contracts/v1/contenu.yaml.
 */
import { defineLifecycle } from "@/shared/domain";

/* ---------------- Valeurs fermées ---------------- */

export const OFFER_TYPES = ["EMPLOI", "STAGE", "FREELANCE", "BENEVOLAT"] as const;
export type OfferType = (typeof OFFER_TYPES)[number];
export const OFFER_TYPE_LABELS: Record<OfferType, string> = {
  EMPLOI: "Emploi",
  STAGE: "Stage",
  FREELANCE: "Freelance",
  BENEVOLAT: "Bénévolat",
};

export const WORK_MODES = ["SUR_SITE", "HYBRIDE", "TELETRAVAIL"] as const;
export type WorkMode = (typeof WORK_MODES)[number];
export const WORK_MODE_LABELS: Record<WorkMode, string> = {
  SUR_SITE: "Sur site",
  HYBRIDE: "Hybride",
  TELETRAVAIL: "Télétravail",
};

export const OFFER_STATUSES = ["BROUILLON", "PUBLIEE", "POURVUE", "FERMEE"] as const;
export type OfferStatus = (typeof OFFER_STATUSES)[number];
export const OFFER_STATUS_LABELS: Record<OfferStatus, string> = {
  BROUILLON: "Brouillon",
  PUBLIEE: "Publiée",
  POURVUE: "Pourvue",
  FERMEE: "Fermée",
};

export const CV_PURPOSES = ["CANDIDATURE_SPONTANEE", "OFFRE", "BENEVOLAT", "PARTICIPATION"] as const;
export type CvPurpose = (typeof CV_PURPOSES)[number];
export const CV_PURPOSE_LABELS: Record<CvPurpose, string> = {
  CANDIDATURE_SPONTANEE: "Candidature spontanée",
  OFFRE: "Réponse à une offre",
  BENEVOLAT: "Bénévolat",
  PARTICIPATION: "Participation à l'équipe",
};

export const CV_STATUSES = ["NOUVELLE", "EN_ETUDE", "ENTRETIEN", "RETENUE", "REFUSEE"] as const;
export type CvStatus = (typeof CV_STATUSES)[number];
export const CV_STATUS_LABELS: Record<CvStatus, string> = {
  NOUVELLE: "Nouvelle",
  EN_ETUDE: "En étude",
  ENTRETIEN: "Entretien",
  RETENUE: "Retenue",
  REFUSEE: "Refusée",
};
/** Statuts qu'une décision de l'équipe peut donner (jamais NOUVELLE). */
export const CV_DECISION_STATUSES = ["EN_ETUDE", "ENTRETIEN", "RETENUE", "REFUSEE"] as const;
/** Statuts qu'un changement de statut d'offre peut donner (jamais BROUILLON). */
export const OFFER_TARGET_STATUSES = ["PUBLIEE", "POURVUE", "FERMEE"] as const;
export type OfferTargetStatus = (typeof OFFER_TARGET_STATUSES)[number];

/** Taille d'une page de la liste des candidatures (contrat : pageSize = 20). */
export const CV_PAGE_SIZE = 20;

/* ---------------- Cycles ---------------- */

/**
 * BROUILLON → PUBLIEE | FERMEE ; PUBLIEE → POURVUE | FERMEE ; POURVUE → PUBLIEE | FERMEE ; FERMEE → PUBLIEE
 * (republication). Aucun état final : une offre n'est jamais supprimée.
 */
export const offerLifecycle = defineLifecycle<OfferStatus>({
  BROUILLON: ["PUBLIEE", "FERMEE"],
  PUBLIEE: ["POURVUE", "FERMEE"],
  POURVUE: ["PUBLIEE", "FERMEE"],
  FERMEE: ["PUBLIEE"],
});

/**
 * NOUVELLE → EN_ETUDE | ENTRETIEN | RETENUE | REFUSEE ; EN_ETUDE → ENTRETIEN | RETENUE | REFUSEE ;
 * ENTRETIEN → EN_ETUDE | RETENUE | REFUSEE ; RETENUE et REFUSEE → EN_ETUDE (réexamen) seulement.
 */
export const cvLifecycle = defineLifecycle<CvStatus>({
  NOUVELLE: ["EN_ETUDE", "ENTRETIEN", "RETENUE", "REFUSEE"],
  EN_ETUDE: ["ENTRETIEN", "RETENUE", "REFUSEE"],
  ENTRETIEN: ["EN_ETUDE", "RETENUE", "REFUSEE"],
  RETENUE: ["EN_ETUDE"],
  REFUSEE: ["EN_ETUDE"],
});

/* ---------------- Messages du contrat ---------------- */

export const RECRUITMENT_MSG = {
  offerNotFound: "Offre introuvable.",
  offerClosed: "Cette offre n'accepte plus de candidatures.",
  deadlinePassed: "La date limite de cette offre est dépassée : modifiez-la avant de la publier.",
  cvNotFound: "Candidature introuvable.",
  offerRequired: "Choisissez l'offre visée.",
  offerOnlyWithPurpose: "Une offre ne se choisit qu'avec l'objet « Réponse à une offre ».",
  invalidFilter: (name: string) => `Le filtre « ${name} » n'est pas valide.`,
} as const;

/** Passage de statut d'une offre : null s'il est permis (ou sans effet), sinon le message 409 du contrat. */
export const checkOfferTransition = (from: OfferStatus, to: OfferStatus) =>
  offerLifecycle.check(from, to, OFFER_STATUS_LABELS);

/** Décision sur une candidature : null si permise (ou statut identique), sinon le message 409 du contrat. */
export const checkCvTransition = (from: CvStatus, to: CvStatus) => cvLifecycle.check(from, to, CV_STATUS_LABELS);

/* ---------------- Règles ---------------- */

/** Jour courant AAAA-MM-JJ (UTC, fuseau de Dakar). */
export const todayIso = (now = new Date()) => now.toISOString().slice(0, 10);

/** Date limite dépassée ? (la date limite est le dernier jour inclus) */
export const isDeadlinePassed = (deadline: string | undefined, today = todayIso()) => !!deadline && deadline < today;

/** Offre visible du public et ouverte aux candidatures : PUBLIEE et dans son délai. */
export const isOfferOpen = (o: { status: string; deadline?: string }, today = todayIso()) =>
  o.status === "PUBLIEE" && !isDeadlinePassed(o.deadline, today);

/** Cible d'une candidature (clé d'unicité avec l'e-mail) : l'offre visée, sinon l'objet. */
export const cvTarget = (purpose: CvPurpose, offerId?: string) => (purpose === "OFFRE" ? `offre:${offerId}` : purpose);
export * from "./site-visuals";
