/** Academy : encaissements des inscriptions et retraits des formateurs (retraits : façades de paiements). */
import {
  academyListQuerySchema,
  enrollmentDecisionSchema,
  trainerPayoutProcessSchema,
} from "../../../../contract/domains/admin";
import { audit, commit } from "../../db";
import { fail, ok, type MockRoute } from "../../router";
import type { AdminTrainerPayoutDTO } from "../../../../contract/domains/admin";
import { ADMIN, type AcademyEnrollment, parse, pathId, toAdminEnrollment, withSeed } from "./shared";
import type { StoredReversement } from "../payments/state";
import { decideReversement, findByRequest, originRequestExists, syncReversements } from "../payments/reversements";

/** 409 DemandeNonTransmise (message d'academy) : la demande n'est pas encore dans la file des paiements. */
const DEMANDE_NON_TRANSMISE =
  "Cette demande n'est pas encore arrivée dans la file des paiements : réessayez dans un instant.";

/** Reversement (paiements) mis en forme AdminTrainerPayoutDTO (forme JSON inchangée ; id = demande d'origine). */
const toAdminTrainerPayout = (r: StoredReversement): AdminTrainerPayoutDTO => ({
  id: r.requestId,
  trainerId: r.beneficiaryId ?? "",
  trainerName: r.beneficiaryName ?? null,
  amountFCFA: r.amountFCFA,
  method: r.method === "ORANGE_MONEY" || r.method === "VIREMENT" ? r.method : "WAVE",
  phone: r.phone ?? r.bankAccount ?? "",
  status: r.status,
  requestedAt: r.requestedAt,
  ...(r.processedAt ? { processedAt: r.processedAt } : {}),
  ...(r.notes ? { note: r.notes } : {}),
});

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
      // Façade de lecture : reversements d'origine ACADEMY lus dans paiements (seule vérité des retraits).
      const payouts = syncReversements(ctx.db)
        .reversements.filter((r) => r.origin === "ACADEMY" && (status === "ALL" || r.status === status))
        .sort((a, b) => b.requestedAt.localeCompare(a.requestedAt))
        .map(toAdminTrainerPayout);
      return ok({ payouts });
    }),
  },
  {
    method: "POST",
    path: "/api/admin/academy/payouts/:id/process",
    auth: ADMIN,
    handler: withSeed((ctx) => {
      // Façade de TraiterReversement (paiements) : academy ne décide rien, une seule décision par demande.
      const id = pathId(ctx, "id");
      if (!id || !originRequestExists(ctx.db, "ACADEMY", id)) return fail(404, "Demande de retrait introuvable.");
      const parsed = parse(trainerPayoutProcessSchema, ctx.body);
      if ("error" in parsed) return parsed.error;
      const rev = findByRequest(syncReversements(ctx.db), "ACADEMY", id);
      if (!rev) return fail(409, DEMANDE_NON_TRANSMISE);
      const { decision, transactionRef, note } = parsed.data;
      const refused = decideReversement(
        ctx.db,
        rev,
        { decision, transactionRef, notes: note },
        ctx.user!.id,
        "Cette demande a déjà été traitée.",
      );
      if (refused) return refused;
      audit(
        ctx.user!.id,
        decision === "PAYE" ? "TRAINER_PAYOUT_PAID" : "TRAINER_PAYOUT_REJECTED",
        rev.beneficiaryId,
        [`${rev.amountFCFA} FCFA`, transactionRef, note].filter(Boolean).join(" — "),
      );
      commit();
      return ok({ payout: toAdminTrainerPayout(rev) });
    }),
  },
];
