/** Espace client : devis, commandes, réservations, factures. */
import { type ClientCourseDTO, type ClientStatsDTO } from "../../../../contract/domains/workspace";
import { ok, type MockRoute } from "../../router";
import { byDateDesc, withSeed } from "./shared";
import { orderView } from "../shop/order-view";
import { expireUnpaidOrders } from "../shop/cancellation";
import { clientBookingView } from "./client-bookings";
import { liveQuotes, refreshQuotePayments } from "../quotes/devis-effects";

export const clientRoutes: MockRoute[] = [
  /* ---------- Client ---------- */
  {
    method: "GET",
    path: "/api/client/quotes",
    auth: "user",
    handler: withSeed((ctx) => {
      // Règlement des devis acceptés à jour ; devis archivés (« supprimés ») cachés.
      refreshQuotePayments(ctx.db);
      return ok({
        quotes: liveQuotes(ctx.db)
          .filter((q) => q.userId === ctx.user!.id)
          .sort(byDateDesc),
      });
    }),
  },
  {
    method: "GET",
    path: "/api/client/orders",
    auth: "user",
    handler: withSeed((ctx) => {
      expireUnpaidOrders(ctx.db); // commandes impayées après le délai : ANNULEE, motif EXPIREE
      return ok({
        orders: ctx.db.orders
          .filter((o) => o.userId === ctx.user!.id)
          .map((o) => {
            const { vendorIds: _v, ...view } = orderView(o, ctx.db);
            return view;
          })
          .sort(byDateDesc),
      });
    }),
  },
  {
    method: "GET",
    path: "/api/client/bookings",
    auth: "user",
    handler: withSeed((ctx) =>
      ok({
        bookings: ctx.db.bookings
          .filter((b) => b.clientId === ctx.user!.id)
          .sort(byDateDesc)
          .map(clientBookingView),
      }),
    ),
  },
  {
    method: "GET",
    path: "/api/client/courses",
    auth: "user",
    handler: withSeed((ctx) => {
      const courses: ClientCourseDTO[] = [];
      for (const e of ctx.db.enrollments.filter((x) => x.userId === ctx.user!.id).sort(byDateDesc)) {
        const c = ctx.db.courses.find((x) => x.id === e.courseId);
        if (!c) continue;
        const { ownerId: _o, status: _s, instructor: _i, duration: _d, studentsCount: _c, createdAt: _ca, ...course } = c as typeof c & { createdAt?: string };
        courses.push({
          ...course,
          enrollmentId: e.id,
          progressPercent: e.progressPercent,
          certificateId: e.certificateId,
          enrolledAt: e.createdAt,
        });
      }
      return ok({ courses });
    }),
  },
  {
    method: "GET",
    path: "/api/client/tickets",
    auth: "user",
    handler: withSeed((ctx) =>
      ok({ tickets: ctx.db.tickets.filter((t) => t.userId === ctx.user!.id).sort(byDateDesc) }),
    ),
  },
  {
    method: "GET",
    path: "/api/client/stats",
    auth: "user",
    handler: withSeed((ctx) => {
      const me = ctx.user!.id;
      const quotes = ctx.db.quotes.filter((q) => q.userId === me);
      const orders = ctx.db.orders.filter((o) => o.userId === me);
      const bookings = ctx.db.bookings.filter((b) => b.clientId === me);
      const enrollments = ctx.db.enrollments.filter(
        (e) => e.userId === me && ctx.db.courses.some((c) => c.id === e.courseId),
      );
      const stats: ClientStatsDTO = {
        quotes: quotes.length,
        quotesAwaitingDecision: quotes.filter((q) => q.status === "PROPOSITION_ENVOYEE").length,
        orders: orders.length,
        ordersInProgress: orders.filter((o) => o.status !== "LIVREE" && o.status !== "ANNULEE").length,
        totalPaidFCFA: orders
          .filter((o) => o.paymentStatus === "SUCCES")
          .reduce((s, o) => s + (Number(o.totalFCFA) || 0), 0),
        bookings: bookings.length,
        upcomingBookings: bookings.filter((b) => b.status === "CONFIRMEE" || b.status === "EN_COURS").length,
        courses: enrollments.length,
        certificates: enrollments.filter((e) => !!e.certificateId).length,
        openTickets: ctx.db.tickets.filter((t) => t.userId === me && t.status !== "RESOLU").length,
      };
      return ok({ stats });
    }),
  },
];
