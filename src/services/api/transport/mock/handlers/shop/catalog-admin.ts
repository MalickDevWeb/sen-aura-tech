/** Catalogue : écritures réservées à l'administration. */
import {
  adminProductCreateSchema,
  adminProductUpdateSchema,
  normalizeProductBody,
} from "../../../../contract/domains/shop.schemas";
import { audit, commit } from "../../db";
import { fail, ok, type MockRoute } from "../../router";
import {
  OFFICIAL_VENDOR_ID,
  OFFICIAL_VENDOR_NAME,
  applyProductFields,
  check,
  newProduct,
  toVendorProduct,
} from "./shared";

export const catalogAdminRoutes: MockRoute[] = [
  /* ---------------- Catalogue : écritures admin ---------------- */
  {
    method: "POST",
    path: "/api/db/products",
    auth: ["ADMIN"],
    handler: (ctx) => {
      const v = check(adminProductCreateSchema, normalizeProductBody(ctx.body));
      if ("error" in v) return v.error;
      const product = newProduct(OFFICIAL_VENDOR_ID, OFFICIAL_VENDOR_NAME);
      applyProductFields(product, v.data);
      ctx.db.products.unshift(product);
      audit(ctx.user!.id, "PRODUCT_CREATED", product.id, `${product.name} (admin)`);
      commit();
      return ok({ product: toVendorProduct(product) }, 201);
    },
  },
  {
    method: "PUT",
    path: "/api/db/products/:id",
    auth: ["ADMIN"],
    handler: (ctx) => {
      const product = ctx.db.products.find((p) => p.id === ctx.params.id);
      if (!product) return fail(404, "Produit introuvable.");
      const v = check(adminProductUpdateSchema, normalizeProductBody(ctx.body));
      if ("error" in v) return v.error;
      applyProductFields(product, v.data);
      audit(ctx.user!.id, "PRODUCT_UPDATED", product.id, `${Object.keys(v.data).join(",")} (admin)`);
      commit();
      return ok({ product: toVendorProduct(product) });
    },
  },
  {
    method: "DELETE",
    path: "/api/db/products/:id",
    auth: ["ADMIN"],
    handler: (ctx) => {
      const product = ctx.db.products.find((p) => p.id === ctx.params.id);
      if (!product) return fail(404, "Produit introuvable.");
      ctx.db.products = ctx.db.products.filter((p) => p.id !== product.id);
      audit(ctx.user!.id, "PRODUCT_DELETED", product.id, `${product.name} (admin)`);
      commit();
      return ok({ id: product.id });
    },
  },
];
