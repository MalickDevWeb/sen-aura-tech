/**
 * Passage de commande (panier ou commande express) : appel serveur, puis mise à jour locale (historique, panier,
 * événement) UNIQUEMENT si le serveur a confirmé. Aucune référence n'est inventée côté navigateur.
 */
import { checkoutApi } from "@/services/api/endpoints/checkout";
import type {
  CheckoutRequestDTO,
  CheckoutResponseDTO,
  CheckoutPaymentMethod,
} from "@/services/api/contract/domains/shop.types";
import type { FieldErrors } from "@/shared/validation";
import { cartActions } from "@/shared/shell";
import { paymentLabel } from "@/services/payments";

export const PAYMENT_LABELS: Record<CheckoutPaymentMethod, string> = {
  wave: paymentLabel("wave"),
  orange_money: paymentLabel("orange_money"),
};

export interface PlaceOrderResult {
  ok: boolean;
  data?: CheckoutResponseDTO;
  error?: string;
  fieldErrors?: FieldErrors;
}

export async function placeOrder(body: CheckoutRequestDTO, { clearCart = false } = {}): Promise<PlaceOrderResult> {
  const res = await checkoutApi.process(body);
  if (!res.ok || !res.data?.order) {
    const fieldErrors = (res.data as any)?.fieldErrors as FieldErrors | undefined;
    return { ok: false, error: res.error || "La commande n'a pas pu être enregistrée.", fieldErrors };
  }
  const { order } = res.data;
  // Historique local de la session (l'espace client relit ses commandes sur le serveur).
  cartActions.orderConfirmed(order, { clearCart });
  return { ok: true, data: res.data };
}
