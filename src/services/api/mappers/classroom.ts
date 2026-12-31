/**
 * Mappeurs de la salle de classe Academy : modules → leçons → ressources, séances en direct, devoirs / quiz,
 * rendus et corrections, fiche apprenant. Contrat : contract/domains/classroom.ts.
 */
import { DEFAULT_MAX_SCORE, type AssignmentKind, type LessonType } from "@/domains/academy";
import type {
  AssignmentDTO,
  ClassroomDTO,
  CourseModuleDTO,
  LessonDTO,
  LessonResourceDTO,
  LiveSessionDTO,
  QuizQuestionDTO,
  StudentFileDTO,
  SubmissionDTO,
  SubmissionStatus,
  TrainerClassroomDTO,
} from "../contract/domains/classroom";
import { f, mapper } from "./core";

/* ---------------- Valeurs fermées (une valeur inconnue devient l'état neutre) ---------------- */

/** Ressource de type inconnu → simple lien (ouvert dans un nouvel onglet). */
const RESOURCE_KINDS: readonly LessonResourceDTO["kind"][] = ["PDF", "LIEN", "IMAGE", "VIDEO"];
/** Leçon de type inconnu → lien : l'écran propose d'ouvrir l'adresse plutôt que d'intégrer un lecteur. */
const LESSON_TYPES: readonly LessonType[] = ["VIDEO", "TEXTE", "PDF", "LIEN"];
/** Travail de type inconnu → devoir libre (jamais un quiz sans questions). */
const ASSIGNMENT_KINDS: readonly AssignmentKind[] = ["DEVOIR", "EXERCICE", "QUIZ"];
/** Jamais de fausse correction : un statut illisible reste RENDU (en attente de correction). */
const SUBMISSION_STATUSES: readonly SubmissionStatus[] = ["RENDU", "CORRIGE"];

/** Réponses d'un quiz : liste d'indices (les nombres écrits en texte sont acceptés, le reste écarté). */
const optIndexList = () =>
  f.custom((v): number[] | undefined =>
    Array.isArray(v)
      ? v
          .map((x) => (typeof x === "string" && x.trim() !== "" ? Number(x) : x))
          .filter((x): x is number => typeof x === "number" && Number.isFinite(x))
      : undefined,
  );

/* ---------------- Contenu ---------------- */

export const toLessonResource = mapper<LessonResourceDTO>({
  id: f.str(),
  title: f.str(),
  url: f.str(),
  kind: f.oneOf(RESOURCE_KINDS, "LIEN"),
});

export const toLesson = mapper<LessonDTO>({
  id: f.str(),
  title: f.str(),
  type: f.oneOf(LESSON_TYPES, "LIEN"),
  url: f.optStr(),
  content: f.optStr(),
  durationMin: f.optNum(),
  resources: f.list(toLessonResource),
});

export const toCourseModule = mapper<CourseModuleDTO>({
  id: f.str(),
  title: f.str(),
  description: f.optStr(),
  objectives: f.optStr(),
  prerequisites: f.optStr(),
  imageUrl: f.optStr(),
  level: f.optOneOf(["DEBUTANT", "INTERMEDIAIRE", "AVANCE"] as const),
  published: f.bool(true),
  opensAt: f.optDate(),
  lessons: f.list(toLesson),
});

export const toLiveSession = mapper<LiveSessionDTO>({
  id: f.str(),
  courseId: f.str(),
  title: f.str(),
  startsAt: f.date(),
  durationMin: f.num(),
  link: f.str(),
  notes: f.optStr(),
});

/* ---------------- Devoirs, quiz et rendus ---------------- */

export const toQuizQuestion = mapper<QuizQuestionDTO>({
  id: f.str(),
  text: f.str(),
  options: f.strList(),
  correctIndex: f.optNum(), // formateur uniquement
});

export const toAssignment = mapper<AssignmentDTO>({
  id: f.str(),
  courseId: f.str(),
  moduleId: f.optStr(),
  kind: f.oneOf(ASSIGNMENT_KINDS, "DEVOIR"),
  title: f.str(),
  instructions: f.str(),
  dueAt: f.optDate(),
  maxScore: f.num(DEFAULT_MAX_SCORE),
  questions: f.optList(toQuizQuestion),
  createdAt: f.date(),
});

export const toSubmission = mapper<SubmissionDTO>({
  id: f.str(),
  assignmentId: f.str(),
  courseId: f.str(),
  userId: f.str(),
  studentName: f.str(),
  answerText: f.optStr(),
  link: f.optStr(),
  quizAnswers: optIndexList(),
  submittedAt: f.date(),
  late: f.bool(),
  status: f.oneOf(SUBMISSION_STATUSES, "RENDU"),
  score: f.optNum(),
  maxScore: f.num(DEFAULT_MAX_SCORE),
  feedback: f.optStr(),
  gradedAt: f.optDate(),
  autoGraded: f.optBool(),
});

/* ---------------- Vues formateur et apprenant ---------------- */

export const toTrainerClassroom = mapper<TrainerClassroomDTO>({
  modules: f.list(toCourseModule),
  sessions: f.list(toLiveSession),
  assignments: f.list(toAssignment),
});

const toClassroomAssignment = mapper<ClassroomDTO["assignments"][number]>({
  ...toAssignment.spec,
  mySubmission: f.optObj(toSubmission),
});

export const toClassroom = mapper<ClassroomDTO>({
  course: f.obj(
    mapper<ClassroomDTO["course"]>({
      id: f.str(),
      title: f.str(),
      instructorName: f.str().from("instructor"),
      category: f.optStr(),
      startAt: f.optDate(),
      nextModuleOpensAt: f.optDate(),
      canParticipate: f.bool(),
    }),
  ),
  modules: f.list(toCourseModule),
  completedLessonIds: f.strList(),
  progressPercent: f.num(),
  sessions: f.list(toLiveSession),
  assignments: f.list(toClassroomAssignment),
  passingPercent: f.num(80), // seuil par défaut de l'Academy si le réglage manque
  certificateId: f.optStr(),
});

const toFileSubmission = mapper<StudentFileDTO["submissions"][number]>({
  ...toSubmission.spec,
  assignmentTitle: f.str(),
  kind: f.oneOf(ASSIGNMENT_KINDS, "DEVOIR"),
});

export const toStudentFile = mapper<StudentFileDTO>({
  enrollmentId: f.str(),
  courseId: f.str(),
  courseTitle: f.str(),
  name: f.str().from("studentName", "student_name"),
  phone: f.optStr(),
  email: f.optStr(),
  region: f.optStr(),
  enrolledAt: f.date().from("createdAt", "created_at"),
  // Texte libre au contrat ; illisible → EN_ATTENTE (jamais un faux « payé »).
  paymentStatus: f.str("EN_ATTENTE"),
  progressPercent: f.num(),
  completedLessons: f.num(),
  totalLessons: f.num(),
  certificateId: f.optStr(),
  submissions: f.list(toFileSubmission),
  averageScore: f.optNum(),
});
