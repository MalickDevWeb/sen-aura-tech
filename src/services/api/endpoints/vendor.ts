/**
 * Espace vendeur (multi-vendeurs) : SES produits, les commandes qui contiennent SES produits (lignes filtrées),
 * SA fiche boutique. Voir contract/domains/shop.ts. Réponses passées par ../mappers/shop.ts.
 */
import type { OrderStatus, ProductInputDTO, VendorShopProfileInputDTO } from "../contract/domains/shop.types";
import { request } from "../transport";
import { f, mapped, shape } from "../mappers/core";
import { toVendorOrder, toVendorProduct } from "../mappers/shop";
import { toVendorShopProfile } from "../mappers/commerce";

const id = (v: string) => encodeURIComponent(v);

const oneProduct = shape({ product: f.obj(toVendorProduct) });

export const vendorApi = {
  listProducts() {
    return mapped(request("GET", "/api/vendor/products"), shape({ count: f.num(), products: f.list(toVendorProduct) }));
  },
  createProduct(body: ProductInputDTO) {
    return mapped(request("POST", "/api/vendor/products", { body }), oneProduct);
  },
  updateProduct(productId: string, body: ProductInputDTO) {
    return mapped(request("PUT", `/api/vendor/products/${id(productId)}`, { body }), oneProduct);
  },
  deleteProduct(productId: string) {
    return mapped(request("DELETE", `/api/vendor/products/${id(productId)}`), shape({ id: f.str() }));
  },
  listOrders() {
    return mapped(request("GET", "/api/vendor/orders"), shape({ count: f.num(), orders: f.list(toVendorOrder) }));
  },
  updateOrderStatus(orderId: string, status: OrderStatus) {
    return mapped(
      request("PUT", `/api/vendor/orders/${id(orderId)}/status`, { body: { status } }),
      shape({ order: f.obj(toVendorOrder) }),
    );
  },
  /** `profile` vaut null tant que le vendeur n'a pas rempli sa fiche. */
  getProfile() {
    return mapped(request("GET", "/api/vendor/profile"), shape({ profile: f.nullable(toVendorShopProfile) }));
  },
  saveProfile(body: VendorShopProfileInputDTO) {
    return mapped(request("POST", "/api/vendor/profile", { body }), shape({ profile: f.obj(toVendorShopProfile) }));
  },
};
