/** Marketplace : réservations de techniciens. */
import type { MarketplaceBookingDTO, MyBookingDTO } from "../../../../contract/domains/shop.types";
import { bookingSchema } from "../../../../contract/domains/shop.schemas";
import { fail, ok, type MockRoute } from "../../router";
import { isObject } from "../shared";
import { byNewest, check, createBooking, isAdmin } from "./shared";

export const bookingRoutes: MockRoute[] = [
  /* ---------------- Marketplace : réservations ---------------- */
  {
    method: "POST",
    path: "/api/marketplace/book",
    auth: "user",
    handler: (ctx) => {
      const v = check(bookingSchema, ctx.body);
      if ("error" in v) return v.error;
      return createBooking(ctx, v.data);
    },
  },
  {
    method: "GET",
    path: "/api/marketplace/bookings",
    auth: "user",
    handler: (ctx) => {
      const me = ctx.user!.id;
      const myProIds = new Set(ctx.db.providers.filter((p) => p.userId === me).map((p) => p.id));
      const bookings: MyBookingDTO[] = (ctx.db.bookings as unknown as MarketplaceBookingDTO[])
        .filter((b) => b.clientId === me || myProIds.has(b.proId))
        .map((b) => ({ ...b, as: b.clientId === me ? ("CLIENT" as const) : ("PRO" as const) }))
        .sort(byNewest);
      return ok({ bookings });
    },
  },
  {
    method: "POST",
    path: "/api/db/bookings",
    auth: "user",
    handler: (ctx) => {
      const body = isObject(ctx.body) ? ctx.body : {};
      const id = typeof body.id === "string" && /^[A-Za-z0-9_-]{3,60}$/.test(body.id) ? body.id : undefined;
      if (id) {
        const existing = ctx.db.bookings.find((b) => b.id === id);
        if (existing) {
          if (existing.clientId !== ctx.user!.id && !isAdmin(ctx))
            return fail(409, "Cette référence de réservation est déjà utilisée.");
          return ok({ booking: existing, duplicate: true });
        }
      }
      const v = check(bookingSchema, {
        proId: body.proId,
        date: body.date,
        time: body.time,
        address: body.address,
        description: body.description || undefined,
      });
      if ("error" in v) return v.error;
      return createBooking(ctx, v.data, { id });
    },
  },
  {
    method: "GET",
    path: "/api/db/bookings",
    auth: ["ADMIN"],
    handler: (ctx) => {
      const list = [...ctx.db.bookings].sort(byNewest);
      return ok({ count: list.length, bookings: list });
    },
  },
];
