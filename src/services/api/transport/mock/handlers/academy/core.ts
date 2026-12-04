/** Academy (faux serveur) : types, accès et réglages communs. */
import { courseDeletionMode, nextCertificateNumber as nextCertificateNumberOf } from "@/domains/academy";
import { validate } from "@/shared/validation";
import type { z } from "zod";
import { audit, commit, type MockCourse, type MockDbData, type MockEnrollment, type MockUser } from "../../db";
import { fail, ok, type MockContext, type MockResponse } from "../../router";
import { currentTrainerPercent } from "../baremes/state";

/* ------------------------------------------------------------------ */
/* Formes stockées propres au domaine (champs ajoutés aux collections)  */
/* ------------------------------------------------------------------ */

/** Champs propres au domaine : déclarés dans db.ts (MockCourse, MockEnrollment, MockDbData). */
export type AcademyCourse = MockCourse;
export type AcademyEnrollment = MockEnrollment;
export type AcademyDb = MockDbData;

export const DAY = 24 * 60 * 60 * 1000;
/** Part formateur en vigueur (%) : barème Academy daté (Paramètres → Barèmes). */
export const trainerShare = (data: MockDbData) => currentTrainerPercent(data);
/** Part figée dans l'inscription à sa création (sinon, inscription ancienne : part en vigueur). */
export const enrollmentShare = (data: MockDbData, e: MockEnrollment) => e.trainerPercent ?? trainerShare(data);
/* ------------------------------------------------------------------ */
/* Outils                                                              */
/* ------------------------------------------------------------------ */

export function invalid(errors: Record<string, string>): MockResponse {
  const first = Object.values(errors)[0] || "Données invalides.";
  return fail(400, first, { fieldErrors: errors });
}

export function parse<S extends z.ZodTypeAny>(
  schema: S,
  body: unknown,
): { data: z.output<S> } | { error: MockResponse } {
  const res = validate(schema, body);
  return res.ok ? { data: res.data } : { error: invalid(res.errors) };
}

export const isAdmin = (ctx: MockContext) => ctx.session?.role === "ADMIN";
export const courses = (ctx: MockContext) => ctx.db.courses as AcademyCourse[];
export const enrollments = (ctx: MockContext) => ctx.db.enrollments as AcademyEnrollment[];

/** « 25 heures », « 36 h », « 4 semaines » → heures (0 si inconnu). */
export function hoursOf(duration: string): number {
  const m = /(\d+(?:[.,]\d+)?)\s*(h|heure|hr)/i.exec(duration);
  if (m) return Math.round(Number(m[1].replace(",", ".")));
  const w = /(\d+)\s*semaine/i.exec(duration);
  if (w) return Number(w[1]) * 10;
  const j = /(\d+)\s*jour/i.exec(duration);
  if (j) return Number(j[1]) * 6;
  return 0;
}

export function trainerProfileRow(data: MockDbData, userId: string) {
  return data.profiles.find((p) => p.user_id === userId && p.profile_type === "FORMATEUR");
}

/** Réglage Academy (Admin → Paramètres → Academy et certificats), sinon la valeur par défaut. */
export function academySetting<T>(data: MockDbData, key: string, fallback: T): T {
  const v = (data.config?.site as { academy?: Record<string, unknown> } | null)?.academy?.[key];
  return v === undefined || v === null || v === "" ? fallback : (v as T);
}

/** Titre imprimé sous la signature : celui que le formateur emploie dans sa présentation (rien n'est deviné). */
export function instructorTitleOf(data: MockDbData, ownerId?: string): string {
  const bio = String((ownerId && trainerProfileRow(data, ownerId)?.bio) || "");
  if (/\bformatrice\b/i.test(bio)) return "Formatrice";
  if (/\bformateur\b/i.test(bio)) return "Formateur";
  return "Formation SEN AURA Academy";
}
export function instructorNameOf(data: MockDbData, owner: MockUser | undefined): string {
  if (!owner) return "SEN AURA Academy";
  return trainerProfileRow(data, owner.id)?.display_name || owner.fullName;
}

/** Formation lisible / modifiable par la session (propriétaire ou admin). */
export function ownCourse(ctx: MockContext, id: string): { course: AcademyCourse } | { error: MockResponse } {
  const course = courses(ctx).find((c) => c.id === id);
  if (!course) return { error: fail(404, "Formation introuvable.") };
  if (!isAdmin(ctx) && course.ownerId !== ctx.user!.id)
    return { error: fail(403, "Cette formation appartient à un autre formateur.") };
  return { course };
}

export function ownEnrollment(
  ctx: MockContext,
  id: string,
): { enrollment: AcademyEnrollment } | { error: MockResponse } {
  const enrollment = enrollments(ctx).find((e) => e.id === id);
  if (!enrollment) return { error: fail(404, "Inscription introuvable.") };
  const course = ctx.db.courses.find((c) => c.id === enrollment.courseId);
  if (!isAdmin(ctx) && course?.ownerId !== ctx.user!.id)
    return { error: fail(403, "Cet apprenant n'est pas inscrit à l'une de vos formations.") };
  return { enrollment };
}

/** Sans inscription : suppression définitive ; avec au moins une inscription : archivage (`archived: true`). */
export function deleteCourse(ctx: MockContext, course: AcademyCourse): MockResponse {
  const mode = courseDeletionMode(ctx.db.enrollments.filter((e) => e.courseId === course.id).length);
  if (mode === "archiver") {
    course.archivedAt ??= new Date().toISOString();
    course.status = "BROUILLON";
  } else ctx.db.courses = ctx.db.courses.filter((c) => c.id !== course.id);
  audit(ctx.user!.id, "COURSE_DELETED", course.id, `${course.title}${mode === "archiver" ? " (archivée)" : ""}`);
  commit();
  return ok(mode === "archiver" ? { id: course.id, archived: true } : { id: course.id });
}

/** Numéro de certificat unique : SAT-CERT-<année>-<NNNN>. */
export function nextCertificateNumber(data: MockDbData): string {
  return nextCertificateNumberOf(data.enrollments.map((e) => e.certificateId));
}
