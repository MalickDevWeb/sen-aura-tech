/**
 * Academy — salle de classe (contrat : contract/domains/classroom.ts).
 * Chaque réponse passe par un mappeur (../mappers/classroom.ts). Les erreurs 400 portent `fieldErrors`
 * (un message par champ) : elles passent telles quelles, le champ figure dans les enveloppes des écritures.
 */
import type {
  AssignmentCreateInput,
  GradeInput,
  ModulesSaveInput,
  SessionCreateInput,
  SubmissionInput,
} from "../contract/domains/classroom";
import { request } from "../transport";
import { f, mapped, shape } from "../mappers/core";
import {
  toAssignment,
  toClassroom,
  toCourseModule,
  toLiveSession,
  toStudentFile,
  toSubmission,
  toTrainerClassroom,
} from "../mappers/classroom";

const enc = encodeURIComponent;
/** Présent seulement sur une erreur 400 (corps transmis tel quel). */
const fieldErrors = f.optStrRecord();
const removed = shape({ id: f.str() });
const oneSubmission = shape({ submission: f.obj(toSubmission), fieldErrors });

export const classroomApi = {
  /* Formateur */
  trainerClassroom(courseId: string) {
    return mapped(
      request("GET", `/api/trainer/courses/${enc(courseId)}/classroom`),
      shape({ classroom: f.obj(toTrainerClassroom) }),
    );
  },
  saveModules(courseId: string, input: ModulesSaveInput) {
    return mapped(
      request("PUT", `/api/trainer/courses/${enc(courseId)}/modules`, { body: input }),
      shape({ modules: f.list(toCourseModule), fieldErrors }),
    );
  },
  createSession(courseId: string, input: SessionCreateInput) {
    return mapped(
      request("POST", `/api/trainer/courses/${enc(courseId)}/sessions`, { body: input }),
      shape({ session: f.obj(toLiveSession), fieldErrors }),
    );
  },
  deleteSession(id: string) {
    return mapped(request("DELETE", `/api/trainer/sessions/${enc(id)}`), removed);
  },
  createAssignment(courseId: string, input: AssignmentCreateInput) {
    return mapped(
      request("POST", `/api/trainer/courses/${enc(courseId)}/assignments`, { body: input }),
      shape({ assignment: f.obj(toAssignment), fieldErrors }),
    );
  },
  deleteAssignment(id: string) {
    return mapped(request("DELETE", `/api/trainer/assignments/${enc(id)}`), removed);
  },
  submissions(courseId: string) {
    return mapped(
      request("GET", `/api/trainer/courses/${enc(courseId)}/submissions`),
      shape({ submissions: f.list(toSubmission) }),
    );
  },
  grade(submissionId: string, input: GradeInput) {
    return mapped(
      request("PUT", `/api/trainer/submissions/${enc(submissionId)}/grade`, { body: input }),
      oneSubmission,
    );
  },
  studentFile(enrollmentId: string) {
    return mapped(
      request("GET", `/api/trainer/enrollments/${enc(enrollmentId)}/file`),
      shape({ file: f.obj(toStudentFile) }),
    );
  },
  /* Apprenant */
  classroom(courseId: string) {
    return mapped(request("GET", `/api/classroom/${enc(courseId)}`), shape({ classroom: f.obj(toClassroom) }));
  },
  completeLesson(courseId: string, lessonId: string) {
    return mapped(
      request("POST", `/api/classroom/${enc(courseId)}/lessons/${enc(lessonId)}/complete`),
      shape({ progressPercent: f.num(), completedLessonIds: f.strList(), certificateId: f.optStr() }),
    );
  },
  submit(assignmentId: string, input: SubmissionInput) {
    return mapped(
      request("POST", `/api/classroom/assignments/${enc(assignmentId)}/submit`, { body: input }),
      oneSubmission,
    );
  },
};
