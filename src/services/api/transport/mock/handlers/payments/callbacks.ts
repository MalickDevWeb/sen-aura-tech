/**
 * Faux serveur — PAIEMENTS : rappel (webhook) de l'opérateur. Mêmes règles que le backend :
 * signature vérifiée d'abord (401 sinon), puis rapprochement - réussi et montant identique → CONFIRME (canal
 * OPERATEUR) ; échoué → ECHOUE ; incohérent → aucun changement, alerte au journal, et toujours `received: true`
 * pour un rappel signé (l'opérateur ne doit pas insister). Rejouer le même rappel est sans effet.
 * En démo, la signature est celle de services/payments/demo-callback.ts (envoyée par /paiement/simulation).
 */
import { demoCallbackSignature } from "@/services/payments/demo-callback";
import { audit, commit } from "../../db";
import { fail, ok, type MockRoute } from "../../router";
import { nowIso } from "./http";
import { failOrigin, serveOrigin, syncWithOrigins } from "./origin";
import { findPayment, operatorFromPath, operatorReferenceUsed, paymentsDb } from "./state";

interface Callback {
  paymentReference: string;
  operatorReference: string;
  amountFCFA: number;
  currency: string;
  status: string;
}

function readCallback(body: unknown): Callback | null {
  const b = (body ?? {}) as Record<string, unknown>;
  const ok =
    typeof b.paymentReference === "string" &&
    typeof b.operatorReference === "string" &&
    /^[A-Za-z0-9._/-]{4,60}$/.test(b.operatorReference) &&
    typeof b.amountFCFA === "number" &&
    typeof b.currency === "string" &&
    (b.status === "SUCCES" || b.status === "ECHEC");
  return ok ? (b as unknown as Callback) : null;
}

export const callbackRoutes: MockRoute[] = [
  {
    method: "POST",
    path: "/api/v1/paiements/rappels/:operateur",
    auth: "public",
    handler: (ctx) => {
      const op = operatorFromPath(ctx.params.operateur);
      if (!op) return fail(404, "Paiement introuvable.");
      const d = paymentsDb(ctx.db);
      const signature = ctx.headers["x-sat-demo-signature"];
      if (!d.paymentOperatorKeys[op] || !signature || signature !== demoCallbackSignature(op, ctx.body))
        return fail(401, "Notification refusée.");

      const actor = `operateur:${op}`;
      const reject = (reason: string, ref = "") => {
        audit(actor, "PAYMENT_CALLBACK_REJECTED", ref || undefined, reason);
        commit();
        return ok({ received: true });
      };
      const cb = readCallback(ctx.body);
      if (!cb) return reject("Rappel illisible.");
      syncWithOrigins(d);
      const p = findPayment(d, cb.paymentReference);
      if (!p) return reject("Paiement inconnu.", cb.paymentReference);
      if (p.operatorReference?.toUpperCase() === cb.operatorReference.toUpperCase()) return ok({ received: true });
      if (p.status === "ANNULE") return reject("Paiement annulé.", p.reference);
      if (operatorReferenceUsed(d, cb.operatorReference, p.id))
        return reject(`Référence ${cb.operatorReference} déjà utilisée.`, p.reference);

      if (cb.status === "SUCCES") {
        if (cb.currency !== "XOF" || cb.amountFCFA !== p.amountFCFA)
          return reject(`Montant notifié ${cb.amountFCFA} ${cb.currency} ≠ ${p.amountFCFA} XOF.`, p.reference);
        if (p.status !== "EN_ATTENTE" && p.status !== "ECHOUE") return ok({ received: true });
        Object.assign(p, {
          status: "CONFIRME",
          confirmedBy: "OPERATEUR",
          confirmedAt: nowIso(),
          operatorReference: cb.operatorReference,
          method: op,
          updatedAt: nowIso(),
        });
        delete p.failureReason;
        serveOrigin(d, p);
        audit(actor, "PAYMENT_CONFIRMED", p.reference, `${p.objectReference} · ${cb.operatorReference}`);
      } else if (p.status === "EN_ATTENTE") {
        Object.assign(p, { status: "ECHOUE", failureReason: "Paiement refusé chez l'opérateur.", updatedAt: nowIso() });
        failOrigin(d, p);
        audit(actor, "PAYMENT_FAILED", p.reference, cb.operatorReference);
      }
      commit();
      return ok({ received: true });
    },
  },
];
