/** Commissions et retraits des ambassadeurs (traitement et liste admin : façades de paiements). */
import type { AmbassadorPayoutDTO } from "../../../../contract/types";
import { payoutProcessSchema, payoutRequestSchema } from "../../../../contract/domains/ambassadors.schemas";
import { validate } from "@/shared/validation";
import { checkAmbassadorPayout } from "@/domains/ambassadeurs";
import { audit, commit, newId } from "../../db";
import { fail, ok, type MockRoute } from "../../router";
import { minWithdrawal, overMaxWithdrawal } from "../shared";
import { byDateDesc, invalid, ownsMoney, scoped, summaryFor, withSeed } from "./shared";
import type { StoredReversement } from "../payments/state";
import { walletBusy } from "../payments/reversement-origins";
import { decideReversement, findByRequest, originRequestExists, syncReversements } from "../payments/reversements";

/** Reversement (paiements) mis en forme AmbassadorPayoutDTO (forme JSON inchangée ; id = demande d'origine). */
const toAmbassadorPayout = (r: StoredReversement): AmbassadorPayoutDTO => ({
  id: r.requestId,
  ambassadorId: r.beneficiaryRef ?? "",
  ambassadorName: r.beneficiaryName ?? "",
  amountFCFA: r.amountFCFA,
  payoutMethod: r.method,
  payoutPhone: r.phone ?? r.bankAccount ?? "",
  status: r.status,
  ...(r.transactionRef ? { transactionRef: r.transactionRef } : {}),
  ...(r.notes ? { notes: r.notes } : {}),
  requestedAt: r.requestedAt,
  ...(r.processedAt ? { processedAt: r.processedAt } : {}),
});

export const payoutRoutes: MockRoute[] = [
  /* ---------- Commissions ---------- */
  {
    method: "GET",
    path: "/api/ambassadors/commissions",
    auth: ["ADMIN"],
    handler: withSeed((ctx) => ok({ commissions: [...ctx.db.commissions].sort(byDateDesc) })),
  },
  {
    method: "GET",
    path: "/api/ambassadors/commissions/:ambassadorCode",
    auth: "user",
    handler: scoped((ctx, scope) => {
      const code = (ctx.params.ambassadorCode || "").toUpperCase();
      if (!scope.admin && code !== scope.code)
        return fail(403, "Accès refusé : vous ne pouvez consulter que les commissions de votre matricule.");
      const commissions = ctx.db.commissions.filter((c) => ownsMoney(code, c)).sort(byDateDesc);
      const payouts = ctx.db.payouts
        .filter((p) => ownsMoney(code, p))
        .sort((a, b) => (b.requestedAt || "").localeCompare(a.requestedAt || ""));
      return ok({ commissions, payouts, summary: summaryFor(ctx.db, code) });
    }),
  },

  /* ---------- Retraits ---------- */
  {
    method: "POST",
    path: "/api/ambassadors/payouts/request",
    auth: "user",
    handler: scoped((ctx, scope) => {
      if (scope.admin) return fail(403, "Les demandes de retrait sont faites par l'ambassadeur depuis son espace.");
      const res = validate(payoutRequestSchema, ctx.body);
      if (!res.ok) return invalid(res.errors);
      const { amountFCFA, payoutMethod, payoutPhone } = res.data;
      // Portefeuille modifié en même temps (autre demande, rejet en cours…) : le solde lu n'est plus le bon.
      if (walletBusy(ctx.db, "AMBASSADEURS", scope.code)) return fail(409, "Votre solde vient de changer. Réessayez.");
      const summary = summaryFor(ctx.db, scope.code);
      const refusedPayout =
        overMaxWithdrawal(ctx.db, "AMBASSADEURS", amountFCFA) ??
        checkAmbassadorPayout(amountFCFA, summary.availableForWithdrawalFCFA, minWithdrawal(ctx.db, "AMBASSADEURS"));
      if (refusedPayout) {
        const max = summary.availableForWithdrawalFCFA.toLocaleString("fr-FR");
        return invalid({
          amountFCFA:
            amountFCFA > summary.availableForWithdrawalFCFA
              ? `Montant supérieur à votre solde disponible (${max} FCFA).`
              : refusedPayout,
        });
      }
      const payout: AmbassadorPayoutDTO = {
        id: newId("RET"),
        ambassadorId: scope.code,
        ambassadorName: scope.app!.fullName,
        amountFCFA,
        payoutMethod,
        payoutPhone,
        status: "EN_ATTENTE",
        requestedAt: new Date().toISOString(),
      };
      ctx.db.payouts.push(payout);
      audit(ctx.user!.id, "ambassador.payout.request", payout.id, `${scope.code} · ${amountFCFA} FCFA`);
      commit();
      return ok({
        payout,
        summary: summaryFor(ctx.db, scope.code),
        message: "Demande de retrait enregistrée. L'équipe financière vous communiquera la référence du versement.",
      });
    }),
  },
  {
    method: "GET",
    path: "/api/ambassadors/payouts",
    auth: ["ADMIN"],
    // Façade de lecture : reversements d'origine AMBASSADEURS lus dans paiements (seule vérité des retraits).
    handler: withSeed((ctx) =>
      ok({
        payouts: syncReversements(ctx.db)
          .reversements.filter((r) => r.origin === "AMBASSADEURS")
          .sort((a, b) => b.requestedAt.localeCompare(a.requestedAt))
          .map(toAmbassadorPayout),
      }),
    ),
  },
  {
    method: "POST",
    path: "/api/ambassadors/payouts/:id/process",
    auth: ["ADMIN"],
    handler: withSeed((ctx) => {
      // Façade de TraiterReversement (paiements) : ambassadeurs ne décide rien, une seule décision par demande.
      const id = ctx.params.id || "";
      const d = syncReversements(ctx.db);
      const rev = findByRequest(d, "AMBASSADEURS", id);
      if (!rev && !originRequestExists(ctx.db, "AMBASSADEURS", id)) return fail(404, "Demande de retrait introuvable.");
      const res = validate(payoutProcessSchema, ctx.body);
      if (!res.ok) return invalid(res.errors);
      if (!rev) return fail(409, "Cette demande n'est pas encore arrivée dans la file des paiements : réessayez dans un instant.");
      const refused = decideReversement(ctx.db, rev, res.data, ctx.user!.id);
      if (refused) return refused;
      const { decision, transactionRef, notes } = res.data;
      audit(
        ctx.user!.id,
        `ambassador.payout.${decision === "PAYE" ? "paid" : "rejected"}`,
        rev.requestId,
        transactionRef || notes,
      );
      commit();
      return ok({
        payout: toAmbassadorPayout(rev),
        message: decision === "PAYE" ? `Versement enregistré (réf. ${transactionRef}).` : "Demande de retrait rejetée.",
      });
    }),
  },
];
