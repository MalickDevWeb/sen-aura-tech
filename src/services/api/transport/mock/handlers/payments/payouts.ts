/**
 * Faux serveur — PAIEMENTS : file unique des reversements (retraits des formateurs, prestataires, ambassadeurs et
 * partenaires). Projection des demandes de chaque contexte d'origine ; la décision est reportée sur la demande
 * d'origine (comme ReversementEffectue / ReversementRejete côté backend), et les deux voies restent cohérentes.
 */
import type { PayoutDTO } from "../../../../contract/domains/payments.schemas";
import { payoutDecisionSchema } from "../../../../contract/domains/payments.schemas";
import { adminPayoutsQuerySchema } from "../../../../contract/domains/payments.queries";
import { audit, commit, type MockDbData } from "../../db";
import { fail, ok, type MockRoute } from "../../router";
import { ensureAcademySeed } from "../academy/seed";
import { ensureAmbassadorsSeed } from "../ambassadors/shared";
import { ensureWorkspaceSeed } from "../workspace/shared";
import { domainA } from "../quotes/shared";
import { check, missingIdempotencyKey, nowIso } from "./http";
import { paymentsDb, type PaymentsDb } from "./state";

/** Demande d'origine, sous une forme commune (status / processedAt modifiables sur l'objet d'origine). */
interface OriginRow {
  status: "EN_ATTENTE" | "PAYE" | "REJETE";
  processedAt?: string;
  transactionRef?: string;
  notes?: string;
}
interface Source {
  dto: PayoutDTO;
  row: OriginRow;
}

const channel = (m: string): PayoutDTO["method"] =>
  m === "ORANGE_MONEY" || m === "FREE_MONEY" ? m : m.startsWith("VIREMENT") ? "VIREMENT" : "WAVE";

function coordinates(method: string, value: string) {
  return channel(method) === "VIREMENT" ? { bankAccount: value } : { phone: value };
}

function collect(data: MockDbData, d: PaymentsDb): Source[] {
  ensureAcademySeed(data);
  ensureAmbassadorsSeed(data);
  ensureWorkspaceSeed(data);
  const partners = domainA(data);
  const name = (userId: string) => data.users.find((u) => u.id === userId)?.fullName;
  const out: Source[] = [];
  const push = (
    origin: PayoutDTO["origin"],
    row: OriginRow & { id: string; amountFCFA: number; requestedAt: string },
    extra: Partial<PayoutDTO>,
    method: string,
    coord: string,
  ) => {
    const id = `${origin}.${row.id}`;
    const note = d.payoutDecisions[id];
    out.push({
      row,
      dto: {
        id,
        origin,
        requestId: row.id,
        amountFCFA: row.amountFCFA,
        method: channel(method),
        ...coordinates(method, coord),
        status: row.status,
        requestedAt: row.requestedAt,
        ...extra,
        ...(row.processedAt ? { processedAt: row.processedAt } : {}),
        ...((note?.transactionRef ?? row.transactionRef)
          ? { transactionRef: note?.transactionRef ?? row.transactionRef }
          : {}),
        ...((note?.notes ?? row.notes) ? { notes: note?.notes ?? row.notes } : {}),
      },
    });
  };
  for (const p of data.trainerPayouts ?? [])
    push("ACADEMY", p, { beneficiaryId: p.trainerId, beneficiaryName: name(p.trainerId) }, p.method, p.phone);
  for (const p of data.proPayouts)
    push("PRESTATIONS", p, { beneficiaryId: p.proUserId, beneficiaryName: name(p.proUserId) }, p.method, p.phone);
  for (const p of data.payouts)
    push(
      "AMBASSADEURS",
      p,
      { beneficiaryRef: p.ambassadorId, beneficiaryName: p.ambassadorName },
      p.payoutMethod,
      p.payoutPhone,
    );
  for (const p of partners.partnerPayouts) {
    const partner = data.partners.find((x) => x.id === p.partnerId);
    push("PARTENAIRES", p, { beneficiaryRef: p.partnerId, beneficiaryName: partner?.companyName }, p.method, p.phone);
  }
  return out;
}

const REF_USED = "Cette référence de transaction est déjà enregistrée pour un autre versement.";

export const payoutRoutes: MockRoute[] = [
  {
    method: "GET",
    path: "/api/v1/paiements/admin/reversements",
    auth: ["ADMIN"],
    handler: (ctx) => {
      const v = check(adminPayoutsQuerySchema, Object.fromEntries(ctx.query.entries()));
      if ("error" in v) return v.error;
      const payouts = collect(ctx.db, paymentsDb(ctx.db))
        .map((s) => s.dto)
        .filter((p) => v.data.status === "ALL" || p.status === v.data.status)
        .filter((p) => !v.data.origin || p.origin === v.data.origin)
        .sort((a, b) => b.requestedAt.localeCompare(a.requestedAt));
      return ok({ count: payouts.length, payouts });
    },
  },
  {
    method: "POST",
    path: "/api/v1/paiements/admin/reversements/:id/decision",
    auth: ["ADMIN"],
    handler: (ctx) => {
      const missing = missingIdempotencyKey(ctx);
      if (missing) return missing;
      const v = check(payoutDecisionSchema, ctx.body);
      if ("error" in v) return v.error;
      const d = paymentsDb(ctx.db);
      const all = collect(ctx.db, d);
      const target = all.find((s) => s.dto.id === ctx.params.id);
      if (!target) return fail(404, "Demande de retrait introuvable.");
      if (target.row.status !== "EN_ATTENTE") return fail(409, "Cette demande de retrait a déjà été traitée.");
      const { decision, transactionRef, notes } = v.data;
      if (decision === "PAYE") {
        const ref = transactionRef!.toUpperCase();
        if (all.some((s) => s.dto.id !== target.dto.id && (s.dto.transactionRef || "").toUpperCase() === ref))
          return fail(409, REF_USED, { fieldErrors: { transactionRef: "Référence déjà utilisée." } });
      }
      target.row.status = decision;
      target.row.processedAt = nowIso();
      // Seule la demande d'ambassadeur garde la référence et la note dans son propre contexte.
      if (target.dto.origin === "AMBASSADEURS") {
        if (transactionRef) target.row.transactionRef = transactionRef;
        if (notes) target.row.notes = notes;
      }
      d.payoutDecisions[target.dto.id] = { transactionRef, notes, processedBy: ctx.user!.id };
      audit(
        ctx.user!.id,
        decision === "PAYE" ? "PAYOUT_PAID" : "PAYOUT_REJECTED",
        target.dto.id,
        transactionRef || notes,
      );
      commit();
      const payout = collect(ctx.db, d).find((s) => s.dto.id === target.dto.id)!.dto;
      return ok({
        payout,
        message: decision === "PAYE" ? `Versement enregistré (réf. ${transactionRef}).` : "Demande de retrait rejetée.",
      });
    },
  },
];
