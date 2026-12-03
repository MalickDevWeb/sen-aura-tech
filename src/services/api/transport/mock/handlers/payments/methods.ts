/**
 * Faux serveur — PAIEMENTS : configuration des moyens d'encaissement (Admin → Paiements → Moyens de paiement).
 * La route publique ne renvoie que les moyens activés, sans secret ni état des clés ; la route admin ajoute
 * `keysConfigured` (simulation des variables d'environnement : vrai en démo, « opérateur simulé »).
 */
import { paymentMethodUpdateSchema, PAYMENT_OPERATORS } from "../../../../contract/domains/payments.schemas";
import { audit, commit } from "../../db";
import { fail, ok, type MockRoute } from "../../router";
import { check, nowIso } from "./http";
import { operatorFromPath, paymentsDb, toAdminMethod, toPublicMethod } from "./state";

const P = "/api/v1/paiements";

export const methodRoutes: MockRoute[] = [
  {
    method: "GET",
    path: `${P}/moyens`,
    auth: "public",
    handler: (ctx) => {
      const d = paymentsDb(ctx.db);
      const methods = PAYMENT_OPERATORS.filter((op) => d.paymentMethods[op].enabled).map((op) => toPublicMethod(d, op));
      return ok({ methods });
    },
  },
  {
    method: "GET",
    path: `${P}/admin/moyens`,
    auth: ["ADMIN"],
    handler: (ctx) => {
      const d = paymentsDb(ctx.db);
      return ok({ methods: PAYMENT_OPERATORS.map((op) => toAdminMethod(d, op)) });
    },
  },
  {
    method: "PUT",
    path: `${P}/admin/moyens/:operateur`,
    auth: ["ADMIN"],
    handler: (ctx) => {
      const op = operatorFromPath(ctx.params.operateur);
      if (!op) return fail(404, "Moyen de paiement inconnu.");
      const v = check(paymentMethodUpdateSchema, ctx.body);
      if ("error" in v) return v.error;
      const d = paymentsDb(ctx.db);
      if (v.data.mode === "AUTOMATIQUE" && !d.paymentOperatorKeys[op]) {
        const msg = "Clés API non configurées pour cet opérateur : le mode automatique est impossible.";
        return fail(422, msg, { fieldErrors: { mode: msg } });
      }
      d.paymentMethods[op] = {
        enabled: v.data.enabled,
        mode: v.data.mode,
        merchantNumber: v.data.merchantNumber ?? d.paymentMethods[op].merchantNumber,
        updatedAt: nowIso(),
      };
      audit(ctx.user!.id, "PAYMENT_METHOD_UPDATED", op, `${v.data.enabled ? "activé" : "désactivé"} · ${v.data.mode}`);
      commit();
      return ok({ method: toAdminMethod(d, op) });
    },
  },
];
