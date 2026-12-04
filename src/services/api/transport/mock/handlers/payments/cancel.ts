/**
 * Faux serveur — PAIEMENTS (admin) : abandon d'un paiement resté sans suite (POST …/paiements/:id/annulation).
 * Machine à états (api/specs/paiements.yaml, `annuler_par_admin`) : EN_ATTENTE ou ECHOUE → ANNULE avec un motif ;
 * déjà ANNULE → même réponse (idempotent) ; CONFIRME ou remboursé → 409 (il se rembourse). L'objet d'origine n'est
 * pas modifié : un rappel d'opérateur reçu ensuite est rejeté (callbacks.ts).
 */
import { cancelReasonSchema } from "../../../../contract/domains/cancel-reason";
import { audit, commit } from "../../db";
import { fail, ok, type MockRoute } from "../../router";
import { check, missingIdempotencyKey, nowIso } from "./http";
import { syncWithOrigins } from "./origin";
import { findPayment, paymentsDb, toPaymentDto } from "./state";

export const paymentCancelRoutes: MockRoute[] = [
  {
    method: "POST",
    path: "/api/v1/paiements/paiements/:id/annulation",
    auth: ["ADMIN"],
    handler: (ctx) => {
      const missing = missingIdempotencyKey(ctx);
      if (missing) return missing;
      const v = check(cancelReasonSchema, ctx.body);
      if ("error" in v) return v.error;
      const d = paymentsDb(ctx.db);
      syncWithOrigins(d);
      const p = findPayment(d, ctx.params.id);
      if (!p) return fail(404, "Paiement introuvable.");
      if (p.status === "ANNULE") return ok({ payment: toPaymentDto(p) });
      if (p.status !== "EN_ATTENTE" && p.status !== "ECHOUE")
        return fail(409, "Ce paiement est déjà confirmé : il ne peut plus être modifié.");
      Object.assign(p, { status: "ANNULE", updatedAt: nowIso() });
      audit(ctx.user!.id, "PAYMENT_CANCELLED", p.reference, `${p.objectReference} · ${v.data.reason}`);
      commit();
      return ok({ payment: toPaymentDto(p) });
    },
  },
];
