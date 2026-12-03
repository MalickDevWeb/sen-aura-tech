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
import { store } from "@/shared/state/store";
import { eventBus, EVENTS } from "@/shared/state/event-bus";
import { generateOrderWhatsAppPaymentMsg, redirectToWhatsAppPayment } from "@/services/notifications/whatsappHelper";

export const PAYMENT_LABELS: Record<CheckoutPaymentMethod, string> = { wave: "Wave", orange_money: "Orange Money" };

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
  store.orders.unshift(order);
  if (clearCart) store.clearCart();
  eventBus.publish(EVENTS.ORDER_COMPLETED, order);
  return { ok: true, data: res.data };
}

/** Ouvre WhatsApp avec le récapitulatif et la référence serveur, pour le règlement Wave / Orange Money. */
export function openPaymentOnWhatsApp(data: CheckoutResponseDTO): void {
  const { order } = data;
  redirectToWhatsAppPayment(
    generateOrderWhatsAppPaymentMsg({
      orderId: order.id,
      customerName: order.userName,
      customerPhone: order.customerPhone || "",
      address: [order.shippingAddress, order.region].filter(Boolean).join(", "),
      totalFCFA: order.totalFCFA,
      items: order.items.map((i) => ({ name: i.product.name, quantity: i.quantity, priceFCFA: i.product.priceFCFA })),
    }),
  );
}
