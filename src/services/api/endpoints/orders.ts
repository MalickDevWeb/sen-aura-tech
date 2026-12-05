/**
 * Commandes du client — routes v1 du commerce (api/contracts/v1/commerce.yaml) : annulation par le client (M17).
 * Contrat : contract/domains/shop/commerce-v1.ts. Réponse passée par ../mappers/shop.ts.
 */
import type { OrderCancelInput } from "../contract/domains/shop/commerce-v1";
import { request } from "../transport";
import { f, mapped, shape } from "../mappers/core";
import { toShopOrder } from "../mappers/shop";

export const ordersApi = {
  /** POST /api/v1/commerce/commandes/:id/annulation — sa commande EN_ATTENTE non payée (`canCancel`). */
  cancel(orderId: string, input: OrderCancelInput) {
    return mapped(
      request("POST", `/api/v1/commerce/commandes/${encodeURIComponent(orderId)}/annulation`, { body: input }),
      shape({ order: f.obj(toShopOrder) }),
    );
  },
  /** POST /api/v1/commerce/commandes/:id/rattachement — commande passée sans compte → espace du client. */
  claim(orderId: string, token: string) {
    return mapped(
      request("POST", `/api/v1/commerce/commandes/${encodeURIComponent(orderId)}/rattachement`, { body: { token } }),
      shape({ order: f.obj(toShopOrder) }),
    );
  },
};
