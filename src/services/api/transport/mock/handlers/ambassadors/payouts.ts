/** Commissions et retraits des ambassadeurs. */
import type { AmbassadorPayoutDTO } from "../../../../contract/types";
import { payoutProcessSchema, payoutRequestSchema } from "../../../../contract/domains/ambassadors.schemas";
import { validate } from "@/shared/validation";
import { checkAmbassadorPayout } from "@/domains/ambassadeurs";
import { audit, commit, newId } from "../../db";
import { fail, ok, type MockRoute } from "../../router";
import { minWithdrawal } from "../shared";
import { byDateDesc, invalid, ownsMoney, scoped, summaryFor, withSeed } from "./shared";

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
      const summary = summaryFor(ctx.db, scope.code);
      const refusedPayout = checkAmbassadorPayout(
        amountFCFA,
        summary.availableForWithdrawalFCFA,
        minWithdrawal(ctx.db),
      );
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
    handler: withSeed((ctx) =>
      ok({ payouts: [...ctx.db.payouts].sort((a, b) => (b.requestedAt || "").localeCompare(a.requestedAt || "")) }),
    ),
  },
  {
    method: "POST",
    path: "/api/ambassadors/payouts/:id/process",
    auth: ["ADMIN"],
    handler: withSeed((ctx) => {
      const payout = ctx.db.payouts.find((p) => p.id === ctx.params.id);
      if (!payout) return fail(404, "Demande de retrait introuvable.");
      if (payout.status !== "EN_ATTENTE") return fail(409, "Cette demande de retrait a déjà été traitée.");
      const res = validate(payoutProcessSchema, ctx.body);
      if (!res.ok) return invalid(res.errors);
      const { decision, transactionRef, notes } = res.data;
      if (decision === "PAYE") {
        const ref = transactionRef!.toUpperCase();
        if (ctx.db.payouts.some((p) => p.id !== payout.id && (p.transactionRef || "").toUpperCase() === ref)) {
          return fail(409, "Cette référence de transaction est déjà enregistrée pour un autre versement.", {
            fieldErrors: { transactionRef: "Référence déjà utilisée." },
          });
        }
        payout.transactionRef = transactionRef;
      }
      payout.status = decision;
      payout.notes = notes;
      payout.processedAt = new Date().toISOString();
      audit(
        ctx.user!.id,
        `ambassador.payout.${decision === "PAYE" ? "paid" : "rejected"}`,
        payout.id,
        transactionRef || notes,
      );
      commit();
      return ok({
        payout,
        message: decision === "PAYE" ? `Versement enregistré (réf. ${transactionRef}).` : "Demande de retrait rejetée.",
      });
    }),
  },
];
