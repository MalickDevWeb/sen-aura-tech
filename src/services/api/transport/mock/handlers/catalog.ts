/**
 * Lectures publiques du catalogue (boutique, academy, prestataires) utilisées au chargement du site.
 * Les écritures (vendeur, formateur, admin) appartiennent aux agents de domaine (voir endpoints.ts).
 */
import { ok, type MockRoute } from "../router";
import { inCatalog } from "./academy/course-state";
import { toCourseDTO } from "./academy/mappers";
import { productView } from "./shop/product-view";

export const catalogRoutes: MockRoute[] = [
  {
    method: "GET",
    path: "/api/db/products",
    auth: "public",
    handler: (ctx) => {
      // Produits publiés, hors boutiques fermées par leur vendeur (le paiement les refuse déjà : 409).
      const closed = new Set((ctx.db.vendorShops ?? []).filter((s) => s.isOpen === false).map((s) => s.vendorId));
      const products = ctx.db.products.filter((p) => p.status === "PUBLIE" && !closed.has(p.ownerId));
      return ok({ products: products.map(productView) });
    },
  },
  {
    method: "GET",
    path: "/api/courses",
    auth: "public",
    handler: (ctx) => {
      const courses = ctx.db.courses.filter((c) => inCatalog(ctx.db, c)).map((c) => toCourseDTO(c, ctx.db, false));
      return ok({ count: courses.length, courses });
    },
  },
  {
    method: "GET",
    path: "/api/db/courses",
    auth: "public",
    handler: (ctx) => {
      const courses = ctx.db.courses.filter((c) => inCatalog(ctx.db, c)).map((c) => toCourseDTO(c, ctx.db, false));
      return ok({ count: courses.length, courses });
    },
  },
  {
    method: "GET",
    path: "/api/db/providers",
    auth: "public",
    // ProfessionnelDto : les champs internes de la fiche (compte, zone, présence) ne sortent pas.
    handler: (ctx) =>
      ok({
        providers: ctx.db.providers.map((p: any) => {
          const { userId: _u, name: _n, location: _l, coverageAreas: _c, isOnline: _o, ...dto } = p;
          return dto;
        }),
      }),
  },
];
