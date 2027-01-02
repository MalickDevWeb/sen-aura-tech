/** Contrat API, domaine c (Academy, espace formateur, certificats) : types du domaine. */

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
  whatsappGroupUrl?: string;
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
  /** Date globale de démarrage (ISO 8601), facultative. */
  startAt?: string;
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
  /** Date seule (heure de Dakar) ou ISO 8601 ; chaîne vide pour retirer la date. */
  startAt?: string;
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
  certificateRevoked: boolean;
  restartRequired: boolean;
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

/** Réponse de POST /api/courses/enroll (201). */
export interface EnrollResultDTO {
  enrollmentId: string;
  enrollment: MyEnrollmentDTO;
  message?: string;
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
  certificateRevoked: boolean;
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
