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
import type { EndpointError, EndpointSpec } from "../endpoints";

/* ================================================================== */
/* Types du domaine                                                    */
/* ================================================================== */

export type CourseStatus = "PUBLIE" | "BROUILLON";
export type CourseLevel = "Débutant" | "Intermédiaire" | "Avancé" | "Tous niveaux";
export type EnrollmentPaymentStatus = "EN_ATTENTE" | "PAYE" | "GRATUIT";

/** Formation complète (vue formateur / admin). Le catalogue public renvoie la même forme, filtrée sur PUBLIE. */
export interface TrainerCourseDTO {
  id: string;
  ownerId: string;
  title: string;
  /** Pôle / spécialité (texte libre, ex. « Développement Web & Mobile »). */
  category: string;
  level: CourseLevel;
  description: string;
  /** Durée affichée (« 25 heures ») et durée en heures si elle peut en être déduite. */
  duration: string;
  durationHours: number;
  priceFCFA: number;
  /** Bannière (image). */
  thumbnail: string;
  coverImage?: string;
  /** Vidéo de présentation (si le média principal est une vidéo). */
  videoUrl?: string;
  mainMediaUrl?: string;
  /** Jusqu'à 3 supports complémentaires (images). */
  attachmentImages: string[];
  /** Modules / chapitres, dans l'ordre (« Programme » sur la fiche publique). */
  curriculum: string[];
  lessonsCount: number;
  instructorName: string;
  /** Alias de `instructorName` (forme historique lue par certains écrans). */
  instructor: string;
  instructorAvatar: string;
  rating: number;
  /** Compteur public d'apprenants (historique + nouvelles inscriptions). */
  studentsEnrolled: number;
  studentsCount: number;
  certificateProvided: boolean;
  status: CourseStatus;
  /** Vue formateur / admin uniquement : inscriptions réellement enregistrées sur la plateforme. */
  enrollmentsCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

/** Corps de POST /api/trainer/courses, PUT /api/trainer/courses/:id, POST/PUT /api/courses (admin). */
export interface CourseWriteDTO {
  title?: string;
  category?: string;
  level?: CourseLevel;
  description?: string;
  /** « 25 heures », « 4 semaines »… */
  duration?: string;
  /** `priceFCFA` prioritaire, `price` accepté (alias). Entier ≥ 0, 0 = gratuite. */
  priceFCFA?: number;
  price?: number;
  thumbnail?: string;
  coverImage?: string;
  videoUrl?: string;
  mainMediaUrl?: string;
  attachmentImages?: string[];
  curriculum?: string[];
  /** "PUBLIE" | "BROUILLON" (alias acceptés : "Publié", "PUBLISHED", "Brouillon", "DRAFT"). Défaut à la création : PUBLIE. */
  status?: string;
  /** Admin uniquement : compte formateur propriétaire. */
  ownerId?: string;
}

/** Inscription de l'utilisateur connecté (GET /api/courses/my-enrollments) — utilisée par « Mes formations » (espace client). */
export interface MyEnrollmentDTO {
  id: string;
  courseId: string;
  progressPercent: number;
  paymentStatus: EnrollmentPaymentStatus;
  certificateId?: string;
  createdAt: string;
  course: {
    id: string;
    title: string;
    category: string;
    level: string;
    instructorName: string;
    thumbnail: string;
    duration: string;
    priceFCFA: number;
    status: CourseStatus;
  };
}

/** Inscription vue par le formateur propriétaire de la formation (ou l'admin). */
export interface TrainerEnrollmentDTO {
  id: string;
  courseId: string;
  courseTitle: string;
  /** null = apprenant inscrit hors plateforme (sans compte). */
  userId: string | null;
  studentName: string;
  phone: string;
  progressPercent: number;
  paymentStatus: EnrollmentPaymentStatus;
  certificateId?: string;
  certificateIssuedAt?: string;
  createdAt: string;
}

/** Certificat vérifié publiquement. */
export interface VerifiedCertificateDTO {
  id: string;
  certificateNumber: string;
  studentName: string;
  courseTitle: string;
  scoreOrMention?: string;
  badgeTitle?: string;
  instructorName?: string;
  /** Titre sous la signature (« Formatrice », « Formateur »…) tel que le formateur le présente */
  instructorTitle?: string;
  /** Catégorie de la formation (icône de la rosette) */
  category?: string;
  hoursCount?: number;
  issueDate: string;
  institution: string;
  status: "AUTHENTIQUE";
}

export interface TrainerProfileDTO {
  displayName: string;
  academyName: string;
  /** Domaine d'enseignement. */
  domain: string;
  bio: string;
  region: string;
  whatsapp: string;
  hourlyRateFCFA: number;
  certifications: string[];
  available: boolean;
  avatar: string;
  status: "ACTIVE" | "PENDING" | "SUSPENDED";
}

export interface TrainerPayoutDTO {
  id: string;
  trainerId: string;
  amountFCFA: number;
  method: "WAVE" | "ORANGE_MONEY" | "VIREMENT";
  phone: string;
  status: "EN_ATTENTE" | "PAYE" | "REJETE";
  requestedAt: string;
  processedAt?: string;
}

export interface TrainerEarningsDTO {
  /** Part reversée au formateur sur les inscriptions payées. */
  sharePercent: number;
  /** Total des honoraires acquis (inscriptions PAYE × part). */
  earnedFCFA: number;
  /** Honoraires sur inscriptions en attente de paiement (non disponibles). */
  pendingFCFA: number;
  /** Déjà versé ou en cours de versement. */
  paidOutFCFA: number;
  requestedFCFA: number;
  /** Disponible pour une demande de versement = earned − (versé + demandé). */
  balanceFCFA: number;
  byCourse: { courseId: string; title: string; paidEnrollments: number; earnedFCFA: number }[];
  payouts: TrainerPayoutDTO[];
}

/* ================================================================== */
/* Routes                                                              */
/* ================================================================== */

const C = "c-academy-formateur" as const;
const E401: EndpointError = { status: 401, when: "Pas de session valide" };
const E403_ROLE: EndpointError = { status: 403, when: "Rôle insuffisant, ou jeton « Voir comme » (écriture refusée)" };
const E403_OWNER: EndpointError = {
  status: 403,
  when: "La formation (ou l'inscription) appartient à un autre formateur",
};
const E404_COURSE: EndpointError = { status: 404, when: "Formation introuvable" };
const E400_COURSE: EndpointError = {
  status: 400,
  when: "Validation : titre (2–160 car.), durée, frais ≥ 0 (entier), niveau parmi Débutant / Intermédiaire / Avancé / Tous niveaux, ≤ 3 supports, ≤ 40 modules, URL de média http(s) ou /chemin",
};

const COURSE_WRITE_RULES =
  "Champs stockés : title, category, level, description, duration (+ durationHours déduit), priceFCFA, thumbnail/coverImage ou videoUrl, " +
  "mainMediaUrl, attachmentImages (≤ 3), curriculum (modules, ≤ 40), status. instructorName = nom affiché du profil FORMATEUR du propriétaire. " +
  "lessonsCount = nombre de modules.";

export const ACADEMY_ENDPOINTS: EndpointSpec[] = [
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
    errors: [E400_COURSE, { status: 400, when: "Aucun média principal (bannière ou vidéo)" }, E401, E403_ROLE],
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
    errors: [E400_COURSE, E401, E403_ROLE, E403_OWNER, E404_COURSE],
    status: "done",
    owner: C,
  },
  {
    id: "trainer.courses.delete",
    method: "DELETE",
    path: "/api/trainer/courses/:id",
    auth: ["FORMATEUR"],
    response: "{ id }",
    errors: [
      E401,
      E403_ROLE,
      E403_OWNER,
      E404_COURSE,
      { status: 409, when: "Des apprenants sont inscrits : passer la formation en brouillon plutôt que la supprimer" },
    ],
    status: "done",
    owner: C,
  },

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
    ],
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
    errors: [E400_COURSE, E401, E403_ROLE, E404_COURSE],
    status: "done",
    owner: C,
  },
  {
    id: "admin.courses.delete",
    method: "DELETE",
    path: "/api/courses/:id",
    auth: ["ADMIN"],
    response: "{ id }",
    errors: [E401, E403_ROLE, E404_COURSE, { status: 409, when: "Des apprenants sont inscrits (passer en brouillon)" }],
    status: "done",
    owner: C,
  },
];
