/** Academy : encaissements des inscriptions et retraits des formateurs. */
import {
  academyListQuerySchema,
  enrollmentDecisionSchema,
  trainerPayoutProcessSchema,
} from "../../../../contract/domains/admin";
import { audit, commit } from "../../db";
import { fail, ok, type MockRoute } from "../../router";
import {
  ADMIN,
  type AcademyEnrollment,
  parse,
  pathId,
  toAdminEnrollment,
  toAdminPayout,
  trainerPayouts,
  withSeed,
} from "./shared";

export const academyPayoutRoutes: MockRoute[] = [
  /* ---------------- Academy : encaissements et retraits formateurs ---------------- */
  {
    method: "GET",
    path: "/api/admin/academy/enrollments",
    auth: ADMIN,
    handler: withSeed((ctx) => {
      const parsed = parse(academyListQuerySchema, { status: ctx.query.get("status") ?? undefined });
      if ("error" in parsed) return parsed.error;
      const status = parsed.data.status ?? "EN_ATTENTE";
      const enrollments = (ctx.db.enrollments as AcademyEnrollment[])
        .filter((e) => status === "ALL" || (e.paymentStatus || "PAYE") === status)
        .slice()
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map((e) => toAdminEnrollment(ctx.db, e));
      return ok({ enrollments });
    }),
  },
  {
    method: "POST",
    path: "/api/admin/academy/enrollments/:id/decision",
    auth: ADMIN,
    handler: withSeed((ctx) => {
      const id = pathId(ctx, "id");
      const list = ctx.db.enrollments as AcademyEnrollment[];
      const enrollment = id ? list.find((e) => e.id === id) : undefined;
      if (!enrollment) return fail(404, "Inscription introuvable.");
      const parsed = parse(enrollmentDecisionSchema, ctx.body);
      if ("error" in parsed) return parsed.error;
      if ((enrollment.paymentStatus || "PAYE") !== "EN_ATTENTE")
        return fail(409, "Cette inscription n'est pas en attente de paiement.");
      if (parsed.data.decision === "VALIDER") {
        enrollment.paymentStatus = "PAYE";
        audit(
          ctx.user!.id,
          "ENROLLMENT_PAID",
          enrollment.userId ?? undefined,
          `${enrollment.id} · ${enrollment.courseId}`,
        );
        commit();
        return ok({ enrollment: toAdminEnrollment(ctx.db, enrollment) });
      }
      ctx.db.enrollments = list.filter((e) => e.id !== enrollment.id);
      audit(
        ctx.user!.id,
        "ENROLLMENT_REFUSED",
        enrollment.userId ?? undefined,
        `${enrollment.id} · ${enrollment.courseId}`,
      );
      commit();
      return ok({ enrollment: null });
    }),
  },
  {
    method: "GET",
    path: "/api/admin/academy/payouts",
    auth: ADMIN,
    handler: withSeed((ctx) => {
      const parsed = parse(academyListQuerySchema, { status: ctx.query.get("status") ?? undefined });
      if ("error" in parsed) return parsed.error;
      const status = parsed.data.status ?? "EN_ATTENTE";
      const payouts = trainerPayouts(ctx.db)
        .filter((p) => status === "ALL" || p.status === status)
        .slice()
        .sort((a, b) => b.requestedAt.localeCompare(a.requestedAt))
        .map((p) => toAdminPayout(ctx.db, p));
      return ok({ payouts });
    }),
  },
  {
    method: "POST",
    path: "/api/admin/academy/payouts/:id/process",
    auth: ADMIN,
    handler: withSeed((ctx) => {
      const id = pathId(ctx, "id");
      const payout = id ? trainerPayouts(ctx.db).find((p) => p.id === id) : undefined;
      if (!payout) return fail(404, "Demande de retrait introuvable.");
      const parsed = parse(trainerPayoutProcessSchema, ctx.body);
      if ("error" in parsed) return parsed.error;
      if (payout.status !== "EN_ATTENTE") return fail(409, "Cette demande a déjà été traitée.");
      payout.status = parsed.data.decision;
      payout.processedAt = new Date().toISOString();
      if (parsed.data.note) payout.note = parsed.data.note;
      audit(
        ctx.user!.id,
        parsed.data.decision === "PAYE" ? "TRAINER_PAYOUT_PAID" : "TRAINER_PAYOUT_REJECTED",
        payout.trainerId,
        [`${payout.amountFCFA} FCFA`, parsed.data.note].filter(Boolean).join(" — "),
      );
      commit();
      return ok({ payout: toAdminPayout(ctx.db, payout) });
    }),
  },
];
