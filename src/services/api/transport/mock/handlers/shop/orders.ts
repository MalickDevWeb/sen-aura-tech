/** Panier et commandes : passage de commande, suivi client, statuts admin. */
import { checkOrderStatusChange, paymentLifecycle, restocksOnChange } from "@/domains/commerce";
import type { OrderStatus } from "../../../../contract/domains/shop.types";
import { adminOrderUpdateSchema, checkoutSchema, guestCheckoutSchema } from "../../../../contract/domains/shop.schemas";
import { audit, commit } from "../../db";
import { fail, ok, type MockRoute } from "../../router";
import { isObject } from "../shared";
import { markCancelled } from "./order-view";
import { expireUnpaidOrders } from "./cancellation";
import { byNewest, check, createOrder, isAdmin, nowIso, restock, toShopOrder } from "./shared";

export const orderRoutes: MockRoute[] = [
  /* ---------------- Panier / commandes ---------------- */
  {
    method: "POST",
    path: "/api/checkout/process",
    auth: "public",
    handler: (ctx) => {
      const v = check(ctx.user ? checkoutSchema : guestCheckoutSchema, ctx.body);
      if ("error" in v) return v.error;
      return createOrder(ctx, v.data);
    },
  },
  {
    method: "GET",
    path: "/api/orders",
    auth: "user",
    handler: (ctx) => {
      expireUnpaidOrders(ctx.db);
      const list = ctx.db.orders
        .filter((o) => isAdmin(ctx) || (o.userId && o.userId === ctx.user!.id))
        .map((o) => toShopOrder(o, ctx.db))
        .sort(byNewest);
      return ok({ count: list.length, orders: list });
    },
  },
  {
    method: "GET",
    path: "/api/orders/:id",
    auth: "user",
    handler: (ctx) => {
      expireUnpaidOrders(ctx.db);
      const o = ctx.db.orders.find((x) => x.id === ctx.params.id);
      if (!o || (!isAdmin(ctx) && o.userId !== ctx.user!.id)) return fail(404, "Commande introuvable.");
      return ok({ order: toShopOrder(o, ctx.db) });
    },
  },
  {
    method: "POST",
    path: "/api/db/orders",
    auth: "user",
    handler: (ctx) => {
      const body = isObject(ctx.body) ? ctx.body : {};
      const id = typeof body.id === "string" && /^[A-Za-z0-9_-]{3,60}$/.test(body.id) ? body.id : undefined;
      if (id) {
        const existing = ctx.db.orders.find((o) => o.id === id);
        if (existing) {
          if (existing.userId !== ctx.user!.id && !isAdmin(ctx))
            return fail(409, "Cette référence de commande est déjà utilisée.");
          return ok({ order: toShopOrder(existing, ctx.db), duplicate: true });
        }
      }
      const pm = String(body.paymentMethod || "").toLowerCase();
      const request = {
        items: Array.isArray(body.items)
          ? body.items.map((i: any) => ({ productId: i?.product?.id ?? i?.productId, quantity: i?.quantity }))
          : [],
        paymentMethod: pm.includes("orange") ? "orange_money" : "wave",
        customer: { address: body.shippingAddress, region: body.region || undefined },
        channel: "PANIER",
      };
      const v = check(checkoutSchema, request);
      if ("error" in v) return v.error;
      return createOrder(ctx, v.data, { id });
    },
  },
  {
    method: "GET",
    path: "/api/db/orders",
    auth: ["ADMIN"],
    handler: (ctx) => {
      expireUnpaidOrders(ctx.db);
      const list = ctx.db.orders.map((o) => toShopOrder(o, ctx.db)).sort(byNewest);
      return ok({ count: list.length, orders: list });
    },
  },
  {
    method: "PUT",
    path: "/api/db/orders/:id",
    auth: ["ADMIN"],
    handler: (ctx) => {
      const v = check(adminOrderUpdateSchema, ctx.body);
      if ("error" in v) return v.error;
      const order = ctx.db.orders.find((o) => o.id === ctx.params.id);
      if (!order) return fail(404, "Commande introuvable.");
      const changes: string[] = [];
      if (v.data.status && v.data.status !== order.status) {
        // L'admin suit le même cycle (ex. une commande livrée ne peut plus être annulée : le stock serait restitué deux fois).
        const current = (order.status || "EN_ATTENTE") as OrderStatus;
        const refused = checkOrderStatusChange(current, v.data.status as OrderStatus);
        if (refused) return fail(409, refused, { fieldErrors: { status: refused } });
        if (restocksOnChange(current, v.data.status as OrderStatus)) restock(ctx.db, order);
        changes.push(`statut ${order.status} → ${v.data.status}`);
        if (v.data.status === "ANNULEE") markCancelled(order, "ADMIN", nowIso());
        else order.status = v.data.status;
      }
      if (v.data.paymentStatus && v.data.paymentStatus !== order.paymentStatus) {
        if (!paymentLifecycle.can(order.paymentStatus as never, v.data.paymentStatus as never)) {
          const msg =
            order.paymentStatus === "SUCCES"
              ? "Ce paiement est déjà confirmé : il ne peut plus être modifié."
              : "Changement de paiement impossible.";
          return fail(409, msg, { fieldErrors: { paymentStatus: msg } });
        }
        changes.push(`paiement ${order.paymentStatus} → ${v.data.paymentStatus}`);
        order.paymentStatus = v.data.paymentStatus;
      }
      (order as any).updatedAt = nowIso();
      audit(ctx.user!.id, "ORDER_ADMIN_UPDATE", order.id, changes.join(" ; ") || "aucun changement");
      commit();
      return ok({ order: toShopOrder(order, ctx.db) });
    },
  },
];
