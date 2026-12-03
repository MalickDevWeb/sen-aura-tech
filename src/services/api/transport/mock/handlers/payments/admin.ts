/** Faux serveur — PAIEMENTS (admin) : liste, confirmer, déclarer un échec, rembourser. */
import {
  paymentConfirmSchema,
  paymentFailSchema,
  paymentRefundSchema,
} from "../../../../contract/domains/payments.schemas";
import { adminPaymentsQuerySchema } from "../../../../contract/domains/payments.queries";
import { audit, commit } from "../../db";
import { fail, ok, type MockRoute } from "../../router";
import { check, missingIdempotencyKey, nowIso } from "./http";
import { failOrigin, serveOrigin, syncWithOrigins } from "./origin";
import { byNewest, findPayment, operatorReferenceUsed, paymentsDb, toPaymentDto } from "./state";

const P = "/api/v1/paiements";
const ADMIN = ["ADMIN" as const];
const NOT_FOUND = "Paiement introuvable.";
const ALREADY_CONFIRMED = "Ce paiement est déjà confirmé : il ne peut plus être modifié.";

export const adminPaymentRoutes: MockRoute[] = [
  {
    method: "GET",
    path: `${P}/admin/paiements`,
    auth: ADMIN,
    handler: (ctx) => {
      const v = check(adminPaymentsQuerySchema, Object.fromEntries(ctx.query.entries()));
      if ("error" in v) return v.error;
      const d = paymentsDb(ctx.db);
      syncWithOrigins(d);
      const { status, purpose, method, refundRequired } = v.data;
      const wanted = purpose === "EXPRESS_ORDER" ? "ORDER" : purpose;
      const payments = d.payments
        .filter((p) => status === "ALL" || p.status === status)
        .filter((p) => !wanted || p.purpose === wanted)
        .filter((p) => !method || p.method === method)
        .filter((p) => refundRequired !== "true" || p.refundRequired)
        .sort(byNewest)
        .map(toPaymentDto);
      return ok({ count: payments.length, payments });
    },
  },
  {
    method: "POST",
    path: `${P}/paiements/:id/confirmation`,
    auth: ADMIN,
    handler: (ctx) => {
      const missing = missingIdempotencyKey(ctx);
      if (missing) return missing;
      const v = check(paymentConfirmSchema, ctx.body);
      if ("error" in v) return v.error;
      const d = paymentsDb(ctx.db);
      syncWithOrigins(d);
      const p = findPayment(d, ctx.params.id);
      if (!p) return fail(404, NOT_FOUND);
      if (p.status === "ANNULE") return fail(409, "Ce paiement a été annulé.");
      if (p.status !== "EN_ATTENTE" && p.status !== "ECHOUE") return ok({ payment: toPaymentDto(p) }); // idempotent
      const ref = v.data.operatorReference;
      if (ref && operatorReferenceUsed(d, ref, p.id)) {
        const msg = "Cette référence de transaction est déjà enregistrée pour un autre paiement.";
        return fail(409, msg, { fieldErrors: { operatorReference: msg } });
      }
      Object.assign(p, { status: "CONFIRME", confirmedBy: "ADMIN", confirmedAt: nowIso(), updatedAt: nowIso() });
      if (ref) p.operatorReference = ref;
      delete p.failureReason;
      serveOrigin(d, p);
      audit(
        ctx.user!.id,
        "PAYMENT_CONFIRMED",
        p.reference,
        [p.objectReference, ref, v.data.note].filter(Boolean).join(" · "),
      );
      commit();
      return ok({ payment: toPaymentDto(p) });
    },
  },
  {
    method: "POST",
    path: `${P}/paiements/:id/echec`,
    auth: ADMIN,
    handler: (ctx) => {
      const v = check(paymentFailSchema, ctx.body);
      if ("error" in v) return v.error;
      const d = paymentsDb(ctx.db);
      syncWithOrigins(d);
      const p = findPayment(d, ctx.params.id);
      if (!p) return fail(404, NOT_FOUND);
      if (p.status !== "EN_ATTENTE")
        return fail(
          409,
          p.status === "ANNULE" || p.status === "ECHOUE" ? "Changement de paiement impossible." : ALREADY_CONFIRMED,
        );
      Object.assign(p, { status: "ECHOUE", updatedAt: nowIso() });
      if (v.data.reason) p.failureReason = v.data.reason;
      failOrigin(d, p);
      audit(ctx.user!.id, "PAYMENT_FAILED", p.reference, v.data.reason || p.objectReference);
      commit();
      return ok({ payment: toPaymentDto(p) });
    },
  },
  {
    method: "POST",
    path: `${P}/paiements/:id/remboursements`,
    auth: ADMIN,
    handler: (ctx) => {
      const missing = missingIdempotencyKey(ctx);
      if (missing) return missing;
      const v = check(paymentRefundSchema, ctx.body);
      if ("error" in v) return v.error;
      const d = paymentsDb(ctx.db);
      syncWithOrigins(d);
      const p = findPayment(d, ctx.params.id);
      if (!p) return fail(404, NOT_FOUND);
      if (p.status !== "CONFIRME" && p.status !== "PARTIELLEMENT_REMBOURSE")
        return fail(409, "Seul un paiement confirmé peut être remboursé.");
      if (operatorReferenceUsed(d, v.data.operatorReference)) {
        const msg = "Cette référence de transaction est déjà enregistrée pour un autre paiement.";
        return fail(409, msg, { fieldErrors: { operatorReference: msg } });
      }
      if (v.data.amountFCFA > p.amountFCFA - p.refundedFCFA) {
        const msg = "Le remboursement dépasse le montant encore remboursable.";
        return fail(422, msg, { fieldErrors: { amountFCFA: msg } });
      }
      const refund = {
        id: `rbt-${Math.random().toString(36).slice(2, 10)}`,
        amountFCFA: v.data.amountFCFA,
        reason: v.data.reason,
        operatorReference: v.data.operatorReference,
        refundedBy: ctx.user!.fullName,
        refundedAt: nowIso(),
      };
      p.refunds.push(refund);
      p.refundedFCFA += refund.amountFCFA;
      Object.assign(p, {
        status: p.refundedFCFA >= p.amountFCFA ? "REMBOURSE" : "PARTIELLEMENT_REMBOURSE",
        refundRequired: false,
        updatedAt: nowIso(),
      });
      audit(ctx.user!.id, "PAYMENT_REFUNDED", p.reference, `${refund.amountFCFA} FCFA · ${refund.operatorReference}`);
      commit();
      return ok({ payment: toPaymentDto(p), refund }, 201);
    },
  },
];
