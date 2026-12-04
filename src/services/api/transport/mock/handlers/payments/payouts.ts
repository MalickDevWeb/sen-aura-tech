/**
 * Faux serveur — PAIEMENTS : file unique des reversements (retraits des formateurs, prestataires, ambassadeurs et
 * partenaires). Paiements est le seul maître des retraits (voir reversements.ts) : la décision prise ici ou par une
 * route historique (façade) est la même, une seule fois par demande, puis reportée sur la demande d'origine.
 */
import { payoutDecisionSchema } from "../../../../contract/domains/payments.schemas";
import { adminPayoutsQuerySchema } from "../../../../contract/domains/payments.queries";
import { commit } from "../../db";
import { fail, ok, type MockRoute } from "../../router";
import { check, missingIdempotencyKey } from "./http";
import { decideReversement, syncReversements, toPayoutDto } from "./reversements";

export const payoutRoutes: MockRoute[] = [
  {
    method: "GET",
    path: "/api/v1/paiements/admin/reversements",
    auth: ["ADMIN"],
    handler: (ctx) => {
      const v = check(adminPayoutsQuerySchema, Object.fromEntries(ctx.query.entries()));
      if ("error" in v) return v.error;
      const payouts = syncReversements(ctx.db)
        .reversements.filter((p) => v.data.status === "ALL" || p.status === v.data.status)
        .filter((p) => !v.data.origin || p.origin === v.data.origin)
        .sort((a, b) => b.requestedAt.localeCompare(a.requestedAt))
        .map(toPayoutDto);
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
      const rev = syncReversements(ctx.db).reversements.find((r) => r.id === ctx.params.id);
      if (!rev) return fail(404, "Demande de retrait introuvable.");
      const refused = decideReversement(ctx.db, rev, v.data, ctx.user!.id);
      if (refused) return refused;
      commit();
      return ok({
        payout: toPayoutDto(rev),
        message:
          rev.status === "PAYE" ? `Versement enregistré (réf. ${rev.transactionRef}).` : "Demande de retrait rejetée.",
      });
    },
  },
];
