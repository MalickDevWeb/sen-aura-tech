/**
 * Contrat API — domaine c. Academy, espace formateur, certificats.
 * Fichier propre à ce domaine : chaque route spécifiée ici remplace automatiquement l'entrée « todo »
 * correspondante (même méthode + chemin) dans contract/endpoints.ts. Types du domaine : déclarés ici (export).
 *
 * Règles communes :
 * - Un formateur ne lit / modifie que SES formations (`ownerId` = son compte) et les inscriptions à SES formations.
 *   L'admin passe partout (il voit toutes les formations et toutes les inscriptions).
 * - Le catalogue public (GET /api/courses, socle) ne montre que les formations `status: "PUBLIE"`.
 * - Une inscription n'est jamais « payée » d'office : formation payante → `paymentStatus: "EN_ATTENTE"`
 *   (réglée ensuite par Wave / Orange Money et confirmée par l'admin) ; formation gratuite → `"GRATUIT"`.
 * - Un certificat n'existe que s'il a été délivré par le formateur (ou l'admin) pour une inscription terminée
 *   (progression 100 %) ; son numéro est unique et vérifiable publiquement.
 */
// Point d'entrée : types et routes rangés dans ./academy/
import type { EndpointSpec } from "../endpoints";
import { ACADEMY_LEARNER_COURSES_ENDPOINTS } from "./academy/endpoints-courses";
import { ACADEMY_TRAINER_ADMIN_ENDPOINTS } from "./academy/endpoints-trainer";

export type {
  CourseStatus,
  CourseLevel,
  EnrollmentPaymentStatus,
  TrainerCourseDTO,
  CourseWriteDTO,
  MyEnrollmentDTO,
  EnrollResultDTO,
  TrainerEnrollmentDTO,
  VerifiedCertificateDTO,
  TrainerProfileDTO,
  TrainerPayoutDTO,
  TrainerEarningsDTO,
} from "./academy/dtos";

export const ACADEMY_ENDPOINTS: EndpointSpec[] = [
  ...ACADEMY_LEARNER_COURSES_ENDPOINTS,
  ...ACADEMY_TRAINER_ADMIN_ENDPOINTS,
];
