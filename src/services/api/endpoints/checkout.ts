/**
 * Passage de commande (panier ou commande express). Paiement Wave / Orange Money réglé hors site :
 * la commande renvoyée est toujours EN_ATTENTE de paiement. Voir contract/domains/shop.ts.
 */
import type { CheckoutRequestDTO } from "../contract/domains/shop.types";
import { request } from "../transport";
import { mapped } from "../mappers/core";
import { toCheckoutResponse } from "../mappers/shop";

export const checkoutApi = {
  process(body: CheckoutRequestDTO) {
    return mapped(request("POST", "/api/checkout/process", { body }), toCheckoutResponse);
  },
};
