/**
 * Notifications sortantes : e-mail, WhatsApp (modèles), accusé de réception pro (contrat : contract/domains/quotes.ts).
 * Réponses passées par ../mappers/platform.ts.
 */
import type { EmailSendInput, ProReceiptInput, WhatsAppTemplateInput } from "../contract/domains/quotes";
import { request } from "../transport";
import { mapped } from "../mappers/core";
import { toMessageQueued, toProReceipt } from "../mappers/platform";

export const notificationsApi = {
  /** POST /api/email/send — non-admin : uniquement vers l'e-mail de son compte. */
  sendEmail(input: EmailSendInput) {
    return mapped(request("POST", "/api/email/send", { body: input }), toMessageQueued);
  },
  /** POST /api/whatsapp/send-template — admin. */
  sendWhatsAppTemplate(input: WhatsAppTemplateInput) {
    return mapped(request("POST", "/api/whatsapp/send-template", { body: input }), toMessageQueued);
  },
  /** POST /api/notifications/pro-receipt — public, 1 par numéro et par heure. */
  proReceipt(input: ProReceiptInput) {
    return mapped(request("POST", "/api/notifications/pro-receipt", { body: input }), toProReceipt);
  },
};
