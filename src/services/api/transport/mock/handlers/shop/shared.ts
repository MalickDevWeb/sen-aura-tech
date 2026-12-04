/** Faux serveur (shop) : données et outils communs aux routes du domaine. */
import { vendorCanUpdateStatus, vendorShare } from "@/domains/commerce";
import type { BookingDTO } from "../../../../contract/types";
import type {
  MarketplaceBookingDTO,
  OrderLineDTO,
  OrderStatus,
  ShopOrderDTO,
  VendorOrderDTO,
  VendorProductDTO,
  VendorShopProfileDTO,
} from "../../../../contract/domains/shop.types";
import { bookingSchema, type CheckoutInput } from "../../../../contract/domains/shop.schemas";
import { validate } from "@/shared/validation";
import type { z } from "zod";
import {
  audit,
  cleanPhone,
  commit,
  formatPhone,
  newId,
  type MockDbData,
  type MockOrder,
  type MockProduct,
  type MockUser,
} from "../../db";
import { fail, ok, type MockContext, type MockResponse } from "../../router";
import { orderView } from "./order-view";
import { acceptedReferrer, paymentMethodRefusal, sentReferrerCode } from "./checkout-v1";

/* ------------------------------------------------------------------ */
/* Outils                                                              */
/* ------------------------------------------------------------------ */

export const OFFICIAL_VENDOR_ID = "sat-official";
export const OFFICIAL_VENDOR_NAME = "SEN AURA TECH";

export const nowIso = () => new Date().toISOString();
export const byNewest = <T extends { createdAt?: string }>(a: T, b: T) =>
  String(b.createdAt || "").localeCompare(String(a.createdAt || ""));

/** Validation partagée → 400 { error, fieldErrors } (premier message en `error`). */
export function check<S extends z.ZodTypeAny>(
  schema: S,
  values: unknown,
): { data: z.output<S> } | { error: MockResponse } {
  const res = validate(schema, values);
  if (res.ok) return { data: res.data };
  const first = Object.values(res.errors)[0] || "Données invalides.";
  return { error: fail(400, first, { fieldErrors: res.errors }) };
}

export const isAdmin = (ctx: MockContext) => ctx.session?.role === "ADMIN";

/** Vendeur autorisé à publier : compte VENDEUR validé, ou profil VENDEUR actif avec abonnement actif / essai. */
export function isApprovedVendor(data: MockDbData, user: MockUser): boolean {
  if (user.role === "VENDEUR") return !!user.proApproved;
  const row = data.profiles.find((p) => p.user_id === user.id && p.profile_type === "VENDEUR");
  return (
    !!row && row.status === "ACTIVE" && row.subscriptions.some((s) => s.status === "ACTIVE" || s.status === "TRIAL")
  );
}

/* ---------------- Fiches boutique (collection du domaine) ---------------- */

export type ShopDb = MockDbData & { vendorShops?: VendorShopProfileDTO[] };

export const SHOP_SEED: Record<string, Omit<VendorShopProfileDTO, "vendorId" | "updatedAt">> = {
  "usr-test-vendeur-1": {
    shopName: "Sall Tech Store",
    category: "Matériel Informatique & Réseau",
    region: "Dakar",
    address: "Avenue Lamine Guèye, Dakar Plateau",
    phone: formatPhone("771000003"),
    description:
      "Ordinateurs, smartphones, réseaux et licences logicielles pour particuliers et PME. Livraison 24 h à Dakar.",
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
    description:
      "Kits solaires, onduleurs hybrides, éclairage public et vidéosurveillance. Installation à Thiès et Dakar.",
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
export function vendorShops(data: MockDbData): VendorShopProfileDTO[] {
  const ext = data as ShopDb;
  if (!Array.isArray(ext.vendorShops)) {
    ext.vendorShops = Object.entries(SHOP_SEED)
      .filter(([id]) => data.users.some((u) => u.id === id))
      .map(([vendorId, s]) => ({ vendorId, ...s, updatedAt: data.seededAt || nowIso() }));
    commit();
  }
  return ext.vendorShops;
}

export function shopNameOf(data: MockDbData, user: MockUser): string {
  const shop = vendorShops(data).find((s) => s.vendorId === user.id);
  if (shop?.shopName) return shop.shopName;
  const row = data.profiles.find((p) => p.user_id === user.id && p.profile_type === "VENDEUR");
  return row?.company_name || row?.display_name || user.fullName;
}

/* ---------------- Produits ---------------- */

export function toVendorProduct(p: MockProduct): VendorProductDTO {
  const { ownerId, ...rest } = p;
  return {
    ...rest,
    vendorId: p.vendorId || ownerId || OFFICIAL_VENDOR_ID,
    vendorName: p.vendorName || OFFICIAL_VENDOR_NAME,
    status: p.status || "PUBLIE",
  };
}

/** Applique des champs validés à un produit (création ou modification). */
export function applyProductFields(target: MockProduct, input: Record<string, any>): void {
  const keys = [
    "name",
    "category",
    "brand",
    "priceFCFA",
    "stock",
    "mediaType",
    "galleryImages",
    "videoUrl",
    "description",
    "specs",
    "status",
    "featured",
  ];
  for (const k of keys) if (input[k] !== undefined) (target as any)[k] = input[k];
  if (input.mainMediaUrl !== undefined) {
    target.mainMediaUrl = input.mainMediaUrl;
    target.image = input.mainMediaUrl;
    if (!input.mediaType)
      target.mediaType = /^data:video\/|\.(mp4|webm|mov)(\?|$)/i.test(input.mainMediaUrl) ? "video" : "image";
  }
  if (target.mediaType === "video" && !target.videoUrl) target.videoUrl = target.mainMediaUrl;
  (target as any).updatedAt = nowIso();
}

export function newProduct(ownerId: string, vendorName: string): MockProduct {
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

export function toLine(item: { product: any; quantity: number }): OrderLineDTO {
  const quantity = Number(item.quantity) || 0;
  const price = Number(item.product?.priceFCFA) || 0;
  return {
    product: {
      ...item.product,
      vendorId: item.product?.vendorId || OFFICIAL_VENDOR_ID,
      vendorName: item.product?.vendorName || OFFICIAL_VENDOR_NAME,
    },
    quantity,
    lineTotalFCFA: price * quantity,
  };
}

export function toShopOrder(o: MockOrder, db?: MockDbData): ShopOrderDTO {
  const items = o.items.map(toLine);
  return {
    ...(orderView(o, db) as any),
    items,
    vendorIds: o.vendorIds?.length ? o.vendorIds : [...new Set(items.map((i) => i.product.vendorId))],
    status: o.status || "EN_ATTENTE",
  };
}

export function toVendorOrder(o: MockOrder, vendorId: string, db?: MockDbData): VendorOrderDTO | null {
  const all = o.items.map(toLine);
  // Règle du domaine Commerce : le vendeur ne voit que SES lignes et SON sous-total.
  const share = vendorShare(
    all.map((l) => ({
      vendorId: l.product.vendorId,
      quantity: l.quantity,
      unitPriceFCFA: Number(l.product.priceFCFA) || 0,
    })),
    vendorId,
  );
  if (!share) return null;
  const own = share.lineIndexes.map((i) => all[i]);
  const isShared = share.isShared;
  const status = (o.status || "EN_ATTENTE") as OrderStatus;
  const extra = orderView(o, db);
  return {
    id: o.id,
    userName: extra.userName,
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
export function nextOrderId(data: MockDbData): string {
  const year = new Date().getFullYear();
  const prefix = `CMD-${year}-`;
  const max = data.orders.reduce(
    (m, o) => (o.id.startsWith(prefix) ? Math.max(m, Number(o.id.slice(prefix.length)) || 0) : m),
    0,
  );
  return `${prefix}${String(max + 1).padStart(4, "0")}`;
}

/** Restitue le stock des lignes (annulation). */
export function restock(data: MockDbData, o: MockOrder, onlyVendor?: string): void {
  for (const it of o.items) {
    if (onlyVendor && it.product.vendorId !== onlyVendor) continue;
    const p = data.products.find((x) => x.id === it.product.id);
    if (p) p.stock = (Number(p.stock) || 0) + (Number(it.quantity) || 0);
  }
}

/** Crée une commande à partir d'une entrée validée (prix, vendeurs et stock relus en base). */
export function createOrder(ctx: MockContext, input: CheckoutInput, opts: { id?: string } = {}): MockResponse {
  const data = ctx.db;
  const user = ctx.user;
  // Moyen de paiement désactivé par l'admin : 422 avant tout enregistrement (le panier du client reste intact).
  const methodRefused = paymentMethodRefusal(data, input.paymentMethod);
  if (methodRefused) return methodRefused;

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
    if (quantity > 99)
      return fail(400, "La quantité : maximum 99.", {
        fieldErrors: { [`items.${index}.quantity`]: "La quantité : maximum 99." },
      });
    if ((Number(p.stock) || 0) < quantity) {
      return fail(
        409,
        `Stock insuffisant pour « ${p.name} » (${Math.max(0, Number(p.stock) || 0)} disponible${Number(p.stock) > 1 ? "s" : ""}).`,
        { productId },
      );
    }
    const shop = shops.find((s) => s.vendorId === (p.vendorId || p.ownerId));
    if (shop && !shop.isOpen)
      return fail(
        409,
        `La boutique « ${shop.shopName} » est momentanément fermée : « ${p.name} » ne peut pas être commandé.`,
        { productId },
      );
    lines.push({ product: p, quantity });
    index++;
  }

  const phone = input.customer.phone || (user?.cleanPhone ? formatPhone(user.cleanPhone) : "");
  const fullName = input.customer.fullName || user?.fullName || "";
  if (!phone)
    return fail(400, "Le téléphone est obligatoire.", {
      fieldErrors: { "customer.phone": "Le téléphone est obligatoire." },
    });

  const items = lines.map(({ product, quantity }) => {
    const { ownerId: _o, status: _s, rating: _r, ...snapshot } = product as MockProduct & { updatedAt?: string };
    delete (snapshot as any).updatedAt;
    return {
      product: {
        ...snapshot,
        vendorId: product.vendorId || product.ownerId || OFFICIAL_VENDOR_ID,
        vendorName: product.vendorName || OFFICIAL_VENDOR_NAME,
      },
      quantity,
    };
  });
  const totalFCFA = items.reduce((s, i) => s + i.product.priceFCFA * i.quantity, 0);
  const referrer = acceptedReferrer(data, input.referrerCode, user);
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
    ...referrer,
  } as MockOrder;
  data.orders.unshift(order);
  audit(
    user?.id || `invite:${cleanPhone(phone)}`,
    "ORDER_CREATED",
    order.id,
    `${items.length} ligne(s), ${totalFCFA} FCFA, ${input.paymentMethod}`,
  );
  commit();

  const dto = toShopOrder(order, data);
  return ok(
    {
      order: dto,
      payment: { method: input.paymentMethod, status: "EN_ATTENTE", amountFCFA: totalFCFA, reference: order.id },
      // Un code envoyé (même mal formé, donc écarté par le schéma) reçoit une réponse : accepté ou non.
      ...(sentReferrerCode(ctx.body) ? { referrerAccepted: !!referrer } : {}),
    },
    201,
  );
}

/* ---------------- Réservations ---------------- */

export type BookingInputLike = z.output<typeof bookingSchema>;

export function createBooking(ctx: MockContext, input: BookingInputLike, opts: { id?: string } = {}): MockResponse {
  const data = ctx.db;
  const user = ctx.user!;
  const pro = data.providers.find((p) => p.id === input.proId);
  if (!pro)
    return fail(404, "Ce professionnel est introuvable.", { fieldErrors: { proId: "Professionnel introuvable." } });
  if (pro.userId && pro.userId === user.id) return fail(403, "Vous ne pouvez pas réserver votre propre fiche.");
  if (pro.available === false)
    return fail(409, `${pro.fullName} n'accepte pas de nouvelles réservations pour le moment.`);
  const all = data.bookings as MarketplaceBookingDTO[];
  const dup = all.find(
    (b) =>
      b.clientId === user.id &&
      b.proId === pro.id &&
      b.date === input.date &&
      b.time === input.time &&
      b.status !== "ANNULEE",
  );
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
export function ownProduct(ctx: MockContext): { product: MockProduct } | { error: MockResponse } {
  const product = ctx.db.products.find((p) => p.id === ctx.params.id);
  if (!product) return { error: fail(404, "Produit introuvable.") };
  if (!isAdmin(ctx) && product.ownerId !== ctx.user!.id)
    return { error: fail(403, "Ce produit appartient à une autre boutique.") };
  return { product };
}
