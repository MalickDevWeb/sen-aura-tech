/** Academy, côté apprenant : catalogue, inscriptions, progression. */
import { initialEnrollmentStatus } from "@/domains/academy";
import type { MyEnrollmentDTO } from "../../../../contract/domains/academy";
import { certificateVerifySchema, enrollSchema } from "../../../../contract/domains/academy.schemas";
import { validate } from "@/shared/validation";
import { audit, commit, newId } from "../../db";
import { fail, ok, type MockRoute } from "../../router";
import {
  type AcademyEnrollment,
  courses,
  enrollments,
  parse,
  toCertificate,
  toMyEnrollment,
  trainerShare,
} from "./shared";
import { inCatalog } from "./course-state";

export const studentRoutes: MockRoute[] = [
  /* ---------------- Apprenant ---------------- */
  {
    method: "POST",
    path: "/api/courses/enroll",
    auth: "user",
    handler: (ctx) => {
      const v = parse(enrollSchema, ctx.body);
      if ("error" in v) return v.error;
      const course = courses(ctx).find((c) => c.id === v.data.courseId);
      if (!course || !inCatalog(ctx.db, course)) return fail(404, "Formation introuvable ou non publiée.");
      if (course.ownerId === ctx.user!.id) return fail(403, "Vous êtes le formateur de cette formation.");
      const existing = enrollments(ctx).find((e) => e.courseId === course.id && e.userId === ctx.user!.id);
      if (existing) return fail(409, "Vous êtes déjà inscrit à cette formation.", { enrollmentId: existing.id });

      const enrollment: AcademyEnrollment = {
        id: newId("ENR"),
        userId: ctx.user!.id,
        studentName: ctx.user!.fullName,
        courseId: course.id,
        progressPercent: 0,
        paymentStatus: initialEnrollmentStatus(course.priceFCFA),
        trainerPercent: trainerShare(ctx.db),
        createdAt: new Date().toISOString(),
      };
      ctx.db.enrollments.push(enrollment);
      course.studentsEnrolled = (course.studentsEnrolled || 0) + 1;
      course.studentsCount = (course.studentsCount || 0) + 1;
      audit(ctx.user!.id, "COURSE_ENROLLED", enrollment.id, course.id);
      commit();
      return ok(
        {
          enrollmentId: enrollment.id,
          enrollment: toMyEnrollment(enrollment, course),
          message:
            course.priceFCFA > 0 ? "Inscription enregistrée : en attente de paiement." : "Inscription enregistrée.",
        },
        201,
      );
    },
  },
  {
    method: "GET",
    path: "/api/courses/my-enrollments",
    auth: "user",
    handler: (ctx) => {
      const list = enrollments(ctx)
        .filter((e) => e.userId === ctx.user!.id)
        .map((e) => {
          const c = courses(ctx).find((x) => x.id === e.courseId);
          return c ? toMyEnrollment(e, c) : null;
        })
        .filter((e): e is MyEnrollmentDTO => !!e)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      return ok({ enrollments: list, count: list.length });
    },
  },
  {
    method: "GET",
    path: "/api/certificates/verify/:certificateId",
    auth: "public",
    handler: (ctx) => {
      const v = validate(certificateVerifySchema, { certificateId: ctx.params.certificateId || "" });
      if (!v.ok) return fail(400, Object.values(v.errors)[0], { valid: false, fieldErrors: v.errors });
      const e = enrollments(ctx).find((x) => x.certificateId && x.certificateId.toUpperCase() === v.data.certificateId);
      if (!e) return fail(404, "Aucun certificat ne correspond à ce numéro.", { valid: false });
      return ok({ valid: true, certificate: toCertificate(e, ctx.db) });
    },
  },
];
