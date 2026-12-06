/**
 * Panier gardé dans le navigateur (localStorage, via @/shared/storage) : un rechargement, ou Android qui ferme
 * l'onglet pendant un passage dans WhatsApp ou Wave, ne le vide plus. Seuls l'identifiant et la quantité sont
 * gardés (7 jours) : prix et stock sont repris du catalogue au chargement suivant.
 */
import type { CartItemDTO, ProductDTO } from "@/services/api/contract/types";
import { clampQuantity } from "@/domains/commerce";
import { appStorage } from "@/shared/storage";

const CART_KEY = "sat_panier";
const TTL_MS = 7 * 86_400_000;

export interface SavedCartLine {
  productId: string;
  quantity: number;
}

const isLine = (l: unknown): l is SavedCartLine =>
  !!l &&
  typeof (l as SavedCartLine).productId === "string" &&
  Number.isFinite((l as SavedCartLine).quantity) &&
  (l as SavedCartLine).quantity > 0;

/** Lignes gardées encore valables (illisibles ou trop anciennes : oubliées). */
export function readSavedCart(): SavedCartLine[] {
  const saved = appStorage.local.getJSON<{ at?: unknown; lines?: unknown } | null>(CART_KEY, null);
  if (!saved) return [];
  const fresh = Number(saved.at) > Date.now() - TTL_MS;
  if (!fresh || !Array.isArray(saved.lines)) {
    appStorage.local.remove(CART_KEY);
    return [];
  }
  return saved.lines.filter(isLine);
}

/** Garde le panier ; `pending` : lignes gardées pas encore rétablies (catalogue pas encore chargé), à ne pas perdre. */
export function saveCart(cart: CartItemDTO[], pending: SavedCartLine[] = []): void {
  const lines: SavedCartLine[] = cart.map((item) => ({ productId: item.product.id, quantity: item.quantity }));
  for (const line of pending) if (!lines.some((l) => l.productId === line.productId)) lines.push(line);
  if (lines.length) appStorage.local.setJSON(CART_KEY, { at: Date.now(), lines });
  else appStorage.local.remove(CART_KEY);
}

/** Lignes gardées → panier, au prix et au stock du catalogue : produits disparus ou épuisés retirés, quantité bornée. */
export function restoreLines(lines: SavedCartLine[], catalog: ProductDTO[]): CartItemDTO[] {
  const restored: CartItemDTO[] = [];
  for (const line of lines) {
    const product = catalog.find((p) => p.id === line.productId);
    if (!product || restored.some((item) => item.product.id === product.id)) continue;
    const quantity = clampQuantity(line.quantity, (product as { stock?: number | null }).stock);
    if (quantity >= 1) restored.push({ product, quantity });
  }
  return restored;
}
