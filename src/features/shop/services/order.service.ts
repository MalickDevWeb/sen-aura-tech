/**
 * Passage de commande (panier ou commande express) : appel serveur, puis mise à jour locale (historique, panier,
 * événement) UNIQUEMENT si le serveur a confirmé. Aucune référence n'est inventée côté navigateur.
 * Le parrain mémorisé (lien ?amb=) est joint en `referrerCode` ; un code non retenu ne bloque jamais l'achat.
 */
import { checkoutApi } from "@/services/api/endpoints/checkout";
import { ordersApi } from "@/services/api/endpoints/orders";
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
import { createClaimStore } from "@/shared/utils/claimStore";

/** Commandes passées sans compte dans ce navigateur, à rattacher au compte dès la connexion (24 h). */
export const pendingOrderClaims = createClaimStore("sat_commandes_a_rattacher", "orderId");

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
  const { order, claimToken } = res.data;
  if (claimToken) pendingOrderClaims.remember(order.id, claimToken);
  // Historique local de la session (l'espace client relit ses commandes sur le serveur).
  cartActions.orderConfirmed(order, { clearCart });
  return { ok: true, data: res.data };
}

/**
 * Rattache au compte connecté les commandes passées sans compte dans ce navigateur ; rend leurs numéros.
 * Un refus définitif (404 : jeton expiré ou déjà utilisé ; 403) oublie la commande ; une panne la garde.
 */
export async function claimPendingOrders(): Promise<string[]> {
  const rattachees: string[] = [];
  for (const claim of pendingOrderClaims.list()) {
    const res = await ordersApi.claim(claim.id, claim.token);
    if (res.ok) rattachees.push(claim.id);
    if (res.ok || res.status === 404 || res.status === 403) pendingOrderClaims.forget(claim.id);
  }
  return rattachees;
}
