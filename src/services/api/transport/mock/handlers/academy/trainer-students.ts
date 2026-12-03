/** Academy, formateur : inscrits et certificats. */
import { checkCertificateIssue } from "@/domains/academy";
import { certificateIssueSchema, progressSchema } from "../../../../contract/domains/academy.schemas";
import { audit, commit } from "../../db";
import { fail, ok, type MockRoute } from "../../router";
import {
  academySetting,
  courses,
  enrollments,
  isAdmin,
  nextCertificateNumber,
  ownCourse,
  ownEnrollment,
  parse,
  toCertificate,
  toTrainerEnrollment,
} from "./shared";

export const trainerStudentRoutes: MockRoute[] = [
  /* ---------------- Formateur : inscrits & certificats ---------------- */
  {
    method: "GET",
    path: "/api/trainer/students",
    auth: ["FORMATEUR"],
    handler: (ctx) => {
      const courseId = ctx.query.get("courseId");
      if (courseId) {
        const found = ownCourse(ctx, courseId);
        if ("error" in found) return found.error;
      }
      const mine = new Set(
        courses(ctx)
          .filter((c) => isAdmin(ctx) || c.ownerId === ctx.user!.id)
          .map((c) => c.id),
      );
      const list = enrollments(ctx)
        .filter((e) => mine.has(e.courseId) && (!courseId || e.courseId === courseId))
        .map((e) => toTrainerEnrollment(e, ctx.db))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      return ok({ enrollments: list, count: list.length });
    },
  },
  {
    method: "PUT",
    path: "/api/trainer/enrollments/:id",
    auth: ["FORMATEUR"],
    handler: (ctx) => {
      const found = ownEnrollment(ctx, ctx.params.id);
      if ("error" in found) return found.error;
      const v = parse(progressSchema, ctx.body);
      if ("error" in v) return v.error;
      if (found.enrollment.certificateId)
        return fail(409, "Certificat déjà délivré : la progression ne peut plus être modifiée.");
      found.enrollment.progressPercent = v.data.progressPercent;
      audit(ctx.user!.id, "ENROLLMENT_PROGRESS", found.enrollment.id, String(v.data.progressPercent));
      // Réglage Academy « Délivrance automatique » : certificat créé dès 100 % de progression
      const e = found.enrollment;
      if (
        academySetting(ctx.db, "autoIssueCertificatesOn100Percent", true) &&
        !checkCertificateIssue(e.progressPercent, e.certificateId)
      ) {
        e.certificateId = nextCertificateNumber(ctx.db);
        e.certificateIssuedAt = new Date().toISOString();
        e.certificateMention = "Formation validée";
        e.certificateIssuedBy = ctx.user!.id;
        audit(ctx.user!.id, "CERTIFICATE_ISSUED", e.certificateId, `${e.id} (automatique)`);
      }
      commit();
      return ok({ enrollment: toTrainerEnrollment(found.enrollment, ctx.db) });
    },
  },
  {
    method: "POST",
    path: "/api/trainer/enrollments/:id/certificate",
    auth: ["FORMATEUR"],
    handler: (ctx) => {
      const found = ownEnrollment(ctx, ctx.params.id);
      if ("error" in found) return found.error;
      const v = parse(certificateIssueSchema, ctx.body);
      if ("error" in v) return v.error;
      const e = found.enrollment;
      const refused = checkCertificateIssue(e.progressPercent, e.certificateId);
      if (refused) return fail(409, refused);
      e.certificateId = nextCertificateNumber(ctx.db);
      e.certificateIssuedAt = new Date().toISOString();
      e.certificateMention = v.data.mention || "Formation validée";
      e.certificateIssuedBy = ctx.user!.id;
      audit(ctx.user!.id, "CERTIFICATE_ISSUED", e.certificateId, e.id);
      commit();
      return ok({ certificate: toCertificate(e, ctx.db), enrollment: toTrainerEnrollment(e, ctx.db) }, 201);
    },
  },
];
