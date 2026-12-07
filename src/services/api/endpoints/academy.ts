/**
 * Academy — côté apprenant et catalogue admin (domaine c). Voir contract/domains/academy.ts.
 * Le catalogue public (GET /api/courses) reste dans `catalogApi.listCourses()`.
 * Chaque réponse passe par un mappeur (../mappers/academy.ts) : l'interface reçoit toujours la forme du contrat.
 */
import type { CourseWriteDTO } from "../contract/domains/academy";
import { request } from "../transport";
import { f, mapped, shape } from "../mappers/core";
import { toEnrollResult, toMyEnrollment, toTrainerCourse } from "../mappers/academy";

export type { CourseWriteDTO, EnrollResultDTO, MyEnrollmentDTO, TrainerCourseDTO } from "../contract/domains/academy";

const id = (v: string) => encodeURIComponent(v);

const courseList = shape({ courses: f.list(toTrainerCourse), count: f.num() });
const oneCourse = shape({ course: f.obj(toTrainerCourse) });

export const academyApi = {
  /** POST /api/courses/enroll — 401 sans session, 409 si déjà inscrit (corps : `enrollmentId`). */
  enroll(courseId: string) {
    return mapped(request("POST", "/api/courses/enroll", { body: { courseId } }), toEnrollResult);
  },
  /** GET /api/courses/my-enrollments — inscriptions de l'utilisateur connecté (« Mes formations »). */
  myEnrollments() {
    return mapped(
      request("GET", "/api/courses/my-enrollments"),
      shape({ enrollments: f.list(toMyEnrollment), count: f.num() }),
    );
  },
};

/** Écritures admin sur le catalogue (POST / PUT / DELETE /api/courses). */
export const adminCoursesApi = {
  /** Toutes les formations (publiées et brouillons) ; `ownerId` pour un formateur. */
  list(ownerId?: string) {
    return mapped(request("GET", "/api/trainer/courses", { query: { ownerId } }), courseList);
  },
  create(course: CourseWriteDTO) {
    return mapped(request("POST", "/api/courses", { body: course }), oneCourse);
  },
  update(courseId: string, patch: CourseWriteDTO) {
    return mapped(request("PUT", `/api/courses/${id(courseId)}`, { body: patch }), oneCourse);
  },
  remove(courseId: string, confirmationPin: string) {
    return mapped(
      request("DELETE", `/api/courses/${id(courseId)}`, { body: { confirmationPin } }),
      shape({ id: f.str(), archived: f.optBool() }),
    );
  },
};
