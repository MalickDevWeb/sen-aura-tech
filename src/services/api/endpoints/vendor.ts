/**
 * Espace vendeur (multi-vendeurs) : SES produits, les commandes qui contiennent SES produits (lignes filtrées),
 * SA fiche boutique. Voir contract/domains/shop.ts.
 */
import type {
  OrderStatus,
  ProductInputDTO,
  VendorOrderDTO,
  VendorProductDTO,
  VendorShopProfileDTO,
  VendorShopProfileInputDTO,
} from "../contract/domains/shop.types";
import { request } from "../transport";

const id = (v: string) => encodeURIComponent(v);

export const vendorApi = {
  listProducts() {
    return request<{ count: number; products: VendorProductDTO[] }>("GET", "/api/vendor/products");
  },
  createProduct(body: ProductInputDTO) {
    return request<{ product: VendorProductDTO }>("POST", "/api/vendor/products", { body });
  },
  updateProduct(productId: string, body: ProductInputDTO) {
    return request<{ product: VendorProductDTO }>("PUT", `/api/vendor/products/${id(productId)}`, { body });
  },
  deleteProduct(productId: string) {
    return request<{ id: string }>("DELETE", `/api/vendor/products/${id(productId)}`);
  },
  listOrders() {
    return request<{ count: number; orders: VendorOrderDTO[] }>("GET", "/api/vendor/orders");
  },
  updateOrderStatus(orderId: string, status: OrderStatus) {
    return request<{ order: VendorOrderDTO }>("PUT", `/api/vendor/orders/${id(orderId)}/status`, { body: { status } });
  },
  getProfile() {
    return request<{ profile: VendorShopProfileDTO | null }>("GET", "/api/vendor/profile");
  },
  saveProfile(body: VendorShopProfileInputDTO) {
    return request<{ profile: VendorShopProfileDTO }>("POST", "/api/vendor/profile", { body });
  },
};
