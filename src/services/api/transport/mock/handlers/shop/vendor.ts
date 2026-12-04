/** Espace vendeur : produits, commandes reçues, fiche boutique. */
import { markCancelled } from "./order-view";
import { expireUnpaidOrders } from "./cancellation";
import { withPublicRating } from "./shop-rating";
import { SHARED_ORDER_MESSAGE, checkOrderStatusChange, restocksOnChange } from "@/domains/commerce";
import type { OrderStatus, VendorOrderDTO } from "../../../../contract/domains/shop.types";
import {
  normalizeProductBody,
  vendorOrderStatusSchema,
  vendorProductCreateSchema,
  vendorProductUpdateSchema,
  vendorProfileSchema,
} from "../../../../contract/domains/shop.schemas";
import { audit, commit } from "../../db";
import { fail, ok, type MockRoute } from "../../router";
import {
  OFFICIAL_VENDOR_ID,
  OFFICIAL_VENDOR_NAME,
  applyProductFields,
  byNewest,
  check,
  isAdmin,
  isApprovedVendor,
  newProduct,
  nowIso,
  ownProduct,
  restock,
  shopNameOf,
  toShopOrder,
  toVendorOrder,
  toVendorProduct,
  vendorShops,
} from "./shared";

export const vendorRoutes: MockRoute[] = [
  /* ---------------- Vendeur : produits ---------------- */
  {
    method: "GET",
    path: "/api/vendor/products",
    auth: ["VENDEUR"],
    handler: (ctx) => {
      const list = ctx.db.products
        .filter((p) => isAdmin(ctx) || p.ownerId === ctx.user!.id)
        .map(toVendorProduct)
        .sort(byNewest);
      return ok({ count: list.length, products: list });
    },
  },
  {
    method: "POST",
    path: "/api/vendor/products",
    auth: ["VENDEUR"],
    handler: (ctx) => {
      const user = ctx.user!;
      if (!isAdmin(ctx) && !isApprovedVendor(ctx.db, user)) {
        return fail(
          403,
          "Votre boutique est en attente de validation par SEN AURA TECH : la publication sera possible après validation.",
        );
      }
      const v = check(vendorProductCreateSchema, normalizeProductBody(ctx.body));
      if ("error" in v) return v.error;
      const product = isAdmin(ctx)
        ? newProduct(OFFICIAL_VENDOR_ID, OFFICIAL_VENDOR_NAME)
        : newProduct(user.id, shopNameOf(ctx.db, user));
      applyProductFields(product, v.data);
      ctx.db.products.unshift(product);
      audit(user.id, "PRODUCT_CREATED", product.id, product.name);
      commit();
      return ok({ product: toVendorProduct(product) }, 201);
    },
  },
  {
    method: "PUT",
    path: "/api/vendor/products/:id",
    auth: ["VENDEUR"],
    handler: (ctx) => {
      const found = ownProduct(ctx);
      if ("error" in found) return found.error;
      if (!isAdmin(ctx) && found.product.status === "SUSPENDU") {
        return fail(403, "Ce produit a été suspendu par SEN AURA TECH : contactez l'équipe pour le réactiver.");
      }
      const v = check(vendorProductUpdateSchema, normalizeProductBody(ctx.body));
      if ("error" in v) return v.error;
      applyProductFields(found.product, v.data);
      audit(ctx.user!.id, "PRODUCT_UPDATED", found.product.id, Object.keys(v.data).join(","));
      commit();
      return ok({ product: toVendorProduct(found.product) });
    },
  },
  {
    method: "DELETE",
    path: "/api/vendor/products/:id",
    auth: ["VENDEUR"],
    handler: (ctx) => {
      const found = ownProduct(ctx);
      if ("error" in found) return found.error;
      ctx.db.products = ctx.db.products.filter((p) => p.id !== found.product.id);
      audit(ctx.user!.id, "PRODUCT_DELETED", found.product.id, found.product.name);
      commit();
      return ok({ id: found.product.id });
    },
  },

  /* ---------------- Vendeur : commandes ---------------- */
  {
    method: "GET",
    path: "/api/vendor/orders",
    auth: ["VENDEUR"],
    handler: (ctx) => {
      expireUnpaidOrders(ctx.db);
      if (isAdmin(ctx)) {
        const all = ctx.db.orders.map((o) => toShopOrder(o, ctx.db)).sort(byNewest);
        return ok({ count: all.length, orders: all });
      }
      const orders = ctx.db.orders
        .map((o) => toVendorOrder(o, ctx.user!.id, ctx.db))
        .filter((o): o is VendorOrderDTO => !!o)
        .sort(byNewest);
      return ok({ count: orders.length, orders });
    },
  },
  {
    method: "PUT",
    path: "/api/vendor/orders/:id/status",
    auth: ["VENDEUR"],
    handler: (ctx) => {
      const v = check(vendorOrderStatusSchema, ctx.body);
      if ("error" in v) return v.error;
      const order = ctx.db.orders.find((o) => o.id === ctx.params.id);
      const vendorId = ctx.user!.id;
      const view = order && !isAdmin(ctx) ? toVendorOrder(order, vendorId, ctx.db) : null;
      if (!order || (!isAdmin(ctx) && !view)) return fail(404, "Commande introuvable.");
      if (view?.isShared) return fail(403, SHARED_ORDER_MESSAGE);
      const current = (order.status || "EN_ATTENTE") as OrderStatus;
      const next = v.data.status as OrderStatus;
      if (current === next) return ok({ order: view || toShopOrder(order, ctx.db) });
      // Cycle de vie du domaine Commerce (même règle que l'écran vendeur et l'admin).
      const refused = checkOrderStatusChange(current, next);
      if (refused) return fail(409, refused);
      if (restocksOnChange(current, next)) restock(ctx.db, order);
      if (next === "ANNULEE") markCancelled(order, isAdmin(ctx) ? "ADMIN" : "VENDEUR", nowIso());
      else order.status = next;
      (order as any).updatedAt = nowIso();
      audit(vendorId, "ORDER_STATUS", order.id, `${current} → ${next}`);
      commit();
      return ok({ order: isAdmin(ctx) ? toShopOrder(order, ctx.db) : toVendorOrder(order, vendorId, ctx.db) });
    },
  },

  /* ---------------- Vendeur : fiche boutique ---------------- */
  {
    method: "GET",
    path: "/api/vendor/profile",
    auth: ["VENDEUR"],
    handler: (ctx) => {
      const shop = vendorShops(ctx.db).find((s) => s.vendorId === ctx.user!.id);
      return ok({ profile: shop ? withPublicRating(ctx.db, shop) : null });
    },
  },
  {
    method: "POST",
    path: "/api/vendor/profile",
    auth: ["VENDEUR"],
    handler: (ctx) => {
      const v = check(vendorProfileSchema, ctx.body);
      if ("error" in v) return v.error;
      const user = ctx.user!;
      const shops = vendorShops(ctx.db);
      let shop = shops.find((s) => s.vendorId === user.id);
      if (!shop) {
        shop = {
          vendorId: user.id,
          shopName: "",
          category: "",
          region: user.region,
          address: "",
          phone: "",
          description: "",
          guarantees: "",
          logo: "",
          isOpen: true,
          updatedAt: nowIso(),
        };
        shops.push(shop);
      }
      const d = v.data;
      shop.shopName = d.shopName;
      for (const k of ["category", "region", "address", "phone", "description", "guarantees", "logo"] as const)
        if (d[k] !== undefined) shop[k] = d[k] as string;
      if (d.isOpen !== undefined) shop.isOpen = d.isOpen;
      shop.updatedAt = nowIso();
      // Le nom de la boutique suit sur ses produits.
      for (const p of ctx.db.products) if (p.ownerId === user.id) p.vendorName = shop.shopName;
      const row = ctx.db.profiles.find((p) => p.user_id === user.id && p.profile_type === "VENDEUR");
      if (row) row.company_name = shop.shopName;
      audit(user.id, "VENDOR_PROFILE_SAVED", user.id, shop.shopName);
      commit();
      return ok({ profile: withPublicRating(ctx.db, shop) });
    },
  },
];
