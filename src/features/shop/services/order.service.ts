/**
 * Passage de commande (panier ou commande express) : appel serveur, puis mise à jour locale (historique, panier,
 * événement) UNIQUEMENT si le serveur a confirmé. Aucune référence n'est inventée côté navigateur.
 * Le parrain mémorisé (lien ?amb=) est joint en `referrerCode` ; un code non retenu ne bloque jamais l'achat.
 */
import { checkoutApi } from "@/services/api/endpoints/checkout";
import { readAmbassadorReferrer } from "@/services/api/endpoints/referral";
import type {
  CheckoutRequestDTO,
  CheckoutResponseDTO,
  CheckoutPaymentMethod,
} from "@/services/api/contract/domains/shop.types";
import { PAYMENT_METHOD_UNAVAILABLE_MESSAGE } from "@/services/api/contract/domains/shop/commerce-v1";
import type { FieldErrors } from "@/shared/validation";
import { cartActions } from "@/shared/shell";
import { paymentLabel } from "@/services/payments";
import { forgetPaymentMethods } from "@/shared/components/payment";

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
  const res = await checkoutApi.process({ ...body, referrerCode: readAmbassadorReferrer()?.code });
  if (!res.ok || !res.data?.order) {
    const fieldErrors = (res.data as { fieldErrors?: FieldErrors } | null)?.fieldErrors;
    const error = res.error || "La commande n'a pas pu être enregistrée.";
    // 422 « moyen indisponible » : désactivé par l'admin entre-temps. La liste est relue (le choix bascule sur un
    // moyen encore actif) ; le panier n'est pas touché.
    if (res.status === 422 && (fieldErrors?.paymentMethod || error === PAYMENT_METHOD_UNAVAILABLE_MESSAGE)) {
      forgetPaymentMethods();
      return { ok: false, error, fieldErrors: { ...fieldErrors, paymentMethod: error } };
    }
    return { ok: false, error, fieldErrors };
  }
  const { order } = res.data;
  // Historique local de la session (l'espace client relit ses commandes sur le serveur).
  cartActions.orderConfirmed(order, { clearCart });
  return { ok: true, data: res.data };
}
