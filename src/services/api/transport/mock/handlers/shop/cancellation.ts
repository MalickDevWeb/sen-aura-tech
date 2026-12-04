/**
 * Faux serveur (commerce, routes v1) : annulation d'une commande par son client (M17) et expiration des commandes
 * impayées (tâche planifiée du backend, simulée à la lecture). Contrat : contract/domains/shop/commerce-v1.ts.
 */
import {
  ORDER_EXPIRY_HOURS,
  clientCancelRefusal,
  isOrderExpired,
  type OrderStatus,
  type PaymentStatus,
} from "@/domains/commerce";
import { orderCancelSchema } from "../../../../contract/domains/shop/commerce-v1";
import { audit, commit, type MockDbData } from "../../db";
import { fail, ok, type MockRoute } from "../../router";
import { markCancelled, type StoredOrder } from "./order-view";
import { check, isAdmin, nowIso, restock, toShopOrder } from "./shared";

const NOT_FOUND = "Commande introuvable.";

/**
 * Commandes EN_ATTENTE dont le paiement n'est pas confirmé 72 h après leur création : ANNULEE, motif EXPIREE, stock
 * restitué une fois. La date d'annulation est l'échéance (création + délai), comme pour la tâche planifiée.
 */
export function expireUnpaidOrders(db: MockDbData): void {
  const now = Date.now();
  let changed = false;
  for (const order of db.orders as StoredOrder[]) {
    const status = (order.status || "EN_ATTENTE") as OrderStatus;
    const view = { status, paymentStatus: order.paymentStatus as PaymentStatus, createdAt: order.createdAt };
    if (!isOrderExpired(view, now)) continue;
    const dueAt = new Date(Date.parse(order.createdAt) + ORDER_EXPIRY_HOURS * 3_600_000).toISOString();
    restock(db, order);
    markCancelled(order, "EXPIREE", dueAt);
    audit("systeme", "ORDER_EXPIRED", order.id, `impayée après ${ORDER_EXPIRY_HOURS} h`);
    changed = true;
  }
  if (changed) commit();
}

export const cancellationRoutes: MockRoute[] = [
  {
    method: "POST",
    path: "/api/v1/commerce/commandes/:id/annulation",
    auth: "user",
    handler: (ctx) => {
      expireUnpaidOrders(ctx.db);
      const order = ctx.db.orders.find((o) => o.id === ctx.params.id) as StoredOrder | undefined;
      // Commande d'un autre client : même réponse qu'une commande inconnue (rien ne fuit). L'admin passe par sa route.
      if (!order || (order.userId !== ctx.user!.id && !isAdmin(ctx))) return fail(404, NOT_FOUND);
      const v = check(orderCancelSchema, ctx.body ?? {});
      if ("error" in v) return v.error;
      const refused = clientCancelRefusal(
        (order.status || "EN_ATTENTE") as OrderStatus,
        order.paymentStatus as PaymentStatus,
      );
      if (refused) return fail(409, refused);
      restock(ctx.db, order);
      markCancelled(order, "CLIENT", nowIso(), v.data.reason || undefined);
      audit(ctx.user!.id, "ORDER_CANCELLED_BY_CLIENT", order.id, v.data.reason || "sans motif");
      commit();
      return ok({ order: toShopOrder(order, ctx.db) });
    },
  },
];
