/** Classement du réseau et statistiques. */
import type { AmbassadorLeaderboardRowDTO, AmbassadorStatsDTO } from "../../../../contract/domains/ambassadors";
import { ADMIN_ONLY_PROSPECT_STATUSES } from "../../../../contract/domains/ambassadors.schemas";
import { ok, type MockRoute } from "../../router";
import { EARNED_COMMISSION, apps, ownsMoney, scoped, sum, withSeed } from "./shared";

export const leaderboardRoutes: MockRoute[] = [
  /* ---------- Classement & statistiques ---------- */
  {
    method: "GET",
    path: "/api/ambassadors/leaderboard",
    auth: "user",
    handler: scoped((ctx) => {
      const rows = apps(ctx.db)
        .filter((a) => a.status === "VALIDE" && a.ambassadorCode)
        .map((a) => {
          const code = a.ambassadorCode!;
          const prospects = ctx.db.prospects.filter((p) => p.ambassadorCode === code || p.ambassadorId === code);
          return {
            code,
            name: a.fullName,
            city: a.city || "",
            prospectsCount: prospects.length,
            projectsCount: prospects.filter((p) =>
              (ADMIN_ONLY_PROSPECT_STATUSES as readonly string[]).includes(p.status),
            ).length,
            commissionsEarnedFCFA: sum(
              ctx.db.commissions.filter((c) => ownsMoney(code, c) && EARNED_COMMISSION.includes(c.status)),
              (c) => c.commissionAmountFCFA,
            ),
          };
        })
        .sort(
          (x, y) =>
            y.commissionsEarnedFCFA - x.commissionsEarnedFCFA ||
            y.projectsCount - x.projectsCount ||
            y.prospectsCount - x.prospectsCount,
        );
      const leaderboard: AmbassadorLeaderboardRowDTO[] = rows.map((r, i) => ({
        ...r,
        rank: i + 1,
        badge: i === 0 ? "Meilleur apporteur" : r.projectsCount > 0 ? "Apporteur confirmé" : "Challenger",
      }));
      return ok({ leaderboard });
    }),
  },
  {
    method: "GET",
    path: "/api/ambassadors/stats",
    auth: ["ADMIN"],
    handler: withSeed((ctx) => {
      const all = apps(ctx.db);
      const pending = ctx.db.payouts.filter((p) => p.status === "EN_ATTENTE");
      const stats: AmbassadorStatsDTO = {
        totalAmbassadors: all.filter((a) => a.status === "VALIDE").length,
        suspendedAmbassadors: all.filter((a) => a.status === "SUSPENDU").length,
        pendingApplications: all.filter((a) => a.status === "EN_ATTENTE").length,
        totalProspects: ctx.db.prospects.length,
        signedDeals: ctx.db.prospects.filter((p) =>
          (ADMIN_ONLY_PROSPECT_STATUSES as readonly string[]).includes(p.status),
        ).length,
        totalPipelineFCFA: sum(ctx.db.prospects, (p) => p.estimatedBudgetFCFA),
        totalCommissionsFCFA: sum(
          ctx.db.commissions.filter((c) => EARNED_COMMISSION.includes(c.status)),
          (c) => c.commissionAmountFCFA,
        ),
        totalPaidOutFCFA: sum(
          ctx.db.payouts.filter((p) => p.status === "PAYE"),
          (p) => p.amountFCFA,
        ),
        pendingPayoutsCount: pending.length,
        pendingPayoutsAmountFCFA: sum(pending, (p) => p.amountFCFA),
      };
      return ok({ stats });
    }),
  },
];
