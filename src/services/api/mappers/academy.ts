/**
 * Mappeurs de l'Academy : catalogue des formations, inscriptions, espace formateur, certificats.
 * Contrat : contract/types.ts (CourseDTO, forme de base) et contract/domains/academy.ts.
 * La salle de classe (modules, séances, devoirs) est dans ./classroom.ts.
 */
import type { CourseDTO } from "../contract/types";
import type {
  CourseLevel,
  CourseStatus,
  EnrollResultDTO,
  EnrollmentPaymentStatus,
  MyEnrollmentDTO,
  TrainerCourseDTO,
  TrainerEarningsDTO,
  TrainerEnrollmentDTO,
  TrainerPayoutDTO,
  TrainerProfileDTO,
  VerifiedCertificateDTO,
} from "../contract/domains/academy";
import { f, isRecord, mapper, type Field } from "./core";

/* ---------------- Valeurs fermées (une valeur inconnue devient l'état neutre) ---------------- */

export const COURSE_LEVELS: readonly CourseLevel[] = ["Débutant", "Intermédiaire", "Avancé", "Tous niveaux"];
/** Statut illisible → BROUILLON : jamais une formation publiée par erreur. */
export const COURSE_STATUSES: readonly CourseStatus[] = ["PUBLIE", "BROUILLON"];
/** Jamais de faux « payé » : un statut de paiement illisible reste EN_ATTENTE. */
export const ENROLLMENT_PAYMENT_STATUSES: readonly EnrollmentPaymentStatus[] = ["EN_ATTENTE", "PAYE", "GRATUIT"];
const PAYOUT_METHODS: readonly TrainerPayoutDTO["method"][] = ["WAVE", "ORANGE_MONEY", "VIREMENT"];
const PAYOUT_STATUSES: readonly TrainerPayoutDTO["status"][] = ["EN_ATTENTE", "PAYE", "REJETE"];
/** Profil illisible → PENDING (en attente de validation), jamais ACTIVE d'office. */
const TRAINER_PROFILE_STATUSES: readonly TrainerProfileDTO["status"][] = ["ACTIVE", "PENDING", "SUSPENDED"];

/* ---------------- Lecteurs propres au domaine ---------------- */

/**
 * Programme d'une formation : liste de titres. Le backend Neon stocke `curriculum` en JSON et peut renvoyer
 * des objets `{ title }` / `{ name }` plutôt que des textes ; les entrées vides sont écartées.
 */
const titlesOf = (v: unknown): string[] | undefined =>
  Array.isArray(v)
    ? v
        .map((m) => (typeof m === "string" ? m : isRecord(m) ? String(m.title ?? m.name ?? "") : ""))
        .filter((s) => s.trim().length > 0)
    : undefined;
const moduleTitles = () => f.custom((v) => titlesOf(v) ?? []);
const optModuleTitles = () => f.custom(titlesOf);

/* ---------------- Formations ---------------- */

/** Formation du catalogue public (GET /api/courses). Lit aussi la forme du backend Neon (instructor, studentsCount, duration). */
export const toCourse = mapper<CourseDTO>({
  id: f.str(),
  title: f.str("Formation SEN AURA Academy").from("name"),
  // Pôle en texte libre côté formateur : la valeur du serveur est gardée telle quelle.
  category: f.strAs<CourseDTO["category"]>("Autres"),
  instructorName: f.str("Formateur SEN AURA").from("instructor"),
  instructorAvatar: f.str(),
  level: f.oneOf(COURSE_LEVELS, "Tous niveaux"),
  durationHours: f.num(),
  priceFCFA: f.num().from("price"),
  rating: f.num(),
  studentsEnrolled: f.num().from("studentsCount", "students_count"),
  thumbnail: f.str().from("image", "coverImage", "cover_image"),
  whatsappGroupUrl: f.optStr(),
  attachmentImages: f.strList(),
  lessonsCount: f.num(),
  certificateProvided: f.bool(true),
  description: f.optStr(),
  duration: f.optStr(),
  curriculum: optModuleTitles(),
  instructorRole: f.optStr(),
});

/** Formation vue par son formateur (ou l'admin) : tous les champs, brouillons compris. */
export const toTrainerCourse = mapper<TrainerCourseDTO>({
  id: f.str(),
  ownerId: f.str().from("owner_id", "trainerId"),
  title: f.str("Formation"),
  category: f.str(),
  level: f.oneOf(COURSE_LEVELS, "Tous niveaux"),
  description: f.str(),
  duration: f.str(),
  durationHours: f.num(),
  priceFCFA: f.num().from("price"),
  thumbnail: f.str(),
  coverImage: f.optStr(),
  videoUrl: f.optStr(),
  mainMediaUrl: f.optStr(),
  whatsappGroupUrl: f.optStr(),
  attachmentImages: f.strList(),
  curriculum: moduleTitles(),
  lessonsCount: f.num(),
  instructorName: f.str().from("instructor"),
  instructor: f.str().from("instructorName", "instructor_name"),
  instructorAvatar: f.str(),
  rating: f.num(),
  studentsEnrolled: f.num().from("studentsCount", "students_count"),
  studentsCount: f.num().from("studentsEnrolled", "students_enrolled"),
  certificateProvided: f.bool(true),
  status: f.oneOf(COURSE_STATUSES, "BROUILLON"),
  startAt: f.optDate(),
  enrollmentsCount: f.optNum(),
  createdAt: f.optDate(),
  updatedAt: f.optDate(),
});

/* ---------------- Inscriptions ---------------- */

const toEnrollmentCourse = mapper<MyEnrollmentDTO["course"]>({
  id: f.str(),
  title: f.str("Formation SEN AURA Academy"),
  category: f.str(),
  level: f.str(),
  instructorName: f.str().from("instructor"),
  thumbnail: f.str(),
  duration: f.str(),
  priceFCFA: f.num().from("price"),
  status: f.oneOf(COURSE_STATUSES, "BROUILLON"),
});

export const toMyEnrollment = mapper<MyEnrollmentDTO>({
  id: f.str(),
  courseId: f.str(),
  progressPercent: f.num(),
  paymentStatus: f.oneOf(ENROLLMENT_PAYMENT_STATUSES, "EN_ATTENTE"),
  certificateId: f.optStr(),
  certificateRevoked: f.bool(),
  restartRequired: f.bool(),
  createdAt: f.date(),
  course: f.obj(toEnrollmentCourse),
});

export const toEnrollResult = mapper<EnrollResultDTO>({
  enrollmentId: f.str(),
  enrollment: f.obj(toMyEnrollment),
  message: f.optStr(),
});

export const toTrainerEnrollment = mapper<TrainerEnrollmentDTO>({
  id: f.str(),
  courseId: f.str(),
  courseTitle: f.str(),
  userId: f.nullableStr(), // null = apprenant inscrit hors plateforme
  studentName: f.str(),
  phone: f.str(),
  progressPercent: f.num(),
  paymentStatus: f.oneOf(ENROLLMENT_PAYMENT_STATUSES, "EN_ATTENTE"),
  certificateId: f.optStr(),
  certificateIssuedAt: f.optDate(),
  certificateRevoked: f.bool(),
  createdAt: f.date(),
});

/* ---------------- Certificats ---------------- */

/**
 * Certificat vérifié. `status` n'a qu'une valeur au contrat : l'authenticité se décide sur le `valid`
 * de la réponse (lu à faux par défaut), jamais sur ce champ.
 */
export const toVerifiedCertificate = mapper<VerifiedCertificateDTO>({
  id: f.str(),
  certificateNumber: f.str().from("number"),
  studentName: f.str(),
  courseTitle: f.str(),
  scoreOrMention: f.optStr().from("mention"),
  badgeTitle: f.optStr(),
  instructorName: f.optStr(),
  instructorTitle: f.optStr(),
  category: f.optStr(),
  hoursCount: f.optNum(),
  issueDate: f.date().from("issuedAt", "issued_at"),
  institution: f.str("SEN AURA Academy"),
  status: f.oneOf(["AUTHENTIQUE"] as const, "AUTHENTIQUE"),
});

/* ---------------- Profil et honoraires du formateur ---------------- */

export const toTrainerProfile = mapper<TrainerProfileDTO>({
  displayName: f.str(),
  academyName: f.str(),
  domain: f.str(),
  bio: f.str(),
  region: f.str(),
  whatsapp: f.str(),
  hourlyRateFCFA: f.num(),
  certifications: f.strList(),
  available: f.bool(true),
  avatar: f.str(),
  status: f.oneOf(TRAINER_PROFILE_STATUSES, "PENDING"),
});

export const toTrainerPayout = mapper<TrainerPayoutDTO>({
  id: f.str(),
  trainerId: f.str(),
  amountFCFA: f.num(),
  method: f.knownOrRaw(PAYOUT_METHODS, "WAVE"),
  phone: f.str(),
  status: f.oneOf(PAYOUT_STATUSES, "EN_ATTENTE"),
  requestedAt: f.date(),
  processedAt: f.optDate(),
});

const toEarningsByCourse = mapper<TrainerEarningsDTO["byCourse"][number]>({
  courseId: f.str(),
  title: f.str(),
  paidEnrollments: f.num(),
  earnedFCFA: f.num(),
});

export const toTrainerEarnings = mapper<TrainerEarningsDTO>({
  sharePercent: f.num(),
  earnedFCFA: f.num(),
  pendingFCFA: f.num(),
  paidOutFCFA: f.num(),
  requestedFCFA: f.num(),
  balanceFCFA: f.num(),
  byCourse: f.list(toEarningsByCourse),
  payouts: f.list(toTrainerPayout),
});
