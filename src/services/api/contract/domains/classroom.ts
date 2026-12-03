/**
 * Contrat API — Academy, salle de classe (LMS). Domaine academy (futur academy-service).
 * Formateur : structure (modules → leçons → ressources), séances en direct (Meet / Zoom / Jitsi / Teams),
 * devoirs / exercices / quiz, corrections, fiche de chaque apprenant.
 * Apprenant inscrit (payé ou gratuit) : suit les leçons, rejoint les séances, rend ses travaux, voit ses notes.
 *
 * Médias des formateurs : téléversés dans les dossiers « sen_aura_academy_* », stockés par le backend sur le compte
 * Cloudinary de l'Academy (voir contract/media.ts → MEDIA_STORAGE), séparé de celui de la boutique.
 * Les schémas zod sont LA règle de validation (formulaires ET serveur ; requêtes SQL paramétrées).
 */
import type { EndpointSpec } from "../endpoints";
import { futureDate, httpsUrl, intRange, longText, oneOf, shortText, z } from "@/shared/validation";
import { checkMeetingLink, type AssignmentKind, type LessonType } from "@/domains/academy";

const OWNER = "c-academy-formateur" as const;
const E401 = { status: 401, when: "Pas de session valide" };
const E403 = {
  status: 403,
  when: "Formation d'un autre formateur, apprenant non inscrit / non payé, ou jeton « Voir comme »",
};
const E400 = { status: 400, when: "Requête invalide : `{ error, fieldErrors }` (un message par champ)" };
const E404 = { status: 404, when: "Formation, séance, devoir ou rendu introuvable" };

/* ---------------- Données ---------------- */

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
  course: { id: string; title: string; instructorName: string; category?: string };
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

/* ---------------- Validation ---------------- */

const optionalId = z
  .string()
  .trim()
  .regex(/^[A-Za-z0-9._-]{1,60}$/, "Identifiant invalide.")
  .optional();

/**
 * Lien d'un média de cours : https (Cloudinary, YouTube, site), ou fichier téléversé en mode démo
 * (data: image / vidéo / PDF, blob: local). Tout autre schéma (javascript:, http:…) est refusé.
 */
const SAFE_MEDIA =
  /^(https:\/\/[^\s]+|data:(image\/(png|jpeg|webp|gif)|video\/(mp4|webm|quicktime)|application\/pdf);base64,[A-Za-z0-9+/=]+|blob:https?:\/\/[^\s]+)$/;
const mediaUrl = (label: string, required = false) => {
  const u = z
    .string()
    .trim()
    .max(15_000_000, `${label} est trop volumineux.`)
    .refine((v) => SAFE_MEDIA.test(v), `${label} doit commencer par https:// (ou être un fichier téléversé).`);
  return required ? u : z.union([z.literal("").transform(() => undefined), u]).optional();
};

const resourceSchema = z.object({
  id: optionalId,
  title: shortText("Le titre de la ressource", { min: 2, max: 120 }),
  url: mediaUrl("Le lien de la ressource", true),
  kind: oneOf(["PDF", "LIEN", "IMAGE", "VIDEO"] as const, "Le type de ressource"),
});

const lessonSchema = z
  .object({
    id: optionalId,
    title: shortText("Le titre de la leçon", { min: 2, max: 140 }),
    type: oneOf(["VIDEO", "TEXTE", "PDF", "LIEN"] as const, "Le type de leçon"),
    url: mediaUrl("Le lien de la leçon"),
    content: longText("Le contenu", { required: false, max: 8000 }).optional(),
    durationMin: intRange("La durée", 0, 600).optional(),
    resources: z.array(resourceSchema).max(10, "10 ressources maximum par leçon.").default([]),
  })
  .superRefine((l, ctx) => {
    if (l.type === "TEXTE" && !l.content?.trim())
      ctx.addIssue({ code: "custom", path: ["content"], message: "Écrivez le contenu de la leçon." });
    if (l.type !== "TEXTE" && !l.url)
      ctx.addIssue({
        code: "custom",
        path: ["url"],
        message: "Ajoutez le lien de la vidéo, du PDF ou de la page (https://).",
      });
  });

export const modulesSaveSchema = z.object({
  modules: z
    .array(
      z.object({
        id: optionalId,
        title: shortText("Le titre du module", { min: 2, max: 120 }),
        lessons: z.array(lessonSchema).max(40, "40 leçons maximum par module."),
      }),
    )
    .max(30, "30 modules maximum."),
});
export type ModulesSaveInput = z.infer<typeof modulesSaveSchema>;

export const sessionCreateSchema = z.object({
  title: shortText("Le titre de la séance", { min: 3, max: 120 }),
  startsAt: futureDate("La date de la séance"),
  durationMin: intRange("La durée", 15, 480),
  link: z
    .string({ message: "Le lien de la séance est obligatoire." })
    .trim()
    .max(500, "Le lien est trop long.")
    .superRefine((v, ctx) => {
      const err = checkMeetingLink(v);
      if (err) ctx.addIssue({ code: "custom", message: err });
    }),
  notes: longText("Les consignes", { required: false, max: 600 }).optional(),
});
export type SessionCreateInput = z.infer<typeof sessionCreateSchema>;

const questionSchema = z
  .object({
    id: optionalId,
    text: shortText("La question", { min: 3, max: 300 }),
    options: z
      .array(shortText("La réponse", { min: 1, max: 200 }))
      .min(2, "Au moins 2 réponses.")
      .max(6, "6 réponses maximum."),
    correctIndex: intRange("La bonne réponse", 0, 5),
  })
  .refine((q) => q.correctIndex < q.options.length, {
    message: "Choisissez la bonne réponse parmi les propositions.",
    path: ["correctIndex"],
  });

export const assignmentCreateSchema = z
  .object({
    kind: oneOf(["DEVOIR", "EXERCICE", "QUIZ"] as const, "Le type"),
    title: shortText("Le titre", { min: 3, max: 140 }),
    instructions: longText("Les consignes", { min: 10, max: 3000 }),
    moduleId: optionalId,
    dueAt: futureDate("La date limite").optional(),
    maxScore: intRange("Le barème", 1, 100).default(20),
    questions: z.array(questionSchema).max(30, "30 questions maximum.").optional(),
  })
  .superRefine((a, ctx) => {
    if (a.kind === "QUIZ" && !a.questions?.length)
      ctx.addIssue({ code: "custom", path: ["questions"], message: "Ajoutez au moins une question au quiz." });
  });
export type AssignmentCreateInput = z.infer<typeof assignmentCreateSchema>;

export const submissionSchema = z.object({
  answerText: longText("Votre réponse", { required: false, max: 6000 }).optional(),
  link: httpsUrl("Le lien de votre travail"),
  quizAnswers: z
    .array(intRange("La réponse", 0, 9))
    .max(30)
    .optional(),
});
export type SubmissionInput = z.infer<typeof submissionSchema>;

export const gradeSchema = z.object({
  score: z.coerce
    .number({ message: "La note doit être un nombre." })
    .min(0, "La note ne peut pas être négative.")
    .max(100, "Note trop élevée."),
  feedback: longText("L'appréciation", { required: false, max: 1500 }).optional(),
});
export type GradeInput = z.infer<typeof gradeSchema>;

/* ---------------- Routes ---------------- */

const spec = (e: Omit<EndpointSpec, "status" | "owner">): EndpointSpec => ({ ...e, status: "done", owner: OWNER });
const TRAINER = ["FORMATEUR"] as EndpointSpec["auth"];

export const CLASSROOM_ENDPOINTS: EndpointSpec[] = [
  spec({
    id: "classroom.trainer.get",
    method: "GET",
    path: "/api/trainer/courses/:id/classroom",
    auth: TRAINER,
    response: "{ classroom: TrainerClassroomDTO } — quiz avec bonnes réponses",
    errors: [E401, E403, E404],
  }),
  spec({
    id: "classroom.trainer.modules",
    method: "PUT",
    path: "/api/trainer/courses/:id/modules",
    auth: TRAINER,
    request:
      "modulesSaveSchema { modules: [{ id?, title, lessons: [{ id?, title, type, url?, content?, durationMin?, resources[] }] }] } — remplace la structure",
    response: "{ modules: CourseModuleDTO[] } (identifiants attribués aux nouveaux éléments)",
    errors: [E400, E401, E403, E404],
    notes: "Les progressions des apprenants sont recalculées (leçons supprimées retirées).",
  }),
  spec({
    id: "classroom.trainer.sessionCreate",
    method: "POST",
    path: "/api/trainer/courses/:id/sessions",
    auth: TRAINER,
    request:
      "sessionCreateSchema { title, startsAt (futur), durationMin 15–480, link (Meet/Zoom/Jitsi/Teams, https), notes? }",
    response: "{ session: LiveSessionDTO } (201)",
    errors: [E400, E401, E403, E404],
  }),
  spec({
    id: "classroom.trainer.sessionDelete",
    method: "DELETE",
    path: "/api/trainer/sessions/:id",
    auth: TRAINER,
    response: "{ id }",
    errors: [E401, E403, E404],
  }),
  spec({
    id: "classroom.trainer.assignmentCreate",
    method: "POST",
    path: "/api/trainer/courses/:id/assignments",
    auth: TRAINER,
    request:
      "assignmentCreateSchema { kind DEVOIR|EXERCICE|QUIZ, title, instructions, moduleId?, dueAt?, maxScore 1–100 (20), questions[] (quiz) }",
    response: "{ assignment: AssignmentDTO } (201)",
    errors: [E400, E401, E403, E404],
  }),
  spec({
    id: "classroom.trainer.assignmentDelete",
    method: "DELETE",
    path: "/api/trainer/assignments/:id",
    auth: TRAINER,
    response: "{ id }",
    errors: [E401, E403, E404, { status: 409, when: "Des apprenants ont déjà rendu ce travail" }],
  }),
  spec({
    id: "classroom.trainer.submissions",
    method: "GET",
    path: "/api/trainer/courses/:id/submissions",
    auth: TRAINER,
    response: "{ submissions: SubmissionDTO[] } — rendus des apprenants de la formation",
    errors: [E401, E403, E404],
  }),
  spec({
    id: "classroom.trainer.grade",
    method: "PUT",
    path: "/api/trainer/submissions/:id/grade",
    auth: TRAINER,
    request: "gradeSchema { score (0–barème), feedback? }",
    response: "{ submission: SubmissionDTO }",
    errors: [E400, E401, E403, E404],
  }),
  spec({
    id: "classroom.trainer.studentFile",
    method: "GET",
    path: "/api/trainer/enrollments/:id/file",
    auth: TRAINER,
    response: "{ file: StudentFileDTO }",
    errors: [E401, E403, E404],
    notes: "Téléphone et e-mail uniquement pour un apprenant de SES formations.",
  }),
  spec({
    id: "classroom.get",
    method: "GET",
    path: "/api/classroom/:courseId",
    auth: "user",
    response: "{ classroom: ClassroomDTO } — sans les bonnes réponses des quiz non passés",
    errors: [E401, E403, E404],
  }),
  spec({
    id: "classroom.lessonComplete",
    method: "POST",
    path: "/api/classroom/:courseId/lessons/:lessonId/complete",
    auth: "user",
    response: "{ progressPercent, completedLessonIds, certificateId? }",
    errors: [E401, E403, E404],
    notes:
      "La progression ne diminue jamais. À 100 %, certificat délivré automatiquement si le réglage Academy l'autorise.",
  }),
  spec({
    id: "classroom.submit",
    method: "POST",
    path: "/api/classroom/assignments/:id/submit",
    auth: "user",
    request: "submissionSchema { answerText?, link? (https), quizAnswers? }",
    response: "{ submission: SubmissionDTO } (201) — quiz corrigé immédiatement (seuil de réussite Academy)",
    errors: [E400, E401, E403, E404, { status: 409, when: "Quiz déjà passé, ou travail déjà corrigé" }],
  }),
];
