/**
 * Paiements — point d'entrée unique pour les écrans.
 *   const start = await startPayment({ purpose: "ORDER", reference, amountFCFA, customer, items });
 * L'adaptateur en service est choisi ici (variable NEXT_PUBLIC_PAYMENT_GATEWAY, « whatsapp » par défaut).
 * Brancher Wave / Orange Money = ajouter un adaptateur qui implémente PaymentGateway, puis le déclarer ci-dessous.
 */
import { navigateExternal, openExternal } from "@/services/notifications/contact";
import type { PaymentGateway, PaymentRequest, PaymentStart } from "./gateway";
import { whatsappManualGateway } from "./whatsapp-gateway";

export * from "./gateway";
export * from "./methods";
export { whatsappManualGateway } from "./whatsapp-gateway";

const GATEWAYS: Record<string, PaymentGateway> = {
  whatsapp: whatsappManualGateway,
};

let override: PaymentGateway | null = null;

/** Adaptateur de paiement en service. */
export function getPaymentGateway(): PaymentGateway {
  if (override) return override;
  const id = (process.env.NEXT_PUBLIC_PAYMENT_GATEWAY || "whatsapp").toLowerCase();
  return GATEWAYS[id] ?? whatsappManualGateway;
}

/** Remplace l'adaptateur (tests, démonstration d'un nouveau prestataire). */
export function setPaymentGateway(gateway: PaymentGateway | null): void {
  override = gateway;
}

/**
 * Lance le paiement et effectue l'étape suivante (redirection vers la page de paiement, ou ouverture de la
 * conversation WhatsApp). Renvoie l'étape pour que l'écran puisse afficher les instructions.
 */
export async function startPayment(request: PaymentRequest): Promise<PaymentStart> {
  const start = await getPaymentGateway().start(request);
  if (start.mode === "redirect") navigateExternal(start.url);
  else openExternal(start.url);
  return start;
}
