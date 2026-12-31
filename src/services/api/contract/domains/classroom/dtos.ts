/** Contrat API, salle de classe (LMS) : formes des données (DTO). */
import type { AssignmentKind, LessonType } from "@/domains/academy";

export interface LessonResourceDTO {
  id: string;
  title: string;
  url: string;
  kind: "PDF" | "LIEN" | "IMAGE" | "VIDEO";
}

export interface LessonDTO {
  id: string;
  title: string;
  type: LessonType;
  /** Vidéo, PDF ou lien (https) */
  url?: string;
  /** Contenu texte de la leçon */
  content?: string;
  durationMin?: number;
  resources: LessonResourceDTO[];
}

export interface CourseModuleDTO {
  id: string;
  title: string;
  description?: string;
  objectives?: string;
  prerequisites?: string;
  imageUrl?: string;
  level?: "DEBUTANT" | "INTERMEDIAIRE" | "AVANCE";
  published: boolean;
  opensAt?: string;
  lessons: LessonDTO[];
}

export interface LiveSessionDTO {
  id: string;
  courseId: string;
  title: string;
  startsAt: string;
  durationMin: number;
  /** Lien Google Meet / Zoom / Jitsi / Teams (https) */
  link: string;
  notes?: string;
}

export interface QuizQuestionDTO {
  id: string;
  text: string;
  options: string[];
  /** Bonne réponse : renvoyée au formateur seulement (jamais à l'apprenant avant correction) */
  correctIndex?: number;
}

export interface AssignmentDTO {
  id: string;
  courseId: string;
  moduleId?: string;
  kind: AssignmentKind;
  title: string;
  instructions: string;
  dueAt?: string;
  maxScore: number;
  questions?: QuizQuestionDTO[];
  createdAt: string;
}

export type SubmissionStatus = "RENDU" | "CORRIGE";

export interface SubmissionDTO {
  id: string;
  assignmentId: string;
  courseId: string;
  userId: string;
  studentName: string;
  answerText?: string;
  link?: string;
  quizAnswers?: number[];
  submittedAt: string;
  late: boolean;
  status: SubmissionStatus;
  score?: number;
  maxScore: number;
  feedback?: string;
  gradedAt?: string;
  /** Quiz corrigé automatiquement */
  autoGraded?: boolean;
}

/** Vue formateur d'une formation */
export interface TrainerClassroomDTO {
  modules: CourseModuleDTO[];
  sessions: LiveSessionDTO[];
  assignments: AssignmentDTO[];
}

/** Vue apprenant (salle de classe) */
export interface ClassroomDTO {
  course: {
    id: string;
    title: string;
    instructorName: string;
    category?: string;
    startAt?: string;
    nextModuleOpensAt?: string;
    canParticipate: boolean;
  };
  modules: CourseModuleDTO[];
  completedLessonIds: string[];
  progressPercent: number;
  sessions: LiveSessionDTO[];
  assignments: (AssignmentDTO & { mySubmission?: SubmissionDTO })[];
  /** Seuil de réussite des quiz (réglage Academy) */
  passingPercent: number;
  certificateId?: string;
}

/** Fiche d'un apprenant (formateur) */
export interface StudentFileDTO {
  enrollmentId: string;
  courseId: string;
  courseTitle: string;
  name: string;
  phone?: string;
  email?: string;
  region?: string;
  enrolledAt: string;
  paymentStatus: string;
  progressPercent: number;
  completedLessons: number;
  totalLessons: number;
  certificateId?: string;
  submissions: (SubmissionDTO & { assignmentTitle: string; kind: AssignmentKind })[];
  /** Moyenne des travaux corrigés, ramenée sur 20 */
  averageScore?: number;
}
