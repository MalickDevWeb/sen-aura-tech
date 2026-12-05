/**
 * Types du domaine b — boutique multi-vendeurs, panier / commande, espace vendeur, réservations Marketplace.
 * Formes « fil » : ce que le backend Rust renvoie.
 */
import type { BookingDTO, CartItemDTO, OrderDTO, ProductDTO } from "../types";
import type { OrderCancellationFields, ShopRatingFields } from "./shop/commerce-v1";

/* ------------------------------------------------------------------ */
/* Produits                                                            */
/* ------------------------------------------------------------------ */

/** PUBLIE = visible dans la boutique ; BROUILLON = masqué par le vendeur ; SUSPENDU = masqué par l'admin. */
export type ProductStatus = "PUBLIE" | "BROUILLON" | "SUSPENDU";

/** Produit vu par son vendeur ou par l'admin (avec statut de publication). */
export interface VendorProductDTO extends ProductDTO {
  vendorId: string;
  vendorName: string;
  status: ProductStatus;
  rating?: number;
  updatedAt?: string;
}

/**
 * Corps de création / modification d'un produit (vendeur ou admin).
 * Création : `name`, `category`, `priceFCFA`, `stock` obligatoires (+ média principal pour un vendeur).
 * Modification : champs partiels. Alias acceptés pour compatibilité : `title` (= name), `price` (= priceFCFA),
 * `image` / `imageUrl` (= mainMediaUrl).
 */
export interface ProductInputDTO {
  name?: string;
  category?: string;
  brand?: string;
  priceFCFA?: number;
  stock?: number;
  mainMediaUrl?: string;
  mediaType?: "image" | "video";
  galleryImages?: string[];
  videoUrl?: string;
  description?: string;
  specs?: Record<string, string>;
  /** Vendeur : "PUBLIE" | "BROUILLON". Admin : aussi "SUSPENDU". */
  status?: ProductStatus;
  /** Admin uniquement (mise en avant). */
  featured?: boolean;
}

/* ------------------------------------------------------------------ */
/* Commandes                                                           */
/* ------------------------------------------------------------------ */

/**
 * Cycle d'une commande : EN_ATTENTE → EN_PREPARATION → EXPEDIEE → LIVREE ; ANNULEE possible tant que
 * la commande n'est pas expédiée (le stock est alors restitué). LIVREE et ANNULEE sont définitifs.
 */
export type OrderStatus = "EN_ATTENTE" | "EN_PREPARATION" | "EXPEDIEE" | "LIVREE" | "ANNULEE";

/** Paiement : toujours EN_ATTENTE à la création (Wave / Orange Money réglés hors site) → SUCCES par l'admin. */
export type PaymentStatus = OrderDTO["paymentStatus"];

export type CheckoutPaymentMethod = "wave" | "orange_money";

/** Ligne de commande : instantané du produit au moment de l'achat (prix relu côté serveur, jamais celui du client). */
export interface OrderLineDTO extends CartItemDTO {
  product: ProductDTO & { vendorId: string; vendorName: string };
  quantity: number;
  /** priceFCFA × quantity */
  lineTotalFCFA: number;
}

/**
 * Commande complète — forme renvoyée au CLIENT (GET /api/orders, GET /api/client/orders du domaine d)
 * et à l'ADMIN (GET /api/db/orders). Chaque ligne porte `product.vendorId` / `product.vendorName`.
 */
export interface ShopOrderDTO extends OrderDTO, OrderCancellationFields {
  items: OrderLineDTO[];
  status: OrderStatus;
  /** Vendeurs concernés (ids distincts des lignes). */
  vendorIds: string[];
  /** Téléphone de contact / paiement (9 chiffres affichés au format +221…). */
  customerPhone?: string;
  /** PANIER = tunnel du panier ; EXPRESS = commande express d'un produit. */
  channel?: "PANIER" | "EXPRESS";
  /** Vrai si la commande a été passée sans compte (non rattachée à un espace client). */
  guest?: boolean;
  updatedAt?: string;
}

/**
 * Commande vue par un VENDEUR : uniquement SES lignes et SON sous-total. Le total global de la commande et
 * les lignes des autres vendeurs ne sont jamais transmis.
 */
export interface VendorOrderDTO {
  id: string;
  userName: string;
  customerPhone?: string;
  shippingAddress: string;
  region: string;
  createdAt: string;
  updatedAt?: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: OrderDTO["paymentMethod"];
  /** Lignes du vendeur connecté uniquement. */
  items: OrderLineDTO[];
  /** Somme des lignes du vendeur. */
  vendorSubtotalFCFA: number;
  /** Nombre d'unités du vendeur dans la commande. */
  itemsCount: number;
  /** Vrai si la commande contient aussi des articles d'autres vendeurs. */
  isShared: boolean;
  /** Vrai si le vendeur peut changer le statut (commande 100 % à lui et non terminée). */
  canUpdateStatus: boolean;
}

/** Corps de POST /api/checkout/process. */
export interface CheckoutRequestDTO {
  items: { productId: string; quantity: number }[];
  paymentMethod: CheckoutPaymentMethod;
  customer: {
    /** Obligatoire sans session (commande invité) ; sinon nom du compte. */
    fullName?: string;
    /** Obligatoire sans session ; sinon téléphone du compte par défaut. */
    phone?: string;
    address: string;
    region?: string;
  };
  channel?: "PANIER" | "EXPRESS";
  referrerCode?: string; // matricule du parrain (lien ?amb=), ignoré sans erreur s'il n'est pas retenu
}

export interface CheckoutResponseDTO {
  order: ShopOrderDTO;
  payment: {
    method: CheckoutPaymentMethod;
    /** Toujours EN_ATTENTE : un paiement n'est jamais « payé » à la création de la commande. */
    status: "EN_ATTENTE";
    amountFCFA: number;
    /** Référence à rappeler lors du paiement Wave / Orange Money (= id de la commande). */
    reference: string;
  };
  referrerAccepted?: boolean; // vrai si le code de parrainage a été retenu ; absent si aucun code
  /** Commande sans compte : jeton (24 h) pour la rattacher au compte ouvert ensuite ; absent si connecté. */
  claimToken?: string;
}

/** Corps de PUT /api/db/orders/:id (admin). */
export interface AdminOrderUpdateDTO {
  status?: OrderStatus;
  paymentStatus?: PaymentStatus;
}

/* ------------------------------------------------------------------ */
/* Fiche boutique du vendeur                                           */
/* ------------------------------------------------------------------ */

export interface VendorShopProfileDTO extends ShopRatingFields {
  vendorId: string;
  shopName: string;
  category: string;
  region: string;
  address: string;
  phone: string;
  description: string;
  /** Une garantie par ligne. */
  guarantees: string;
  logo: string;
  /** Boutique fermée : ses produits ne peuvent plus être commandés. */
  isOpen: boolean;
  updatedAt: string;
}

export type VendorShopProfileInputDTO = Partial<Omit<VendorShopProfileDTO, "vendorId" | "updatedAt">>;

/* ------------------------------------------------------------------ */
/* Réservations Marketplace                                            */
/* ------------------------------------------------------------------ */

/** EN_ATTENTE = demande envoyée, en attente de confirmation par le professionnel. */
export type MarketplaceBookingStatus = BookingDTO["status"] | "EN_ATTENTE";

export interface MarketplaceBookingDTO extends Omit<BookingDTO, "status"> {
  status: MarketplaceBookingStatus;
  /** Compte du professionnel réservé (null si le pro n'a pas de compte sur la plateforme). */
  proUserId?: string | null;
}

/**
 * Corps de POST /api/marketplace/book. Avec une session, le client est le compte (guestName / guestPhone ignorés) ;
 * sans session, réservation invitée : guestName et guestPhone obligatoires.
 */
export interface BookingRequestDTO {
  proId: string;
  /** AAAA-MM-JJ, aujourd'hui ou plus tard. */
  date: string;
  /** HH:MM */
  time: string;
  address: string;
  description?: string;
  guestName?: string;
  guestPhone?: string;
}

/** Ligne de GET /api/marketplace/bookings : `as` indique si l'utilisateur est le client ou le pro réservé. */
export interface MyBookingDTO extends MarketplaceBookingDTO {
  as: "CLIENT" | "PRO";
}
