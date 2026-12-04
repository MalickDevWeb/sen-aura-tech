/** Contrat API, domaine c : routes de l'apprenant et des formations du formateur. */
import type { EndpointSpec } from "../../endpoints";
import {
  E403_TRAINER_INACTIVE,
  E409_ARCHIVED,
  C,
  COURSE_WRITE_RULES,
  E400_COURSE,
  E401,
  E403_OWNER,
  E403_ROLE,
  E404_COURSE,
} from "./endpoint-common";

export const ACADEMY_LEARNER_COURSES_ENDPOINTS: EndpointSpec[] = [
  /* ---------------- Apprenant ---------------- */
  {
    id: "academy.enroll",
    method: "POST",
    path: "/api/courses/enroll",
    auth: "user",
    request: "{ courseId: string }",
    response: "{ enrollmentId: string, enrollment: MyEnrollmentDTO, message } (201)",
    errors: [
      { status: 400, when: "courseId manquant" },
      E401,
      { status: 403, when: "Le formateur s'inscrit à sa propre formation, ou jeton « Voir comme »" },
      { status: 404, when: "Formation introuvable ou non publiée" },
      { status: 409, when: "Déjà inscrit à cette formation (le corps contient aussi `enrollmentId`)" },
    ],
    notes:
      "Crée l'inscription { userId, studentName = nom du compte, progressPercent: 0, paymentStatus: EN_ATTENTE (payante) | GRATUIT } " +
      "et incrémente le compteur public de la formation. Visible ensuite dans GET /api/courses/my-enrollments (« Mes formations ») " +
      "et dans GET /api/trainer/students du formateur propriétaire.",
    status: "done",
    owner: C,
  },
  {
    id: "academy.myEnrollments",
    method: "GET",
    path: "/api/courses/my-enrollments",
    auth: "user",
    response: "{ enrollments: MyEnrollmentDTO[], count } — du plus récent au plus ancien",
    errors: [E401],
    notes:
      "Uniquement les inscriptions de l'utilisateur connecté (aussi pour l'admin). Source de « Mes formations » dans l'espace client : " +
      "chaque ligne embarque le résumé de la formation (titre, catégorie, niveau, formateur, bannière, durée, prix) et, s'il existe, le numéro de certificat.",
    status: "done",
    owner: C,
  },
  {
    id: "certificates.verify",
    method: "GET",
    path: "/api/certificates/verify/:certificateId",
    auth: "public",
    request: "certificateId : numéro inscrit sur le certificat (ex. SAT-CERT-2026-0042), insensible à la casse",
    response: "{ valid: true, certificate: VerifiedCertificateDTO }",
    errors: [{ status: 404, when: "Aucun certificat délivré sous ce numéro → { valid: false, error }" }],
    notes:
      "Ne renvoie que des informations publiques (titulaire, formation, date, mention, formateur, volume horaire). Jamais de téléphone.",
    status: "done",
    owner: C,
  },

  /* ---------------- Formateur : formations ---------------- */
  {
    id: "trainer.courses.list",
    method: "GET",
    path: "/api/trainer/courses",
    auth: ["FORMATEUR"],
    response: "{ courses: TrainerCourseDTO[] (avec enrollmentsCount), count }",
    errors: [E401, E403_ROLE],
    notes:
      "Formateur : ses formations (publiées ET brouillons). Admin : toutes, ou celles d'un formateur avec ?ownerId=.",
    status: "done",
    owner: C,
  },
  {
    id: "trainer.courses.create",
    method: "POST",
    path: "/api/trainer/courses",
    auth: ["FORMATEUR"],
    request: "CourseWriteDTO (title, duration, priceFCFA et un média principal obligatoires)",
    response: "{ course: TrainerCourseDTO } (201)",
    errors: [
      E400_COURSE,
      { status: 400, when: "Aucun média principal (bannière ou vidéo)" },
      E401,
      E403_ROLE,
      E403_TRAINER_INACTIVE,
    ],
    notes: `ownerId = compte connecté (jamais lu du corps, sauf admin). Statut par défaut PUBLIE : la formation apparaît aussitôt dans GET /api/courses. ${COURSE_WRITE_RULES}`,
    status: "done",
    owner: C,
  },
  {
    id: "trainer.courses.update",
    method: "PUT",
    path: "/api/trainer/courses/:id",
    auth: ["FORMATEUR"],
    request: "CourseWriteDTO partiel (seuls les champs présents sont modifiés ; status pour publier / dépublier)",
    response: "{ course: TrainerCourseDTO }",
    errors: [
      E400_COURSE,
      E401,
      E403_ROLE,
      E403_OWNER,
      { ...E403_TRAINER_INACTIVE, when: `Passage en PUBLIE : ${E403_TRAINER_INACTIVE.when}` },
      E404_COURSE,
      E409_ARCHIVED,
    ],
    status: "done",
    owner: C,
  },
  {
    id: "trainer.courses.delete",
    method: "DELETE",
    path: "/api/trainer/courses/:id",
    auth: ["FORMATEUR"],
    response:
      "{ id, archived? } — archived: true si la formation avait des inscrits (archivée au lieu d'être supprimée)",
    errors: [E401, E403_ROLE, E403_OWNER, E404_COURSE],
    notes:
      "Sans inscription : suppression définitive. Avec au moins une inscription : archivage (hors catalogue et listes, les inscrits gardent la salle de classe et leurs certificats) ; plus de 409.",
    status: "done",
    owner: C,
  },
];
