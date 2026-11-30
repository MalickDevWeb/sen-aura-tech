/**
 * Boutique : catalogue public, commandes du client connecté, et écritures réservées à l'admin
 * (catalogue officiel, suivi des commandes et confirmation des paiements). Voir contract/domains/shop.ts.
 */
import type { ProductDTO } from "../contract/types";
import type {
  AdminOrderUpdateDTO,
  MarketplaceBookingDTO,
  ProductInputDTO,
  ShopOrderDTO,
  VendorProductDTO,
} from "../contract/domains/shop.types";
import { request } from "../transport";

const id = (v: string) => encodeURIComponent(v);

export const shopApi = {
  /** Produits publiés (boutique publique). */
  listProducts() {
    return request<{ products: ProductDTO[] }>("GET", "/api/db/products");
  },
  /** Commandes de l'utilisateur connecté (toutes lignes, tous vendeurs). */
  myOrders() {
    return request<{ count: number; orders: ShopOrderDTO[] }>("GET", "/api/orders");
  },
  getOrder(orderId: string) {
    return request<{ order: ShopOrderDTO }>("GET", `/api/orders/${id(orderId)}`);
  },

  /* ---------- Admin ---------- */
  adminListOrders() {
    return request<{ count: number; orders: ShopOrderDTO[] }>("GET", "/api/db/orders");
  },
  adminUpdateOrder(orderId: string, body: AdminOrderUpdateDTO) {
    return request<{ order: ShopOrderDTO }>("PUT", `/api/db/orders/${id(orderId)}`, { body });
  },
  adminCreateProduct(body: ProductInputDTO) {
    return request<{ product: VendorProductDTO }>("POST", "/api/db/products", { body });
  },
  adminUpdateProduct(productId: string, body: ProductInputDTO) {
    return request<{ product: VendorProductDTO }>("PUT", `/api/db/products/${id(productId)}`, { body });
  },
  adminDeleteProduct(productId: string) {
    return request<{ id: string }>("DELETE", `/api/db/products/${id(productId)}`);
  },
  adminListBookings() {
    return request<{ count: number; bookings: MarketplaceBookingDTO[] }>("GET", "/api/db/bookings");
  },
};
