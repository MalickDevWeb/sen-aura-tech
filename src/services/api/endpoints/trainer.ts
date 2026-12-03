/**
 * Espace formateur (domaine c) : SES formations, SES inscrits, certificats, profil, honoraires.
 * Voir contract/domains/academy.ts. Les erreurs 400 portent `fieldErrors` (mêmes schémas que les formulaires).
 */
import type {
  CourseWriteDTO,
  TrainerCourseDTO,
  TrainerEarningsDTO,
  TrainerEnrollmentDTO,
  TrainerPayoutDTO,
  TrainerProfileDTO,
  VerifiedCertificateDTO,
} from "../contract/domains/academy";
import { request } from "../transport";

export type {
  CourseWriteDTO,
  TrainerCourseDTO,
  TrainerEarningsDTO,
  TrainerEnrollmentDTO,
  TrainerPayoutDTO,
  TrainerProfileDTO,
} from "../contract/domains/academy";

/** Corps d'erreur 400 : un message par champ. */
export type FieldErrorsBody = { fieldErrors?: Record<string, string> };

export const trainerApi = {
  listCourses() {
    return request<{ courses: TrainerCourseDTO[]; count: number }>("GET", "/api/trainer/courses");
  },
  createCourse(course: CourseWriteDTO & { mediaType?: "image" | "video" }) {
    return request<{ course: TrainerCourseDTO } & FieldErrorsBody>("POST", "/api/trainer/courses", { body: course });
  },
  updateCourse(id: string, patch: CourseWriteDTO & { mediaType?: "image" | "video" }) {
    return request<{ course: TrainerCourseDTO } & FieldErrorsBody>(
      "PUT",
      `/api/trainer/courses/${encodeURIComponent(id)}`,
      { body: patch },
    );
  },
  deleteCourse(id: string) {
    return request<{ id: string }>("DELETE", `/api/trainer/courses/${encodeURIComponent(id)}`);
  },

  listStudents(courseId?: string) {
    return request<{ enrollments: TrainerEnrollmentDTO[]; count: number }>("GET", "/api/trainer/students", {
      query: { courseId },
    });
  },
  updateProgress(enrollmentId: string, progressPercent: number) {
    return request<{ enrollment: TrainerEnrollmentDTO } & FieldErrorsBody>(
      "PUT",
      `/api/trainer/enrollments/${encodeURIComponent(enrollmentId)}`,
      {
        body: { progressPercent },
      },
    );
  },
  issueCertificate(enrollmentId: string, mention?: string) {
    return request<{ certificate: VerifiedCertificateDTO; enrollment: TrainerEnrollmentDTO } & FieldErrorsBody>(
      "POST",
      `/api/trainer/enrollments/${encodeURIComponent(enrollmentId)}/certificate`,
      { body: mention ? { mention } : {} },
    );
  },

  getProfile() {
    return request<{ profile: TrainerProfileDTO }>("GET", "/api/trainer/profile");
  },
  updateProfile(profile: Partial<Omit<TrainerProfileDTO, "status">>) {
    return request<{ profile: TrainerProfileDTO } & FieldErrorsBody>("PUT", "/api/trainer/profile", { body: profile });
  },

  getEarnings() {
    return request<{ earnings: TrainerEarningsDTO }>("GET", "/api/trainer/earnings");
  },
  requestPayout(body: { amountFCFA: number; method: TrainerPayoutDTO["method"]; phone: string }) {
    return request<{ payout: TrainerPayoutDTO } & FieldErrorsBody>("POST", "/api/trainer/payouts/request", { body });
  },
};
