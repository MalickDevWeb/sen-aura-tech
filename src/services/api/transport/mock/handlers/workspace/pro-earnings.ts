/** Prestataire pro : chiffres, gains, retraits, réservations. */
import { minWithdrawal, overMaxWithdrawal } from "../shared";
import { checkBookingChange, checkProPayout, type BookingStatus } from "@/domains/prestations";
import type { BookingDTO } from "../../../../contract/types";
import { proBookingStatusSchema, proPayoutSchema, type ProStatsDTO } from "../../../../contract/domains/workspace";
import { audit, commit, newId } from "../../db";
import { fail, ok, type MockRoute } from "../../router";
import {
  PRO,
  type WsPayout,
  byDateDesc,
  earningsOf,
  guardActivePro,
  isAdmin,
  missionsOf,
  parseBody,
  payoutsOf,
  portfolioOf,
  providerOfUser,
  toPayoutDTO,
  visibleMissions,
  withSeed,
} from "./shared";

export const proEarningRoutes: MockRoute[] = [
  /* ---------- Chiffres, gains, retraits, réservations ---------- */
  {
    method: "GET",
    path: "/api/pro/stats",
    auth: PRO,
    handler: withSeed((ctx) => {
      const denied = guardActivePro(ctx);
      if (denied) return denied;
      const me = ctx.user!;
      const provider = providerOfUser(ctx.db, me.id);
      const mine = missionsOf(ctx.db).filter((m) => m.proUserId === me.id);
      const visible = visibleMissions(ctx.db, me, false);
      const earnings = earningsOf(ctx.db, me.id);
      const stats: ProStatsDTO = {
        isOnline: provider ? (provider.isOnline ?? provider.available) : false,
        availableMissions: visible.filter((m) => m.status === "NOUVELLE").length,
        activeMissions: mine.filter((m) => m.status === "ACCEPTEE" || m.status === "EN_COURS").length,
        completedMissions: mine.filter((m) => m.status === "TERMINEE").length,
        totalEarnedFCFA: earnings.totalEarnedFCFA,
        availableBalanceFCFA: earnings.availableBalanceFCFA,
        rating: Number(provider?.rating) || 0,
        reviewsCount: Number(provider?.reviewsCount) || 0,
        verified: !!provider?.verified,
        portfolioCount: portfolioOf(ctx.db).filter((p) => p.proUserId === me.id).length,
      };
      return ok({ stats });
    }),
  },
  {
    method: "GET",
    path: "/api/pro/earnings",
    auth: PRO,
    handler: withSeed((ctx) => {
      const denied = guardActivePro(ctx);
      if (denied) return denied;
      const me = ctx.user!.id;
      const payoutHistory = payoutsOf(ctx.db)
        .filter((p) => p.proUserId === me)
        .sort((a, b) => Date.parse(b.requestedAt) - Date.parse(a.requestedAt))
        .map(toPayoutDTO);
      return ok({ earnings: earningsOf(ctx.db, me), payoutHistory });
    }),
  },
  {
    method: "POST",
    path: "/api/pro/payouts/request",
    auth: PRO,
    handler: withSeed((ctx) => {
      const denied = guardActivePro(ctx);
      if (denied) return denied;
      const parsed = parseBody(proPayoutSchema, ctx.body);
      if ("res" in parsed) return parsed.res;
      const me = ctx.user!.id;
      const { amountFCFA, paymentMethod, phone } = parsed.data;
      const balance = earningsOf(ctx.db, me).availableBalanceFCFA;
      const refused =
        overMaxWithdrawal(ctx.db, "PRESTATIONS", amountFCFA) ??
        checkProPayout(amountFCFA, balance, minWithdrawal(ctx.db, "PRESTATIONS"));
      if (refused) {
        const msg =
          amountFCFA > balance
            ? `Montant supérieur à votre solde disponible (${balance.toLocaleString("fr-FR")} FCFA).`
            : refused;
        return fail(400, msg, { fieldErrors: { amountFCFA: msg }, availableBalanceFCFA: balance });
      }
      const payout: WsPayout = {
        id: newId("PRET"),
        proUserId: me,
        amountFCFA,
        method: paymentMethod,
        phone,
        status: "EN_ATTENTE",
        requestedAt: new Date().toISOString(),
      };
      payoutsOf(ctx.db).unshift(payout);
      audit(me, "PRO_PAYOUT_REQUEST", payout.id, `${amountFCFA} FCFA`);
      commit();
      return ok({ payout: toPayoutDTO(payout), earnings: earningsOf(ctx.db, me) }, 201);
    }),
  },
  {
    method: "GET",
    path: "/api/pro/bookings",
    auth: PRO,
    handler: withSeed((ctx) => {
      const denied = guardActivePro(ctx);
      if (denied) return denied;
      const provider = providerOfUser(ctx.db, ctx.user!.id);
      const bookings: BookingDTO[] = provider
        ? ctx.db.bookings.filter((b) => b.proId === provider.id).sort(byDateDesc)
        : [];
      return ok({ bookings });
    }),
  },

  {
    method: "PUT",
    path: "/api/pro/bookings/:id/status",
    auth: PRO,
    handler: withSeed((ctx) => {
      const denied = guardActivePro(ctx);
      if (denied) return denied;
      const booking = ctx.db.bookings.find((b) => b.id === ctx.params.id) as
        (BookingDTO & { status: string; updatedAt?: string }) | undefined;
      if (!booking) return fail(404, "Réservation introuvable.");
      const provider = providerOfUser(ctx.db, ctx.user!.id);
      if (!isAdmin(ctx) && (!provider || booking.proId !== provider.id))
        return fail(403, "Cette réservation est adressée à un autre prestataire.");
      const parsed = parseBody(proBookingStatusSchema, ctx.body);
      if ("res" in parsed) return parsed.res;
      const next = parsed.data.status;
      const refused = checkBookingChange(booking.status as BookingStatus, next as BookingStatus);
      if (refused) return fail(409, refused);
      booking.status = next;
      booking.updatedAt = new Date().toISOString();
      audit(ctx.user!.id, "PRO_BOOKING_STATUS", booking.id, next);
      commit();
      return ok({ booking });
    }),
  },
];
