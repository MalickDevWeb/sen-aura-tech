/**
 * Données réelles de l'espace Vendeur : produits (/api/vendor/products) et commandes (/api/vendor/orders).
 * Toutes les mutations attendent la réponse du serveur avant de modifier l'affichage.
 */
import { useCallback, useEffect, useState } from "react";
import { vendorApi } from "@/services/api/endpoints/vendor";
import type { OrderStatus, VendorOrderDTO, VendorProductDTO } from "@/services/api/contract/domains/shop.types";

export interface Result<T = unknown> {
  ok: boolean;
  data?: T;
  error?: string;
}

/** Notifie le reste de l'application (compteurs du menu, boutique) qu'un produit a changé. */
export const notifyProductsChanged = () => {
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("sat_products_updated"));
};

export const productPrice = (p: any) => Number(p?.priceFCFA ?? p?.price ?? 0) || 0;
export const productMedia = (p: any): string | undefined => p?.mainMediaUrl || p?.imageUrl || p?.image || undefined;

/** Libellé des articles d'une commande (items[] de CartItemDTO ou champ texte hérité). */
export const orderItemsLabel = (o: any): string => {
  if (Array.isArray(o?.items) && o.items.length) {
    return o.items
      .map((it: any) => `${it?.quantity && it.quantity > 1 ? `${it.quantity} × ` : ""}${it?.product?.name || it?.name || it?.title || "Article"}`)
      .join(", ");
  }
  return o?.item || "—";
};
/** Montant revenant au vendeur : sous-total de SES lignes (jamais le total d'une commande partagée). */
export const orderTotal = (o: any) => Number(o?.vendorSubtotalFCFA ?? o?.totalFCFA ?? o?.total ?? 0) || 0;

/** Statuts proposés au vendeur (valeurs envoyées à /api/vendor/orders/:id/status). */
export const ORDER_STATUSES = [
  { value: "EN_ATTENTE", label: "En attente" },
  { value: "EN_PREPARATION", label: "En préparation" },
  { value: "EXPEDIEE", label: "Expédiée" },
  { value: "LIVREE", label: "Livrée" },
  { value: "ANNULEE", label: "Annulée" },
];

/** Ramène les anciennes valeurs (« En attente », « Expédiée »…) sur les valeurs ci-dessus. */
export const normalizeOrderStatus = (s?: string) => {
  const k = (s || "EN_ATTENTE")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toUpperCase()
    .replace(/[\s-]+/g, "_");
  if (k === "EXPEDIE") return "EXPEDIEE";
  if (k === "LIVRE") return "LIVREE";
  if (k === "ANNULE") return "ANNULEE";
  return k;
};

export function useVendorSpace() {
  const [products, setProducts] = useState<VendorProductDTO[]>([]);
  const [orders, setOrders] = useState<VendorOrderDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    const [p, o] = await Promise.all([vendorApi.listProducts(), vendorApi.listOrders()]);
    if (p.ok && Array.isArray(p.data?.products)) setProducts(p.data!.products);
    if (o.ok && Array.isArray(o.data?.orders)) setOrders(o.data!.orders);
    setLoadError(!p.ok ? p.error : !o.ok ? o.error : null);
    setLoading(false);
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  const upsertProduct = useCallback((product: VendorProductDTO) => {
    setProducts((prev) => [product, ...prev.filter((x) => x.id !== product.id)]);
    notifyProductsChanged();
  }, []);

  const updateStock = useCallback(async (id: string, stock: number): Promise<Result> => {
    const r = await vendorApi.updateProduct(id, { stock });
    if (r.ok && r.data?.product) {
      setProducts((prev) => prev.map((x) => (x.id === id ? r.data!.product : x)));
      notifyProductsChanged();
    }
    return { ok: r.ok, error: r.error || undefined };
  }, []);

  const deleteProduct = useCallback(async (id: string): Promise<Result> => {
    const r = await vendorApi.deleteProduct(id);
    if (r.ok) {
      setProducts((prev) => prev.filter((x) => x.id !== id));
      notifyProductsChanged();
    }
    return { ok: r.ok, error: r.error || undefined };
  }, []);

  const updateOrderStatus = useCallback(async (id: string, status: string): Promise<Result> => {
    const r = await vendorApi.updateOrderStatus(id, status as OrderStatus);
    if (r.ok && r.data?.order) {
      // Le serveur renvoie la vue vendeur à jour (statut, possibilité de modification…).
      setOrders((prev) => prev.map((x) => (x.id === id ? r.data!.order : x)));
      // Une annulation restitue le stock : on relit le catalogue.
      if (status === "ANNULEE") vendorApi.listProducts().then((p) => p.ok && p.data?.products && setProducts(p.data.products));
    }
    return { ok: r.ok, error: r.error || undefined };
  }, []);

  return { products, orders, loading, loadError, reload, upsertProduct, updateStock, deleteProduct, updateOrderStatus };
}
