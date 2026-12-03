/** Notifications sortantes : e-mail, WhatsApp (modèles), accusé de réception pro (contrat : contract/domains/quotes.ts). */
import type { EmailSendInput, ProReceiptInput, WhatsAppTemplateInput } from "../contract/domains/quotes";
import { request } from "../transport";

export const notificationsApi = {
  /** POST /api/email/send — non-admin : uniquement vers l'e-mail de son compte. */
  sendEmail(input: EmailSendInput) {
    return request<{ messageId: string; queued: boolean; message?: string }>("POST", "/api/email/send", {
      body: input,
    });
  },
  /** POST /api/whatsapp/send-template — admin. */
  sendWhatsAppTemplate(input: WhatsAppTemplateInput) {
    return request<{ messageId: string; queued: boolean; message?: string }>("POST", "/api/whatsapp/send-template", {
      body: input,
    });
  },
  /** POST /api/notifications/pro-receipt — public, 1 par numéro et par heure. */
  proReceipt(input: ProReceiptInput) {
    return request<{ queued: boolean; duplicate?: boolean }>("POST", "/api/notifications/pro-receipt", { body: input });
  },
};
