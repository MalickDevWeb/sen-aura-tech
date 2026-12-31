/** Contrat API, salle de classe (LMS) : spécification des routes. */
import type { EndpointSpec } from "../../endpoints";

const OWNER = "c-academy-formateur" as const;
const E401 = { status: 401, when: "Pas de session valide" };
const E403 = {
  status: 403,
  when: "Formation d'un autre formateur, apprenant non inscrit / non payé, ou jeton « Voir comme »",
};
const E400 = { status: 400, when: "Requête invalide : `{ error, fieldErrors }` (un message par champ)" };
const E404 = { status: 404, when: "Formation, séance, devoir ou rendu introuvable" };
const E409_ARCHIVED = { status: 409, when: "Formation archivée : plus modifiable (FormationArchiveeFigee)" };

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
      "modulesSaveSchema { modules: [{ id?, title, published?, opensAt?, lessons: [{ id?, title, type, url?, content?, durationMin?, resources[] }] }] } — remplace la structure",
    response: "{ modules: CourseModuleDTO[] } (identifiants attribués aux nouveaux éléments)",
    errors: [E400, E401, E403, E404, E409_ARCHIVED],
    notes:
      "Les modules brouillons restent visibles au formateur/admin seulement. Un module publié avec opensAt futur reste inaccessible jusqu'à cette date. Les progressions des apprenants sont recalculées.",
  }),
  spec({
    id: "classroom.trainer.sessionCreate",
    method: "POST",
    path: "/api/trainer/courses/:id/sessions",
    auth: TRAINER,
    request:
      "sessionCreateSchema { title, startsAt (futur), durationMin 15–480, link (Meet/Zoom/Jitsi/Teams, https), notes? }",
    response: "{ session: LiveSessionDTO } (201)",
    errors: [E400, E401, E403, E404, E409_ARCHIVED],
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
    response: "{ classroom: ClassroomDTO } — modules publiés ouverts seulement ; canParticipate=false avant startAt",
    errors: [E401, E403, E404],
  }),
  spec({
    id: "classroom.lessonComplete",
    method: "POST",
    path: "/api/classroom/:courseId/lessons/:lessonId/complete",
    auth: "user",
    response: "{ progressPercent, completedLessonIds, certificateId? }",
    errors: [E401, E403, E404, { status: 409, when: "Formation pas encore commencée" }],
    notes:
      "Les leçons ne sont lisibles qu'après ouverture du module. Avant startAt, le contenu ouvert reste en lecture seule. Les modules brouillons et programmés ne sont pas exposés à l'apprenant.",
  }),
  spec({
    id: "classroom.submit",
    method: "POST",
    path: "/api/classroom/assignments/:id/submit",
    auth: "user",
    request: "submissionSchema { answerText?, link? (https), quizAnswers? }",
    response: "{ submission: SubmissionDTO } (201) — quiz corrigé immédiatement (seuil de réussite Academy)",
    errors: [
      E400,
      E401,
      E403,
      E404,
      { status: 409, when: "Formation pas encore commencée, quiz déjà passé, ou travail déjà corrigé" },
    ],
  }),
];
