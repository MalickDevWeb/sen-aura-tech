/**
 * Domaine COMMERCE — règles du panier et du stock. Fonctions pures.
 */
import { fcfa, lineTotal, sumFcfa, type Fcfa } from "@/shared/domain";

export interface CartLineLike {
  productId: string;
  name: string;
  unitPriceFCFA: number;
  quantity: number;
  /** Stock connu (null = inconnu) */
  stock?: number | null;
}

/** Quantité maximale commandable en une fois par produit (garde-fou). */
export const MAX_QUANTITY_PER_LINE = 99;

/** Total du panier. */
export function cartTotal(lines: readonly CartLineLike[]): Fcfa {
  return sumFcfa(lines.map((l) => lineTotal(l.unitPriceFCFA, l.quantity)));
}

/** Nombre d'articles. */
export function cartCount(lines: readonly CartLineLike[]): number {
  return lines.reduce((s, l) => s + Math.max(0, Math.floor(l.quantity)), 0);
}

/** Quantité ramenée dans les bornes permises (1…stock, 1…99). */
export function clampQuantity(quantity: number, stock?: number | null): number {
  const max = Math.min(MAX_QUANTITY_PER_LINE, stock == null ? MAX_QUANTITY_PER_LINE : Math.max(0, Math.floor(stock)));
  return Math.max(max > 0 ? 1 : 0, Math.min(max, Math.floor(quantity) || 1));
}

/** Vérifie la disponibilité d'une ligne : `null` si commandable, sinon le message. */
export function checkStock(line: CartLineLike): string | null {
  const stock = line.stock == null ? null : Math.max(0, Math.floor(line.stock));
  if (stock === 0) return `« ${line.name} » est en rupture de stock.`;
  if (stock != null && line.quantity > stock) {
    return `Stock insuffisant pour « ${line.name} » (${stock} disponible${stock > 1 ? "s" : ""}).`;
  }
  if (line.quantity < 1 || line.quantity > MAX_QUANTITY_PER_LINE) return `Quantité invalide pour « ${line.name} ».`;
  return null;
}

/** Prix toujours relu côté serveur : le montant envoyé par le navigateur n'est jamais cru. */
export function trustedLineTotal(serverUnitPrice: number, quantity: number): Fcfa {
  return lineTotal(fcfa(serverUnitPrice), quantity);
}
