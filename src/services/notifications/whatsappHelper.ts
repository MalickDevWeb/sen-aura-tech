/**
 * @deprecated Ancien module, conservé le temps de la migration (règle R8 : avertissement).
 * Utiliser `@/services/notifications` (contact, messages, notifier) et `@/services/payments`.
 * Retiré : `generateRandomPin` — un code PIN ne se génère jamais dans le navigateur, seulement sur le serveur.
 */
import { openExternal, normalizeWhatsAppNumber, supportWhatsAppLink, whatsappLink } from "./contact";
import { approvalMessage, forgotPinRequestMessage, otpMessage, resetPinMessage } from "./messages/account";
import {
  coursePaymentMessage,
  expressOrderMessage,
  invoicePaymentMessage,
  orderPaymentMessage,
  quoteRequestMessage,
} from "./messages/payments";

export const cleanPhoneForWhatsApp = normalizeWhatsAppNumber;
export const getWhatsAppLink = whatsappLink;
export const generateResetPinWhatsAppMsg = resetPinMessage;
export const generateForgotPinRequestWhatsAppMsg = forgotPinRequestMessage;
export const generateOtpWhatsAppMsg = otpMessage;
export const generateApprovalWhatsAppMsg = approvalMessage;
export const generateOrderWhatsAppPaymentMsg = orderPaymentMessage;
export const generateInvoicePaymentWhatsAppMsg = invoicePaymentMessage;
export const generateQuoteWhatsAppMsg = quoteRequestMessage;

const ref = (prefix: string) => `${prefix}-${Math.floor(100000 + Math.random() * 900000)}`;

export function generateExpressProductWhatsAppMsg(
  p: Omit<Parameters<typeof expressOrderMessage>[0], "orderRef"> & { orderRef?: string },
): string {
  return expressOrderMessage({ ...p, orderRef: p.orderRef || ref("CMD") });
}

export function generateCoursePaymentWhatsAppMsg(
  p: Omit<Parameters<typeof coursePaymentMessage>[0], "enrollmentRef"> & { enrollmentRef?: string },
): string {
  return coursePaymentMessage({ ...p, enrollmentRef: p.enrollmentRef || ref("INS") });
}

/** Ouvre WhatsApp (numéro de SEN AURA TECH par défaut) avec le message prérempli. */
export function redirectToWhatsAppPayment(text: string, businessPhone?: string): void {
  openExternal(businessPhone ? whatsappLink(businessPhone, text) : supportWhatsAppLink(text));
}
