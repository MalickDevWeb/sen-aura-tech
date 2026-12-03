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
// Point d'entrée : DTO, schémas et routes rangés dans ./classroom/
export type {
  LessonResourceDTO,
  LessonDTO,
  CourseModuleDTO,
  LiveSessionDTO,
  QuizQuestionDTO,
  AssignmentDTO,
  SubmissionStatus,
  SubmissionDTO,
  TrainerClassroomDTO,
  ClassroomDTO,
  StudentFileDTO,
} from "./classroom/dtos";
export type {
  ModulesSaveInput,
  SessionCreateInput,
  AssignmentCreateInput,
  SubmissionInput,
  GradeInput,
} from "./classroom/schemas";
export {
  modulesSaveSchema,
  sessionCreateSchema,
  assignmentCreateSchema,
  submissionSchema,
  gradeSchema,
} from "./classroom/schemas";
export { CLASSROOM_ENDPOINTS } from "./classroom/endpoints";
