/** Contrat API, domaine c : inscrits, certificats, profil et honoraires du formateur, catalogue admin. */
import type { EndpointSpec } from "../../endpoints";
import {
  C,
  COURSE_WRITE_RULES,
  E400_COURSE,
  E401,
  E403_OWNER,
  E403_ROLE,
  E404_COURSE,
  E409_ARCHIVED,
} from "./endpoint-common";

export const ACADEMY_TRAINER_ADMIN_ENDPOINTS: EndpointSpec[] = [
  /* ---------------- Formateur : inscrits & certificats ---------------- */
  {
    id: "trainer.students",
    method: "GET",
    path: "/api/trainer/students",
    auth: ["FORMATEUR"],
    request: "?courseId= (facultatif, doit être une formation du formateur)",
    response: "{ enrollments: TrainerEnrollmentDTO[], count }",
    errors: [E401, E403_ROLE, E403_OWNER],
    notes:
      "Inscriptions aux formations du formateur connecté uniquement (admin : toutes). Téléphone de l'apprenant inclus pour le suivi pédagogique.",
    status: "done",
    owner: C,
  },
  {
    id: "trainer.enrollments.progress",
    method: "PUT",
    path: "/api/trainer/enrollments/:id",
    auth: ["FORMATEUR"],
    request: "{ progressPercent: entier 0–100 }",
    response: "{ enrollment: TrainerEnrollmentDTO }",
    errors: [
      { status: 400, when: "Progression hors 0–100" },
      E401,
      E403_ROLE,
      E403_OWNER,
      { status: 404, when: "Inscription introuvable" },
      { status: 409, when: "Certificat déjà délivré : progression figée" },
    ],
    status: "done",
    owner: C,
  },
  {
    id: "trainer.enrollments.certificate",
    method: "POST",
    path: "/api/trainer/enrollments/:id/certificate",
    auth: ["FORMATEUR"],
    request: "{ mention?: string (≤ 80 car., ex. « Mention Bien ») }",
    response: "{ certificate: VerifiedCertificateDTO, enrollment: TrainerEnrollmentDTO } (201)",
    errors: [
      E401,
      E403_ROLE,
      E403_OWNER,
      { status: 404, when: "Inscription introuvable" },
      { status: 409, when: "Formation non terminée (progression < 100 %) ou certificat déjà délivré" },
    ],
    notes:
      "Attribue un numéro unique SAT-CERT-<année>-<NNNN>, journalisé (auditLog). Le certificat devient aussitôt vérifiable via GET /api/certificates/verify/:id.",
    status: "done",
    owner: C,
  },

  /* ---------------- Formateur : profil & honoraires ---------------- */
  {
    id: "trainer.profile.get",
    method: "GET",
    path: "/api/trainer/profile",
    auth: ["FORMATEUR"],
    response: "{ profile: TrainerProfileDTO }",
    errors: [E401, E403_ROLE, { status: 404, when: "Aucun profil FORMATEUR pour ce compte" }],
    status: "done",
    owner: C,
  },
  {
    id: "trainer.profile.update",
    method: "PUT",
    path: "/api/trainer/profile",
    auth: ["FORMATEUR"],
    request: "TrainerProfileDTO partiel (sans status)",
    response: "{ profile: TrainerProfileDTO }",
    errors: [
      { status: 400, when: "Nom affiché < 2 car., tarif horaire négatif, > 20 certifications" },
      E401,
      E403_ROLE,
      { status: 404, when: "Aucun profil FORMATEUR" },
    ],
    notes:
      "Met à jour le profil FORMATEUR (GET /api/profiles le reflète) ; le nouveau nom affiché est repris sur les fiches de SES formations.",
    status: "done",
    owner: C,
  },
  {
    id: "trainer.earnings",
    method: "GET",
    path: "/api/trainer/earnings",
    auth: ["FORMATEUR"],
    response: "{ earnings: TrainerEarningsDTO }",
    errors: [E401, E403_ROLE],
    notes:
      "Calculé sur les inscriptions PAYE de SES formations × part formateur (70 %). Les inscriptions EN_ATTENTE ne sont pas disponibles.",
    status: "done",
    owner: C,
  },
  {
    id: "trainer.payouts.request",
    method: "POST",
    path: "/api/trainer/payouts/request",
    auth: ["FORMATEUR"],
    request: "{ amountFCFA: entier ≥ 5 000, method: WAVE | ORANGE_MONEY | VIREMENT, phone: string }",
    response: "{ payout: TrainerPayoutDTO } (201) — statut EN_ATTENTE jusqu'au traitement par l'admin",
    errors: [
      { status: 400, when: "Montant < 5 000, supérieur au solde disponible, moyen ou téléphone invalide" },
      E401,
      E403_ROLE,
      { status: 409, when: "Deux demandes simultanées sur le même solde (« Une autre opération est en cours… »)" },
    ],
    notes:
      "Façade : RETRAIT_DEMANDE au journal des honoraires, puis ReversementDemande → paiements crée le Reversement (seule vérité des retraits).",
    status: "done",
    owner: C,
  },

  /* ---------------- Admin : catalogue ---------------- */
  {
    id: "admin.courses.create",
    method: "POST",
    path: "/api/courses",
    auth: ["ADMIN"],
    request:
      "CourseWriteDTO (+ ownerId facultatif : compte formateur ; sinon formation « SEN AURA Academy »). Média principal facultatif.",
    response: "{ course: TrainerCourseDTO } (201)",
    errors: [E400_COURSE, E401, E403_ROLE, { status: 404, when: "ownerId inconnu" }],
    notes: `Statut par défaut BROUILLON côté admin. ${COURSE_WRITE_RULES}`,
    status: "done",
    owner: C,
  },
  {
    id: "admin.courses.update",
    method: "PUT",
    path: "/api/courses/:id",
    auth: ["ADMIN"],
    request: 'CourseWriteDTO partiel (ex. { status: "PUBLIE" } pour publier)',
    response: "{ course: TrainerCourseDTO }",
    errors: [E400_COURSE, E401, E403_ROLE, E404_COURSE, E409_ARCHIVED],
    status: "done",
    owner: C,
  },
  {
    id: "admin.courses.delete",
    method: "DELETE",
    path: "/api/courses/:id",
    auth: ["ADMIN"],
    response: "{ id, archived? } — archived: true si la formation avait des inscrits (archivée, plus de 409)",
    errors: [E401, E403_ROLE, E404_COURSE],
    status: "done",
    owner: C,
  },
];
