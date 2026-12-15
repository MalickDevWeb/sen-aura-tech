/**
 * Mappeurs du commerce : produits, panier / commandes, espace vendeur, Marketplace des pros.
 * Contrat : contract/types.ts (formes de base) et contract/domains/shop.types.ts.
 */
import type {
  BookingDTO,
  CartItemDTO,
  OrderDTO,
  ProductDTO,
  ProfessionalDTO,
  ServiceOfferDTO,
} from "../contract/types";
import type {
  CheckoutPaymentMethod,
  CheckoutResponseDTO,
  MarketplaceBookingDTO,
  MarketplaceBookingStatus,
  MyBookingDTO,
  OrderLineDTO,
  OrderStatus,
  ProductStatus,
  ShopOrderDTO,
  VendorOrderDTO,
  VendorProductDTO,
} from "../contract/domains/shop.types";
import { f, mapper } from "./core";
import { orderCancellationSpec } from "./commerce";

/* ---------------- Valeurs fermées (un statut inconnu devient l'état neutre) ---------------- */

export const PRODUCT_STATUSES: readonly ProductStatus[] = ["PUBLIE", "BROUILLON", "SUSPENDU"];
export const ORDER_STATUSES: readonly OrderStatus[] = ["EN_ATTENTE", "EN_PREPARATION", "EXPEDIEE", "LIVREE", "ANNULEE"];
/** Jamais de faux « payé » : un statut de paiement illisible reste EN_ATTENTE. */
export const PAYMENT_STATUSES: readonly OrderDTO["paymentStatus"][] = ["EN_ATTENTE", "SUCCES", "ECHEC"];
const PAYMENT_METHODS: readonly OrderDTO["paymentMethod"][] = ["wave", "orange_money", "free_money", "card"];
const CHECKOUT_METHODS: readonly CheckoutPaymentMethod[] = ["wave", "orange_money"];
const BOOKING_STATUSES: readonly BookingDTO["status"][] = [
  "EN_ATTENTE",
  "CONFIRMEE",
  "EN_COURS",
  "TERMINEE",
  "ANNULEE",
];
const MARKETPLACE_BOOKING_STATUSES: readonly MarketplaceBookingStatus[] = BOOKING_STATUSES;
const CHANNELS = ["PANIER", "EXPRESS"] as const;

/* ---------------- Produits ---------------- */

export const toProduct = mapper<ProductDTO>({
  id: f.str(),
  name: f.str().from("title"),
  category: f.str(),
  brand: f.str(),
  priceFCFA: f.num().from("price"),
  stock: f.num(),
  image: f.str().from("imageUrl", "image_url", "mainMediaUrl", "main_media_url"),
  mediaType: f.optOneOf(["image", "video"] as const),
  mainMediaUrl: f.optStr(),
  galleryImages: f.optStrList(),
  videoUrl: f.optStr(),
  description: f.str(),
  specs: f.strRecord(),
  featured: f.optBool(),
  vendorId: f.optStr(),
  vendorName: f.optStr(),
  createdAt: f.optDate(),
  rating: f.optNum(),
  reviewsCount: f.optNum(),
});

export const toVendorProduct = mapper<VendorProductDTO>({
  ...toProduct.spec,
  vendorId: f.str(),
  vendorName: f.str(),
  status: f.oneOf(PRODUCT_STATUSES, "BROUILLON"),
  rating: f.optNum(),
  updatedAt: f.optDate(),
});

/** Produit figé dans une ligne de commande (porte toujours son vendeur). */
const toLineProduct = mapper<OrderLineDTO["product"]>({
  ...toProduct.spec,
  vendorId: f.str(),
  vendorName: f.str(),
});

/* ---------------- Panier et commandes ---------------- */

export const toCartItem = mapper<CartItemDTO>({
  product: f.obj(toProduct),
  quantity: f.num(1),
});

export const toOrderLine = mapper<OrderLineDTO>({
  product: f.obj(toLineProduct),
  quantity: f.num(1),
  lineTotalFCFA: f.num(),
});

export const toOrder = mapper<OrderDTO>({
  id: f.str(),
  userId: f.str(),
  userName: f.str(),
  items: f.list(toCartItem),
  totalFCFA: f.num().from("total"),
  paymentMethod: f.knownOrRaw(PAYMENT_METHODS, "wave"),
  paymentStatus: f.oneOf(PAYMENT_STATUSES, "EN_ATTENTE"),
  shippingAddress: f.str(),
  region: f.str(),
  createdAt: f.date(),
});

export const toShopOrder = mapper<ShopOrderDTO>({
  ...toOrder.spec,
  items: f.list(toOrderLine),
  status: f.oneOf(ORDER_STATUSES, "EN_ATTENTE"),
  vendorIds: f.strList(),
  customerPhone: f.optStr(),
  channel: f.optOneOf(CHANNELS),
  guest: f.optBool(),
  updatedAt: f.optDate(),
  ...orderCancellationSpec,
});

export const toVendorOrder = mapper<VendorOrderDTO>({
  id: f.str(),
  userName: f.str(),
  customerPhone: f.optStr(),
  shippingAddress: f.str(),
  region: f.str(),
  createdAt: f.date(),
  updatedAt: f.optDate(),
  status: f.oneOf(ORDER_STATUSES, "EN_ATTENTE"),
  paymentStatus: f.oneOf(PAYMENT_STATUSES, "EN_ATTENTE"),
  paymentMethod: f.knownOrRaw(PAYMENT_METHODS, "wave"),
  items: f.list(toOrderLine),
  vendorSubtotalFCFA: f.num(),
  itemsCount: f.num(),
  isShared: f.bool(),
  canUpdateStatus: f.bool(),
});

export const toCheckoutResponse = mapper<CheckoutResponseDTO>({
  order: f.obj(toShopOrder),
  payment: f.obj(
    mapper<CheckoutResponseDTO["payment"]>({
      method: f.knownOrRaw(CHECKOUT_METHODS, "wave"),
      status: f.constant("EN_ATTENTE" as const), // aucun paiement n'est jamais « payé » à la commande
      amountFCFA: f.num(),
      reference: f.str(),
    }),
  ),
  referrerAccepted: f.optBool(),
  claimToken: f.optStr(),
});

/* Fiche boutique du vendeur (note publique comprise) : ./commerce.ts */

/* ---------------- Marketplace des pros ---------------- */

const toServiceOffer = mapper<ServiceOfferDTO>({
  id: f.str(),
  title: f.str(),
  description: f.str(),
  pricingMode: f.oneOf(["HOURLY", "FIXED", "FROM", "QUOTE"] as const, "QUOTE"),
  amountFCFA: f.optNum(),
  photos: f.strList(),
  videos: f.strList(),
  isActive: f.bool(true),
  isArchived: f.bool(),
});

export const toProfessional = mapper<ProfessionalDTO>({
  id: f.str(),
  fullName: f.str("Professionnel").from("name"),
  category: f.strAs<ProfessionalDTO["category"]>("Autres"),
  region: f.str("Sénégal").from("location"),
  phone: f.str(),
  avatar: f.str(),
  rating: f.num(),
  reviewsCount: f.num().from("reviews"),
  hourlyRateFCFA: f.num(),
  verified: f.bool(),
  skills: f.strList(),
  bio: f.str(),
  completedJobs: f.num(),
  available: f.bool(true),
  serviceOffers: f.list(toServiceOffer),
});

export const toBooking = mapper<BookingDTO>({
  id: f.str(),
  clientId: f.str(),
  clientName: f.str(),
  clientPhone: f.str(),
  proId: f.str(),
  proName: f.str(),
  proCategory: f.str(),
  date: f.date(),
  time: f.str(),
  region: f.str(),
  address: f.str(),
  description: f.str(),
  estimatedFCFA: f.num(),
  status: f.oneOf(BOOKING_STATUSES, "EN_ATTENTE"),
  createdAt: f.date(),
});

export const toMarketplaceBooking = mapper<MarketplaceBookingDTO>({
  ...toBooking.spec,
  status: f.oneOf(MARKETPLACE_BOOKING_STATUSES, "EN_ATTENTE"),
  proUserId: f.nullableStr(),
});

export const toMyBooking = mapper<MyBookingDTO>({
  ...toMarketplaceBooking.spec,
  as: f.oneOf(["CLIENT", "PRO"] as const, "CLIENT"),
});
