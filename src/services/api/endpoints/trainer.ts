/**
 * Espace formateur (domaine c) : SES formations, SES inscrits, certificats, profil, honoraires.
 * Voir contract/domains/academy.ts. Les erreurs 400 portent `fieldErrors` (mêmes schémas que les formulaires) :
 * elles passent telles quelles (mapped), le champ figure dans les enveloppes pour que les écrans le lisent.
 * Chaque réponse passe par un mappeur (../mappers/academy.ts).
 */
import type { CourseWriteDTO, TrainerPayoutDTO, TrainerProfileDTO } from "../contract/domains/academy";
import { request } from "../transport";
import { f, mapped, shape } from "../mappers/core";
import {
  toTrainerCourse,
  toTrainerEarnings,
  toTrainerEnrollment,
  toTrainerPayout,
  toTrainerProfile,
  toVerifiedCertificate,
} from "../mappers/academy";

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

const enc = encodeURIComponent;
/** Présent seulement sur une erreur 400 (corps transmis tel quel). */
const fieldErrors = f.optStrRecord();

const oneCourse = shape({ course: f.obj(toTrainerCourse), fieldErrors });
const oneEnrollment = shape({ enrollment: f.obj(toTrainerEnrollment), fieldErrors });
const oneProfile = shape({ profile: f.obj(toTrainerProfile), fieldErrors });

export const trainerApi = {
  listCourses() {
    return mapped(request("GET", "/api/trainer/courses"), shape({ courses: f.list(toTrainerCourse), count: f.num() }));
  },
  createCourse(course: CourseWriteDTO & { mediaType?: "image" | "video" }) {
    return mapped(request("POST", "/api/trainer/courses", { body: course }), oneCourse);
  },
  updateCourse(id: string, patch: CourseWriteDTO & { mediaType?: "image" | "video" }) {
    return mapped(request("PUT", `/api/trainer/courses/${enc(id)}`, { body: patch }), oneCourse);
  },
  updateWhatsAppGroup(id: string, whatsappGroupUrl: string) {
    return mapped(
      request("PUT", `/api/trainer/courses/${enc(id)}/whatsapp-group`, { body: { whatsappGroupUrl } }),
      oneCourse,
    );
  },
  deleteCourse(id: string) {
    // archived : la formation avait des inscrits, elle est archivée au lieu d'être supprimée.
    return mapped(request("DELETE", `/api/trainer/courses/${enc(id)}`), shape({ id: f.str(), archived: f.optBool() }));
  },

  listStudents(courseId?: string) {
    return mapped(
      request("GET", "/api/trainer/students", { query: { courseId } }),
      shape({ enrollments: f.list(toTrainerEnrollment), count: f.num() }),
    );
  },
  updateProgress(enrollmentId: string, progressPercent: number) {
    return mapped(
      request("PUT", `/api/trainer/enrollments/${enc(enrollmentId)}`, { body: { progressPercent } }),
      oneEnrollment,
    );
  },
  issueCertificate(enrollmentId: string, mention?: string) {
    return mapped(
      request("POST", `/api/trainer/enrollments/${enc(enrollmentId)}/certificate`, {
        body: mention ? { mention } : {},
      }),
      shape({ certificate: f.obj(toVerifiedCertificate), enrollment: f.obj(toTrainerEnrollment), fieldErrors }),
    );
  },
  revokeCertificate(enrollmentId: string, resetProgress = false) {
    return mapped(
      request("POST", `/api/trainer/enrollments/${enc(enrollmentId)}/certificate/revoke`, {
        body: { resetProgress },
      }),
      oneEnrollment,
    );
  },

  getProfile() {
    return mapped(request("GET", "/api/trainer/profile"), shape({ profile: f.obj(toTrainerProfile) }));
  },
  updateProfile(profile: Partial<Omit<TrainerProfileDTO, "status">>) {
    return mapped(request("PUT", "/api/trainer/profile", { body: profile }), oneProfile);
  },

  getEarnings() {
    return mapped(request("GET", "/api/trainer/earnings"), shape({ earnings: f.obj(toTrainerEarnings) }));
  },
  requestPayout(body: { amountFCFA: number; method: TrainerPayoutDTO["method"]; phone: string }) {
    return mapped(
      request("POST", "/api/trainer/payouts/request", { body }),
      shape({ payout: f.obj(toTrainerPayout), fieldErrors }),
    );
  },
};
