/**
 * Faux serveur — domaine b. Boutique, marketplace multi-vendeurs, panier, espace vendeur, réservations.
 * Mêmes règles que la future API (voir contract/domains/shop.ts) :
 *   - vendeur : SES produits ; commandes qui CONTIENNENT ses produits, réduites à SES lignes ;
 *     statut modifiable seulement si toutes les lignes sont à lui ;
 *   - commandes : prix relus côté serveur, paiement toujours EN_ATTENTE (jamais « payé » simulé) ;
 *   - toutes les entrées revalidées avec les schémas partagés (shop.schemas.ts) → 400 { error, fieldErrors }.
 *
 * Données propres au domaine (fiches boutique) : collection `vendorShops` ajoutée à la base simulée de façon
 * paresseuse et idempotente (survit au rechargement et à la remise à zéro), sans modifier seed.ts / db.ts.
 */
import { SHARED_ORDER_MESSAGE, checkOrderStatusChange, paymentLifecycle, restocksOnChange, vendorCanUpdateStatus, vendorShare } from "@/domains/commerce";
import type { BookingDTO } from "../../../contract/types";
import type {
  MarketplaceBookingDTO,
  MyBookingDTO,
  OrderLineDTO,
  OrderStatus,
  ShopOrderDTO,
  VendorOrderDTO,
  VendorProductDTO,
  VendorShopProfileDTO,
} from "../../../contract/domains/shop.types";
import {
  adminOrderUpdateSchema,
  adminProductCreateSchema,
  adminProductUpdateSchema,
  bookingSchema,
  checkoutSchema,
  guestCheckoutSchema,
  normalizeProductBody,
  vendorOrderStatusSchema,
  vendorProductCreateSchema,
  vendorProductUpdateSchema,
  vendorProfileSchema,
  type CheckoutInput,
} from "../../../contract/domains/shop.schemas";
import { validate } from "@/shared/validation";
import type { z } from "zod";
import { audit, cleanPhone, commit, formatPhone, newId, type MockDbData, type MockOrder, type MockProduct, type MockUser } from "../db";
import { fail, ok, type MockContext, type MockResponse, type MockRoute } from "../router";
import { isObject } from "./shared";

/* ------------------------------------------------------------------ */
/* Outils                                                              */
/* ------------------------------------------------------------------ */

export const OFFICIAL_VENDOR_ID = "sat-official";
export const OFFICIAL_VENDOR_NAME = "SEN AURA TECH";


const nowIso = () => new Date().toISOString();
const byNewest = <T extends { createdAt?: string }>(a: T, b: T) => String(b.createdAt || "").localeCompare(String(a.createdAt || ""));

/** Validation partagée → 400 { error, fieldErrors } (premier message en `error`). */
function check<S extends z.ZodTypeAny>(schema: S, values: unknown): { data: z.output<S> } | { error: MockResponse } {
  const res = validate(schema, values);
  if (res.ok) return { data: res.data };
  const first = Object.values(res.errors)[0] || "Données invalides.";
  return { error: fail(400, first, { fieldErrors: res.errors }) };
}

const isAdmin = (ctx: MockContext) => ctx.session?.role === "ADMIN";

/** Vendeur autorisé à publier : compte VENDEUR validé, ou profil VENDEUR actif avec abonnement actif / essai. */
function isApprovedVendor(data: MockDbData, user: MockUser): boolean {
  if (user.role === "VENDEUR") return !!user.proApproved;
  const row = data.profiles.find((p) => p.user_id === user.id && p.profile_type === "VENDEUR");
  return !!row && row.status === "ACTIVE" && row.subscriptions.some((s) => s.status === "ACTIVE" || s.status === "TRIAL");
}

/* ---------------- Fiches boutique (collection du domaine) ---------------- */

type ShopDb = MockDbData & { vendorShops?: VendorShopProfileDTO[] };

const SHOP_SEED: Record<string, Omit<VendorShopProfileDTO, "vendorId" | "updatedAt">> = {
  "usr-test-vendeur-1": {
    shopName: "Sall Tech Store",
    category: "Matériel Informatique & Réseau",
    region: "Dakar",
    address: "Avenue Lamine Guèye, Dakar Plateau",
    phone: formatPhone("771000003"),
    description: "Ordinateurs, smartphones, réseaux et licences logicielles pour particuliers et PME. Livraison 24 h à Dakar.",
    guarantees: "Garantie constructeur 12 mois\nFacture officielle\nInstallation sur demande",
    logo: "",
    isOpen: true,
  },
  "usr-test-vendeur-2": {
    shopName: "Fall Énergie Solaire",
    category: "Kits Solaires & Onduleurs Hybrides",
    region: "Thiès",
    address: "Route de Mbour, Thiès",
    phone: formatPhone("771000004"),
    description: "Kits solaires, onduleurs hybrides, éclairage public et vidéosurveillance. Installation à Thiès et Dakar.",
    guarantees: "Panneaux garantis 10 ans\nBatteries lithium garanties 5 ans\nSAV à Thiès",
    logo: "",
    isOpen: true,
  },
  "usr-test-vendeur-attente": {
    shopName: "Sène Mode & Tech",
    category: "Matériel Informatique & Réseau",
    region: "Ziguinchor",
    address: "Quartier Escale, Ziguinchor",
    phone: formatPhone("771000011"),
    description: "Accessoires et petits équipements high-tech (boutique en attente de validation).",
    guarantees: "",
    logo: "",
    isOpen: true,
  },
};

/** Collection `vendorShops`, créée au premier accès (idempotent). */
function vendorShops(data: MockDbData): VendorShopProfileDTO[] {
  const ext = data as ShopDb;
  if (!Array.isArray(ext.vendorShops)) {
    ext.vendorShops = Object.entries(SHOP_SEED)
      .filter(([id]) => data.users.some((u) => u.id === id))
      .map(([vendorId, s]) => ({ vendorId, ...s, updatedAt: data.seededAt || nowIso() }));
    commit();
  }
  return ext.vendorShops;
}

function shopNameOf(data: MockDbData, user: MockUser): string {
  const shop = vendorShops(data).find((s) => s.vendorId === user.id);
  if (shop?.shopName) return shop.shopName;
  const row = data.profiles.find((p) => p.user_id === user.id && p.profile_type === "VENDEUR");
  return row?.company_name || row?.display_name || user.fullName;
}

/* ---------------- Produits ---------------- */

function toVendorProduct(p: MockProduct): VendorProductDTO {
  const { ownerId, ...rest } = p;
  return {
    ...rest,
    vendorId: p.vendorId || ownerId || OFFICIAL_VENDOR_ID,
    vendorName: p.vendorName || OFFICIAL_VENDOR_NAME,
    status: p.status || "PUBLIE",
  };
}

/** Applique des champs validés à un produit (création ou modification). */
function applyProductFields(target: MockProduct, input: Record<string, any>): void {
  const keys = ["name", "category", "brand", "priceFCFA", "stock", "mediaType", "galleryImages", "videoUrl", "description", "specs", "status", "featured"];
  for (const k of keys) if (input[k] !== undefined) (target as any)[k] = input[k];
  if (input.mainMediaUrl !== undefined) {
    target.mainMediaUrl = input.mainMediaUrl;
    target.image = input.mainMediaUrl;
    if (!input.mediaType) target.mediaType = /^data:video\/|\.(mp4|webm|mov)(\?|$)/i.test(input.mainMediaUrl) ? "video" : "image";
  }
  if (target.mediaType === "video" && !target.videoUrl) target.videoUrl = target.mainMediaUrl;
  (target as any).updatedAt = nowIso();
}

function newProduct(ownerId: string, vendorName: string): MockProduct {
  return {
    id: newId("PROD"),
    ownerId,
    vendorId: ownerId,
    vendorName,
    name: "",
    category: "",
    brand: "",
    priceFCFA: 0,
    stock: 0,
    image: "",
    mainMediaUrl: "",
    mediaType: "image",
    galleryImages: [],
    description: "",
    specs: {},
    featured: false,
    status: "PUBLIE",
    rating: 0,
    createdAt: nowIso(),
  };
}

/* ---------------- Commandes ---------------- */

function toLine(item: { product: any; quantity: number }): OrderLineDTO {
  const quantity = Number(item.quantity) || 0;
  const price = Number(item.product?.priceFCFA) || 0;
  return {
    product: { ...item.product, vendorId: item.product?.vendorId || OFFICIAL_VENDOR_ID, vendorName: item.product?.vendorName || OFFICIAL_VENDOR_NAME },
    quantity,
    lineTotalFCFA: price * quantity,
  };
}

function toShopOrder(o: MockOrder): ShopOrderDTO {
  const items = o.items.map(toLine);
  return {
    ...(o as any),
    items,
    vendorIds: o.vendorIds?.length ? o.vendorIds : [...new Set(items.map((i) => i.product.vendorId))],
    status: o.status || "EN_ATTENTE",
  };
}

function toVendorOrder(o: MockOrder, vendorId: string): VendorOrderDTO | null {
  const all = o.items.map(toLine);
  // Règle du domaine Commerce : le vendeur ne voit que SES lignes et SON sous-total.
  const share = vendorShare(all.map((l) => ({ vendorId: l.product.vendorId, quantity: l.quantity, unitPriceFCFA: Number(l.product.priceFCFA) || 0 })), vendorId);
  if (!share) return null;
  const own = share.lineIndexes.map((i) => all[i]);
  const isShared = share.isShared;
  const status = (o.status || "EN_ATTENTE") as OrderStatus;
  const extra = o as MockOrder & { customerPhone?: string; updatedAt?: string };
  return {
    id: o.id,
    userName: o.userName,
    customerPhone: extra.customerPhone,
    shippingAddress: o.shippingAddress,
    region: o.region,
    createdAt: o.createdAt,
    updatedAt: extra.updatedAt,
    status,
    paymentStatus: o.paymentStatus,
    paymentMethod: o.paymentMethod,
    items: own,
    vendorSubtotalFCFA: share.subtotalFCFA,
    itemsCount: share.itemsCount,
    isShared,
    canUpdateStatus: vendorCanUpdateStatus(status, isShared),
  };
}

/** Référence lisible et unique : CMD-AAAA-NNNN. */
function nextOrderId(data: MockDbData): string {
  const year = new Date().getFullYear();
  const prefix = `CMD-${year}-`;
  const max = data.orders.reduce((m, o) => (o.id.startsWith(prefix) ? Math.max(m, Number(o.id.slice(prefix.length)) || 0) : m), 0);
  return `${prefix}${String(max + 1).padStart(4, "0")}`;
}

/** Restitue le stock des lignes (annulation). */
function restock(data: MockDbData, o: MockOrder, onlyVendor?: string): void {
  for (const it of o.items) {
    if (onlyVendor && it.product.vendorId !== onlyVendor) continue;
    const p = data.products.find((x) => x.id === it.product.id);
    if (p) p.stock = (Number(p.stock) || 0) + (Number(it.quantity) || 0);
  }
}

/** Crée une commande à partir d'une entrée validée (prix, vendeurs et stock relus en base). */
function createOrder(ctx: MockContext, input: CheckoutInput, opts: { id?: string } = {}): MockResponse {
  const data = ctx.db;
  const user = ctx.user;

  // Fusion des lignes identiques
  const merged = new Map<string, number>();
  for (const it of input.items) merged.set(it.productId, (merged.get(it.productId) || 0) + it.quantity);

  const shops = vendorShops(data);
  const lines: { product: MockProduct; quantity: number }[] = [];
  let index = 0;
  for (const [productId, quantity] of merged) {
    const p = data.products.find((x) => x.id === productId);
    if (!p || p.status !== "PUBLIE") {
      return fail(404, "Un article de votre panier n'est plus disponible. Retirez-le puis réessayez.", {
        fieldErrors: { [`items.${index}.productId`]: "Article indisponible." },
        productId,
      });
    }
    if (quantity > 99) return fail(400, "La quantité : maximum 99.", { fieldErrors: { [`items.${index}.quantity`]: "La quantité : maximum 99." } });
    if ((Number(p.stock) || 0) < quantity) {
      return fail(409, `Stock insuffisant pour « ${p.name} » (${Math.max(0, Number(p.stock) || 0)} disponible${Number(p.stock) > 1 ? "s" : ""}).`, { productId });
    }
    const shop = shops.find((s) => s.vendorId === (p.vendorId || p.ownerId));
    if (shop && !shop.isOpen) return fail(409, `La boutique « ${shop.shopName} » est momentanément fermée : « ${p.name} » ne peut pas être commandé.`, { productId });
    lines.push({ product: p, quantity });
    index++;
  }

  const phone = input.customer.phone || (user?.cleanPhone ? formatPhone(user.cleanPhone) : "");
  const fullName = input.customer.fullName || user?.fullName || "";
  if (!phone) return fail(400, "Le téléphone est obligatoire.", { fieldErrors: { "customer.phone": "Le téléphone est obligatoire." } });

  const items = lines.map(({ product, quantity }) => {
    const { ownerId: _o, status: _s, rating: _r, ...snapshot } = product as MockProduct & { updatedAt?: string };
    delete (snapshot as any).updatedAt;
    return {
      product: { ...snapshot, vendorId: product.vendorId || product.ownerId || OFFICIAL_VENDOR_ID, vendorName: product.vendorName || OFFICIAL_VENDOR_NAME },
      quantity,
    };
  });
  const totalFCFA = items.reduce((s, i) => s + i.product.priceFCFA * i.quantity, 0);
  for (const { product, quantity } of lines) product.stock = (Number(product.stock) || 0) - quantity;

  const order = {
    id: opts.id || nextOrderId(data),
    userId: user?.id || "",
    userName: fullName,
    items,
    totalFCFA,
    paymentMethod: input.paymentMethod,
    paymentStatus: "EN_ATTENTE",
    status: "EN_ATTENTE",
    vendorIds: [...new Set(items.map((i) => i.product.vendorId))],
    shippingAddress: input.customer.address,
    region: input.customer.region || user?.region || "Dakar",
    customerPhone: phone,
    channel: input.channel || "PANIER",
    guest: !user,
    createdAt: nowIso(),
    updatedAt: nowIso(),
  } as MockOrder;
  data.orders.unshift(order);
  audit(user?.id || `invite:${cleanPhone(phone)}`, "ORDER_CREATED", order.id, `${items.length} ligne(s), ${totalFCFA} FCFA, ${input.paymentMethod}`);
  commit();

  const dto = toShopOrder(order);
  return ok({ order: dto, payment: { method: input.paymentMethod, status: "EN_ATTENTE", amountFCFA: totalFCFA, reference: order.id } }, 201);
}

/* ---------------- Réservations ---------------- */

type BookingInputLike = z.output<typeof bookingSchema>;

function createBooking(ctx: MockContext, input: BookingInputLike, opts: { id?: string } = {}): MockResponse {
  const data = ctx.db;
  const user = ctx.user!;
  const pro = data.providers.find((p) => p.id === input.proId);
  if (!pro) return fail(404, "Ce professionnel est introuvable.", { fieldErrors: { proId: "Professionnel introuvable." } });
  if (pro.userId && pro.userId === user.id) return fail(403, "Vous ne pouvez pas réserver votre propre fiche.");
  if (pro.available === false) return fail(409, `${pro.fullName} n'accepte pas de nouvelles réservations pour le moment.`);
  const all = data.bookings as MarketplaceBookingDTO[];
  const dup = all.find((b) => b.clientId === user.id && b.proId === pro.id && b.date === input.date && b.time === input.time && b.status !== "ANNULEE");
  if (dup) return fail(409, `Vous avez déjà demandé ce créneau (référence ${dup.id}).`, { bookingId: dup.id });

  const booking: MarketplaceBookingDTO = {
    id: opts.id || newId("RES"),
    clientId: user.id,
    clientName: user.fullName,
    clientPhone: user.phone,
    proId: pro.id,
    proUserId: pro.userId || null,
    proName: pro.fullName,
    proCategory: pro.category,
    date: input.date,
    time: input.time,
    region: pro.region,
    address: input.address,
    description: input.description || "Intervention sur site.",
    estimatedFCFA: (Number(pro.hourlyRateFCFA) || 0) * 2,
    status: "EN_ATTENTE",
    createdAt: nowIso(),
  };
  data.bookings.unshift(booking as unknown as BookingDTO);
  audit(user.id, "BOOKING_CREATED", booking.id, `${pro.id} le ${input.date} à ${input.time}`);
  commit();
  return ok({ booking, bookingId: booking.id }, 201);
}

/* ------------------------------------------------------------------ */
/* Routes                                                              */
/* ------------------------------------------------------------------ */

/** Produit du vendeur connecté (ADMIN : n'importe lequel) ou réponse d'erreur. */
function ownProduct(ctx: MockContext): { product: MockProduct } | { error: MockResponse } {
  const product = ctx.db.products.find((p) => p.id === ctx.params.id);
  if (!product) return { error: fail(404, "Produit introuvable.") };
  if (!isAdmin(ctx) && product.ownerId !== ctx.user!.id) return { error: fail(403, "Ce produit appartient à une autre boutique.") };
  return { product };
}

export const shopRoutes: MockRoute[] = [
  /* ---------------- Vendeur : produits ---------------- */
  {
    method: "GET",
    path: "/api/vendor/products",
    auth: ["VENDEUR"],
    handler: (ctx) => {
      const list = ctx.db.products.filter((p) => isAdmin(ctx) || p.ownerId === ctx.user!.id).map(toVendorProduct).sort(byNewest);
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
        return fail(403, "Votre boutique est en attente de validation par SEN AURA TECH : la publication sera possible après validation.");
      }
      const v = check(vendorProductCreateSchema, normalizeProductBody(ctx.body));
      if ("error" in v) return v.error;
      const product = isAdmin(ctx) ? newProduct(OFFICIAL_VENDOR_ID, OFFICIAL_VENDOR_NAME) : newProduct(user.id, shopNameOf(ctx.db, user));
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
      if (isAdmin(ctx)) {
        const all = ctx.db.orders.map(toShopOrder).sort(byNewest);
        return ok({ count: all.length, orders: all });
      }
      const orders = ctx.db.orders
        .map((o) => toVendorOrder(o, ctx.user!.id))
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
      const view = order && !isAdmin(ctx) ? toVendorOrder(order, vendorId) : null;
      if (!order || (!isAdmin(ctx) && !view)) return fail(404, "Commande introuvable.");
      if (view?.isShared) return fail(403, SHARED_ORDER_MESSAGE);
      const current = (order.status || "EN_ATTENTE") as OrderStatus;
      const next = v.data.status as OrderStatus;
      if (current === next) return ok({ order: view || toShopOrder(order) });
      // Cycle de vie du domaine Commerce (même règle que l'écran vendeur et l'admin).
      const refused = checkOrderStatusChange(current, next);
      if (refused) return fail(409, refused);
      if (restocksOnChange(current, next)) restock(ctx.db, order);
      order.status = next;
      (order as any).updatedAt = nowIso();
      audit(vendorId, "ORDER_STATUS", order.id, `${current} → ${next}`);
      commit();
      return ok({ order: isAdmin(ctx) ? toShopOrder(order) : toVendorOrder(order, vendorId) });
    },
  },

  /* ---------------- Vendeur : fiche boutique ---------------- */
  {
    method: "GET",
    path: "/api/vendor/profile",
    auth: ["VENDEUR"],
    handler: (ctx) => ok({ profile: vendorShops(ctx.db).find((s) => s.vendorId === ctx.user!.id) || null }),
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
        shop = { vendorId: user.id, shopName: "", category: "", region: user.region, address: "", phone: "", description: "", guarantees: "", logo: "", isOpen: true, updatedAt: nowIso() };
        shops.push(shop);
      }
      const d = v.data;
      shop.shopName = d.shopName;
      for (const k of ["category", "region", "address", "phone", "description", "guarantees", "logo"] as const) if (d[k] !== undefined) shop[k] = d[k] as string;
      if (d.isOpen !== undefined) shop.isOpen = d.isOpen;
      shop.updatedAt = nowIso();
      // Le nom de la boutique suit sur ses produits.
      for (const p of ctx.db.products) if (p.ownerId === user.id) p.vendorName = shop.shopName;
      const row = ctx.db.profiles.find((p) => p.user_id === user.id && p.profile_type === "VENDEUR");
      if (row) row.company_name = shop.shopName;
      audit(user.id, "VENDOR_PROFILE_SAVED", user.id, shop.shopName);
      commit();
      return ok({ profile: shop });
    },
  },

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
      const list = ctx.db.orders.filter((o) => isAdmin(ctx) || (o.userId && o.userId === ctx.user!.id)).map(toShopOrder).sort(byNewest);
      return ok({ count: list.length, orders: list });
    },
  },
  {
    method: "GET",
    path: "/api/orders/:id",
    auth: "user",
    handler: (ctx) => {
      const o = ctx.db.orders.find((x) => x.id === ctx.params.id);
      if (!o || (!isAdmin(ctx) && o.userId !== ctx.user!.id)) return fail(404, "Commande introuvable.");
      return ok({ order: toShopOrder(o) });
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
          if (existing.userId !== ctx.user!.id && !isAdmin(ctx)) return fail(409, "Cette référence de commande est déjà utilisée.");
          return ok({ order: toShopOrder(existing), duplicate: true });
        }
      }
      const pm = String(body.paymentMethod || "").toLowerCase();
      const request = {
        items: Array.isArray(body.items) ? body.items.map((i: any) => ({ productId: i?.product?.id ?? i?.productId, quantity: i?.quantity })) : [],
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
      const list = ctx.db.orders.map(toShopOrder).sort(byNewest);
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
        order.status = v.data.status;
      }
      if (v.data.paymentStatus && v.data.paymentStatus !== order.paymentStatus) {
        if (!paymentLifecycle.can(order.paymentStatus as never, v.data.paymentStatus as never)) {
          const msg = order.paymentStatus === "SUCCES" ? "Ce paiement est déjà confirmé : il ne peut plus être modifié." : "Changement de paiement impossible.";
          return fail(409, msg, { fieldErrors: { paymentStatus: msg } });
        }
        changes.push(`paiement ${order.paymentStatus} → ${v.data.paymentStatus}`);
        order.paymentStatus = v.data.paymentStatus;
      }
      (order as any).updatedAt = nowIso();
      audit(ctx.user!.id, "ORDER_ADMIN_UPDATE", order.id, changes.join(" ; ") || "aucun changement");
      commit();
      return ok({ order: toShopOrder(order) });
    },
  },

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
          if (existing.clientId !== ctx.user!.id && !isAdmin(ctx)) return fail(409, "Cette référence de réservation est déjà utilisée.");
          return ok({ booking: existing, duplicate: true });
        }
      }
      const v = check(bookingSchema, { proId: body.proId, date: body.date, time: body.time, address: body.address, description: body.description || undefined });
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
