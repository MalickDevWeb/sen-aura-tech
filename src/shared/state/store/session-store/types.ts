import type { CartItemDTO } from "@/services/api/contract/types";

/**
 * Copies purement locales de l'admin mises de côté pendant une consultation « Voir comme » (son panier, que le
 * serveur ne connaît pas). Jamais de jeton : la session admin reste dans son cookie httpOnly `sat_session` et se
 * relit par `GET /api/auth/session` à la fin de la consultation.
 */
export interface AdminAside {
  cart: CartItemDTO[];
}
