/** Notifications : e-mails, modèles WhatsApp et accusés de réception (file d'envoi simulée, aucun envoi réel). */
import { emailSendSchema, proReceiptSchema, whatsappTemplateSchema } from "../../../../contract/domains/quotes";
import { commit, newId } from "../../db";
import { fail, ok, type MockRoute } from "../../router";
import { type OutboxMessage, domainA, isAdmin, parse } from "./shared";

export const notificationRoutes: MockRoute[] = [
  {
    method: "POST",
    path: "/api/email/send",
    auth: "user",
    handler: (ctx) => {
      const parsed = parse(emailSendSchema, ctx.body);
      if (parsed.error) return parsed.error;
      const v = parsed.data;
      const user = ctx.user!;
      if (!isAdmin(ctx) && (!user.email || user.email.toLowerCase() !== v.to)) {
        return fail(403, "Vous ne pouvez envoyer un document qu'à l'adresse e-mail de votre compte.");
      }
      const d = domainA(ctx.db);
      const recent = d.outbox.filter(
        (m) => m.senderId === user.id && m.channel === "EMAIL" && Date.now() - Date.parse(m.createdAt) < 10 * 60_000,
      );
      if (!isAdmin(ctx) && recent.length >= 10)
        return fail(429, "Trop d'envois récents : réessayez dans quelques minutes.");
      const msg: OutboxMessage = {
        id: newId("MAIL"),
        channel: "EMAIL",
        senderId: user.id,
        to: v.to,
        subject: v.subject,
        body: v.body.slice(0, 2000),
        status: "EN_FILE",
        createdAt: new Date().toISOString(),
      };
      d.outbox.unshift(msg);
      if (d.outbox.length > 200) d.outbox.length = 200;
      commit();
      return ok(
        {
          messageId: msg.id,
          queued: true,
          message: `E-mail mis en file d'attente pour ${v.to} (mode démo : aucun envoi réel).`,
        },
        202,
      );
    },
  },
  {
    method: "POST",
    path: "/api/whatsapp/send-template",
    auth: ["ADMIN"],
    handler: (ctx) => {
      const parsed = parse(whatsappTemplateSchema, ctx.body);
      if (parsed.error) return parsed.error;
      const d = domainA(ctx.db);
      const msg: OutboxMessage = {
        id: newId("WA"),
        channel: "WHATSAPP",
        senderId: ctx.user!.id,
        to: parsed.data.phone,
        templateName: parsed.data.templateName,
        status: "EN_FILE",
        createdAt: new Date().toISOString(),
      };
      d.outbox.unshift(msg);
      if (d.outbox.length > 200) d.outbox.length = 200;
      commit();
      return ok(
        {
          messageId: msg.id,
          queued: true,
          message: "Message WhatsApp mis en file d'attente (mode démo : aucun envoi réel).",
        },
        202,
      );
    },
  },
  {
    method: "POST",
    path: "/api/notifications/pro-receipt",
    auth: "public",
    handler: (ctx) => {
      const parsed = parse(proReceiptSchema, ctx.body);
      if (parsed.error) return parsed.error;
      const d = domainA(ctx.db);
      const to = parsed.data.phone;
      if (
        d.outbox.some(
          (m) => m.channel === "PRO_RECEIPT" && m.to === to && Date.now() - Date.parse(m.createdAt) < 3_600_000,
        )
      ) {
        return ok({ queued: false, duplicate: true });
      }
      d.outbox.unshift({
        id: newId("RCPT"),
        channel: "PRO_RECEIPT",
        senderId: ctx.user?.id || null,
        to,
        templateName: `ACCUSE_${parsed.data.role}`,
        status: "EN_FILE",
        createdAt: new Date().toISOString(),
      });
      commit();
      return ok({ queued: true }, 202);
    },
  },
];
