/**
 * Passage de commande (panier ou commande express). Paiement Wave / Orange Money réglé hors site :
 * la commande renvoyée est toujours EN_ATTENTE de paiement. Voir contract/domains/shop.ts.
 */
import type { CheckoutRequestDTO, CheckoutResponseDTO } from "../contract/domains/shop.types";
import { request } from "../transport";

export const checkoutApi = {
  process(body: CheckoutRequestDTO) {
    return request<CheckoutResponseDTO>("POST", "/api/checkout/process", { body });
  },
};
