/**
 * Boutique : catalogue public, commandes du client connecté, et écritures réservées à l'admin
 * (catalogue officiel, suivi des commandes et confirmation des paiements). Voir contract/domains/shop.ts.
 * Chaque réponse passe par un mappeur (../mappers/shop.ts) : l'interface reçoit toujours la forme du contrat.
 */
import type { AdminOrderUpdateDTO, ProductInputDTO } from "../contract/domains/shop.types";
import { request } from "../transport";
import { f, mapped, shape } from "../mappers/core";
import { toMarketplaceBooking, toProduct, toShopOrder, toVendorProduct } from "../mappers/shop";

const id = (v: string) => encodeURIComponent(v);

const productList = shape({ products: f.list(toProduct) });
const orderList = shape({ count: f.num(), orders: f.list(toShopOrder) });
const oneOrder = shape({ order: f.obj(toShopOrder) });
const oneVendorProduct = shape({ product: f.obj(toVendorProduct) });

export const shopApi = {
  /** Produits publiés (boutique publique). */
  listProducts() {
    return mapped(request("GET", "/api/db/products", { slowRetry: true }), productList);
  },
  /** Commandes de l'utilisateur connecté (toutes lignes, tous vendeurs). */
  myOrders() {
    return mapped(request("GET", "/api/orders"), orderList);
  },
  getOrder(orderId: string) {
    return mapped(request("GET", `/api/orders/${id(orderId)}`), oneOrder);
  },

  /* ---------- Admin ---------- */
  adminListOrders() {
    return mapped(request("GET", "/api/db/orders"), orderList);
  },
  adminUpdateOrder(orderId: string, body: AdminOrderUpdateDTO) {
    return mapped(request("PUT", `/api/db/orders/${id(orderId)}`, { body }), oneOrder);
  },
  adminCreateProduct(body: ProductInputDTO) {
    return mapped(request("POST", "/api/db/products", { body }), oneVendorProduct);
  },
  adminUpdateProduct(productId: string, body: ProductInputDTO) {
    return mapped(request("PUT", `/api/db/products/${id(productId)}`, { body }), oneVendorProduct);
  },
  adminDeleteProduct(productId: string, confirmationPin: string) {
    return mapped(
      request("DELETE", `/api/db/products/${id(productId)}`, { body: { confirmationPin } }),
      shape({ id: f.str() }),
    );
  },
  adminListBookings() {
    return mapped(
      request("GET", "/api/db/bookings"),
      shape({ count: f.num(), bookings: f.list(toMarketplaceBooking) }),
    );
  },
};
