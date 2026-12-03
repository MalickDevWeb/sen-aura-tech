/**
 * Academy — côté apprenant et catalogue admin (domaine c). Voir contract/domains/academy.ts.
 * Le catalogue public (GET /api/courses) reste dans `catalogApi.listCourses()`.
 */
import type { CourseWriteDTO, MyEnrollmentDTO, TrainerCourseDTO } from "../contract/domains/academy";
import { request } from "../transport";

export type { CourseWriteDTO, MyEnrollmentDTO, TrainerCourseDTO } from "../contract/domains/academy";

export interface EnrollResultDTO {
  enrollmentId: string;
  enrollment: MyEnrollmentDTO;
  message?: string;
}

export const academyApi = {
  /** POST /api/courses/enroll — 401 sans session, 409 si déjà inscrit (corps : `enrollmentId`). */
  enroll(courseId: string) {
    return request<EnrollResultDTO>("POST", "/api/courses/enroll", { body: { courseId } });
  },
  /** GET /api/courses/my-enrollments — inscriptions de l'utilisateur connecté (« Mes formations »). */
  myEnrollments() {
    return request<{ enrollments: MyEnrollmentDTO[]; count: number }>("GET", "/api/courses/my-enrollments");
  },
};

/** Écritures admin sur le catalogue (POST / PUT / DELETE /api/courses). */
export const adminCoursesApi = {
  /** Toutes les formations (publiées et brouillons) ; `ownerId` pour un formateur. */
  list(ownerId?: string) {
    return request<{ courses: TrainerCourseDTO[]; count: number }>("GET", "/api/trainer/courses", {
      query: { ownerId },
    });
  },
  create(course: CourseWriteDTO) {
    return request<{ course: TrainerCourseDTO }>("POST", "/api/courses", { body: course });
  },
  update(id: string, patch: CourseWriteDTO) {
    return request<{ course: TrainerCourseDTO }>("PUT", `/api/courses/${encodeURIComponent(id)}`, { body: patch });
  },
  remove(id: string) {
    return request<{ id: string }>("DELETE", `/api/courses/${encodeURIComponent(id)}`);
  },
};
