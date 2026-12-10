/**
 * Paiement MANUEL (Wave / Orange Money au numéro marchand) : message WhatsApp pour envoyer la capture, lien vers la
 * conversation, et date limite de paiement d'une commande.
 * - Le numéro WhatsApp vient du lien préparé par l'API (`next.url`, numéro marchand) ; seul le texte est remplacé.
 * - Date limite d'une commande = création du paiement + délai réglé par l'admin (`logistics.unpaidOrderExpiryHours`,
 *   même règle que l'API : entier de 1 à 720 heures, sinon 72), arrondie à la minute inférieure (jamais plus tard
 *   que la vraie limite).
 */
import type { PaymentDTO } from "@/services/api/contract/domains/payments.schemas";
import { supportWhatsAppLink } from "@/services/notifications/contact";
import { formatCurrency } from "@/config/constants";
import { paymentLabel } from "@/services/payments";

const OBJECT_WORDS: Record<PaymentDTO["purpose"], string> = {
  ORDER: "la commande",
  COURSE: "l'inscription",
  INVOICE: "la facture",
  SUBSCRIPTION: "l'abonnement",
  QUOTE: "le devis",
  SERVICE: "la prestation",
  DONATION: "le don",
};

export const DEFAULT_PAYMENT_DELAY_HOURS = 72;

/** « Bonjour, voici la capture de mon paiement Wave de 15 000 FCFA pour la commande CMD-2026-0042. » */
export function captureMessage(payment: Pick<PaymentDTO, "purpose" | "objectReference" | "amountFCFA" | "method">) {
  const object = OBJECT_WORDS[payment.purpose] ?? "la référence";
  const operator = payment.method ? ` ${paymentLabel(payment.method)}` : "";
  return `Bonjour, voici la capture de mon paiement${operator} de ${formatCurrency(payment.amountFCFA)} pour ${object} ${payment.objectReference}.`;
}

/** Conversation WhatsApp préparée par l'API (numéro marchand) avec notre texte ; sinon le WhatsApp du site. */
export function captureLink(apiUrl: string | undefined, text: string): string {
  try {
    const url = new URL(apiUrl ?? "");
    if (url.protocol !== "https:" || !/(^|\.)wa\.me$|(^|\.)whatsapp\.com$/.test(url.hostname)) throw new Error();
    url.searchParams.set("text", text);
    return url.toString();
  } catch {
    return supportWhatsAppLink(text);
  }
}

/** Délai réglé par l'admin, avec la règle de l'API (entier de 1 à 720 heures, sinon 72). */
export function paymentDelayHours(setting: unknown): number {
  const hours = typeof setting === "string" ? Number(setting.trim()) : setting;
  return typeof hours === "number" && Number.isInteger(hours) && hours >= 1 && hours <= 720
    ? hours
    : DEFAULT_PAYMENT_DELAY_HOURS;
}

/** Date limite pour payer une commande (`null` pour un autre objet, ou date de création illisible). */
export function orderPaymentDeadline(
  payment: Pick<PaymentDTO, "purpose" | "createdAt">,
  delaySetting: unknown,
): Date | null {
  const created = Date.parse(payment.createdAt);
  if (payment.purpose !== "ORDER" || Number.isNaN(created)) return null;
  const limit = created + paymentDelayHours(delaySetting) * 3600_000;
  return new Date(limit - (limit % 60_000));
}
