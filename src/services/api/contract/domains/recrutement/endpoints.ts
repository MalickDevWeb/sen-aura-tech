/**
 * Contrat API — Recrutement (api/contracts/v1/contenu.yaml) : dépôt d'une candidature (vivier, offre, bénévolat,
 * participation), offres publiées, et administration (offres, candidatures, décisions). Permissions d'équipe :
 * contenu.talents (lire, modifier) et contenu.recrutement (lire, creer, modifier) — voir route-permissions.ts.
 */
import type { EndpointSpec } from "../../endpoints";
import { RECRUITMENT_MSG } from "@/domains/contenu";
import { E400, E401, E403_ROLE, spec } from "../quotes/endpoint-common";

const OFFERS = "/api/v1/contenu/admin/offres-recrutement";
const CVS = "/api/v1/contenu/admin/candidatures-cv";
const E404_OFFER = { status: 404, when: RECRUITMENT_MSG.offerNotFound };
const E404_CV = { status: 404, when: RECRUITMENT_MSG.cvNotFound };
const E409_MOVE = { status: 409, when: "Passage impossible de « {de} » à « {vers} »." };
const E400_FILTER = { status: 400, when: "Le filtre « {filtre} » n'est pas valide." };

export const RECRUTEMENT_ENDPOINTS: EndpointSpec[] = [
  spec({
    id: "community.cvSubmission",
    method: "POST",
    path: "/api/community/cv-submission",
    auth: "public",
    request:
      "CvSubmissionInput { fullName lettres 2–80, email (obligatoire), phone sénégalais, speciality ≤ 80, experienceLevel ≤ 60, linkedinUrl? https://…linkedin.com/…, bioSkills? ≤ 2000, cvUrl? (renvoyé par POST /api/upload), cvFileName? ≤ 160, purpose? CANDIDATURE_SPONTANEE | OFFRE | BENEVOLAT | PARTICIPATION, offerId? (obligatoire si purpose = OFFRE) }",
    response:
      "201 { submissionId } — 201 { submissionId, updated: true } si une candidature existe déjà avec ce même e-mail et la même cible (offre, ou objet sans offre)",
    errors: [E400, E404_OFFER, { status: 409, when: RECRUITMENT_MSG.offerClosed }],
    notes:
      "Ouvert aux visiteurs ; userId rattaché si une session est présente. Unicité : e-mail + cible ; une mise à jour garde statut et note.",
  }),
  spec({
    id: "nouveau.contenu.listerOffresPubliees",
    method: "GET",
    path: "/api/v1/contenu/offres-recrutement",
    auth: "public",
    request: "?type= EMPLOI | STAGE | FREELANCE | BENEVOLAT (facultatif)",
    response: "{ offers: PublicOfferDTO[] } — PUBLIEE et dans leur délai, plus récemment publiées d'abord",
    errors: [E400_FILTER],
  }),
  spec({
    id: "nouveau.contenu.listerOffresRecrutement",
    method: "GET",
    path: OFFERS,
    auth: ["ADMIN"],
    request: "?status= BROUILLON | PUBLIEE | POURVUE | FERMEE (facultatif)",
    response: "{ offers: RecruitmentOfferDTO[] } — toutes, plus récentes d'abord, avec applicationsCount",
    errors: [E400_FILTER, E401, E403_ROLE],
  }),
  spec({
    id: "nouveau.contenu.creerOffreRecrutement",
    method: "POST",
    path: OFFERS,
    auth: ["ADMIN"],
    request:
      "recruitmentOfferSchema { title 5–120, type, location 2–80, workMode, description 20–5000, profile 10–3000, deadline? AAAA-MM-JJ ≥ aujourd'hui }",
    response: "201 { offer: RecruitmentOfferDTO } — BROUILLON",
    errors: [E400, E401, E403_ROLE],
  }),
  spec({
    id: "nouveau.contenu.modifierOffreRecrutement",
    method: "PUT",
    path: `${OFFERS}/:id`,
    auth: ["ADMIN"],
    request: "recruitmentOfferSchema (mêmes règles que la création)",
    response: "{ offer: RecruitmentOfferDTO } — statut inchangé",
    errors: [E400, E401, E403_ROLE, E404_OFFER],
  }),
  spec({
    id: "nouveau.contenu.changerStatutOffreRecrutement",
    method: "PUT",
    path: `${OFFERS}/:id/statut`,
    auth: ["ADMIN"],
    request: "offerStatusSchema { status: PUBLIEE | POURVUE | FERMEE }",
    response: "{ offer: RecruitmentOfferDTO }",
    errors: [E400, E401, E403_ROLE, E404_OFFER, E409_MOVE, { status: 422, when: RECRUITMENT_MSG.deadlinePassed }],
    notes: "Cycle : offerLifecycle (@/domains/contenu). PUBLIEE renseigne publishedAt.",
  }),
  spec({
    id: "nouveau.contenu.listerCandidaturesCv",
    method: "GET",
    path: CVS,
    auth: ["ADMIN"],
    request: "?q= (≤ 60) &purpose= &status= &offerId= &page= (≥ 1)",
    response: "{ submissions: CvSubmissionDTO[], total, page, pageSize (20) } — plus récentes d'abord",
    errors: [E400_FILTER, E401, E403_ROLE],
  }),
  spec({
    id: "nouveau.contenu.lireCandidatureCv",
    method: "GET",
    path: `${CVS}/:id`,
    auth: ["ADMIN"],
    response: "{ submission: CvSubmissionDTO }",
    errors: [E401, E403_ROLE, E404_CV],
  }),
  spec({
    id: "nouveau.contenu.deciderCandidatureCv",
    method: "PUT",
    path: `${CVS}/:id/statut`,
    auth: ["ADMIN"],
    request:
      "cvDecisionSchema { status: EN_ETUDE | ENTRETIEN | RETENUE | REFUSEE, internalNote? ≤ 2000 (vide = effacée) }",
    response: "{ submission: CvSubmissionDTO }",
    errors: [E400, E401, E403_ROLE, E404_CV, E409_MOVE],
    notes: "Cycle : cvLifecycle (@/domains/contenu). Statut identique : seule la note change.",
  }),
];
