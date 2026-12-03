/** Academy — salle de classe (contrat : contract/domains/classroom.ts). */
import type {
  AssignmentCreateInput,
  AssignmentDTO,
  ClassroomDTO,
  CourseModuleDTO,
  GradeInput,
  LiveSessionDTO,
  ModulesSaveInput,
  SessionCreateInput,
  StudentFileDTO,
  SubmissionDTO,
  SubmissionInput,
  TrainerClassroomDTO,
} from "../contract/domains/classroom";
import { request } from "../transport";

const enc = encodeURIComponent;

export const classroomApi = {
  /* Formateur */
  trainerClassroom(courseId: string) {
    return request<{ classroom: TrainerClassroomDTO }>("GET", `/api/trainer/courses/${enc(courseId)}/classroom`);
  },
  saveModules(courseId: string, input: ModulesSaveInput) {
    return request<{ modules: CourseModuleDTO[] }>("PUT", `/api/trainer/courses/${enc(courseId)}/modules`, {
      body: input,
    });
  },
  createSession(courseId: string, input: SessionCreateInput) {
    return request<{ session: LiveSessionDTO }>("POST", `/api/trainer/courses/${enc(courseId)}/sessions`, {
      body: input,
    });
  },
  deleteSession(id: string) {
    return request<{ id: string }>("DELETE", `/api/trainer/sessions/${enc(id)}`);
  },
  createAssignment(courseId: string, input: AssignmentCreateInput) {
    return request<{ assignment: AssignmentDTO }>("POST", `/api/trainer/courses/${enc(courseId)}/assignments`, {
      body: input,
    });
  },
  deleteAssignment(id: string) {
    return request<{ id: string }>("DELETE", `/api/trainer/assignments/${enc(id)}`);
  },
  submissions(courseId: string) {
    return request<{ submissions: SubmissionDTO[] }>("GET", `/api/trainer/courses/${enc(courseId)}/submissions`);
  },
  grade(submissionId: string, input: GradeInput) {
    return request<{ submission: SubmissionDTO }>("PUT", `/api/trainer/submissions/${enc(submissionId)}/grade`, {
      body: input,
    });
  },
  studentFile(enrollmentId: string) {
    return request<{ file: StudentFileDTO }>("GET", `/api/trainer/enrollments/${enc(enrollmentId)}/file`);
  },
  /* Apprenant */
  classroom(courseId: string) {
    return request<{ classroom: ClassroomDTO }>("GET", `/api/classroom/${enc(courseId)}`);
  },
  completeLesson(courseId: string, lessonId: string) {
    return request<{ progressPercent: number; completedLessonIds: string[]; certificateId?: string }>(
      "POST",
      `/api/classroom/${enc(courseId)}/lessons/${enc(lessonId)}/complete`,
    );
  },
  submit(assignmentId: string, input: SubmissionInput) {
    return request<{ submission: SubmissionDTO }>("POST", `/api/classroom/assignments/${enc(assignmentId)}/submit`, {
      body: input,
    });
  },
};
