/** Documents : génération de factures, archivage, e-mails, WhatsApp et notifications. */
import {
  documentArchiveSchema,
  emailSendSchema,
  invoiceGenerateSchema,
  proReceiptSchema,
  whatsappTemplateSchema,
} from "../../../../contract/domains/quotes";
import { audit, commit, newId } from "../../db";
import { fail, ok, type MockRoute } from "../../router";
import {
  type ArchivedDocument,
  type OutboxMessage,
  type StoredInvoice,
  domainA,
  isAdmin,
  nextNumber,
  parse,
} from "./shared";

export const documentsRoutes: MockRoute[] = [
  /* ================= Documents ================= */
  {
    method: "POST",
    path: "/api/invoices/generate",
    auth: "user",
    handler: (ctx) => {
      const parsed = parse(invoiceGenerateSchema, ctx.body);
      if (parsed.error) return parsed.error;
      const v = parsed.data;
      const user = ctx.user!;
      const d = domainA(ctx.db);
      const admin = isAdmin(ctx);
      const items = v.items.map((it) => ({
        ...it,
        description: it.description ?? "",
        totalFCFA: it.quantity && it.unitPriceFCFA ? it.quantity * it.unitPriceFCFA : it.totalFCFA,
      }));
      const subtotal = items.reduce((s, it) => s + it.totalFCFA, 0);
      const vatRate = v.includeVAT ? 18 : 0;
      const vat = Math.round((subtotal * vatRate) / 100);
      const total = subtotal + vat;
      const invoiceNumber = nextNumber(
        "FAC",
        d.invoices.map((i) => i.invoiceNumber),
      );
      const invoice: StoredInvoice = {
        invoiceNumber,
        transactionRef: `TXN-${invoiceNumber.slice(4)}-${newId("R").slice(-4)}`,
        issueDate: new Date().toISOString(),
        paymentStatus: "EN_ATTENTE",
        documentType: v.documentType,
        // Informations du vendeur : réglages de l'admin (jamais de NINEA / RCCM d'exemple)
        sellerInfo: (() => {
          const site = (ctx.db.config?.site ?? {}) as {
            legal?: Record<string, string>;
            contacts?: Record<string, string>;
            branding?: Record<string, string>;
          };
          return {
            companyName: [site.legal?.companyName || "SEN AURA TECH", site.legal?.legalForm].filter(Boolean).join(" "),
            tagline: site.branding?.tagline || "INNOVER • CONNECTER • TRANSFORMER",
            address: site.legal?.headOffice || site.contacts?.address || "",
            phone: site.contacts?.whatsapp || site.contacts?.phone || "+221 70 533 46 11",
            email: site.contacts?.email || "",
            website: "www.senauratech.com",
            ninea: site.legal?.ninea || "",
            rccm: site.legal?.rccm || "",
          };
        })(),
        // Non-admin : le client est toujours le compte connecté.
        clientInfo: {
          name: admin ? v.clientName || "Client" : user.fullName,
          phone: admin ? v.clientPhone || "" : user.phone,
          email: v.clientEmail || (admin ? undefined : user.email || undefined),
          address: v.clientAddress || (admin ? undefined : `${user.region}, Sénégal`),
        },
        items,
        subtotalFCFA: subtotal,
        vatRate,
        vatFCFA: vat,
        totalFCFA: total,
        totalEUR: Math.round((total / 655.957) * 100) / 100,
        totalUSD: Math.round((total / 600) * 100) / 100,
        paymentMethod: v.paymentMethod || "WAVE",
        notes: "Document généré en mode démo : non valable comme facture fiscale.",
        verificationUrl: `https://www.senauratech.com/verify-invoice?ref=${encodeURIComponent(invoiceNumber)}`,
        ownerId: user.id,
        sourceId: v.sourceId,
        createdAt: new Date().toISOString(),
      };
      d.invoices.unshift(invoice);
      if (d.invoices.length > 200) d.invoices.length = 200;
      audit(user.id, "INVOICE_GENERATED", invoiceNumber);
      commit();
      const { ownerId: _o, sourceId: _s, createdAt: _c, ...dto } = invoice;
      return ok({ invoice: dto }, 201);
    },
  },
  {
    method: "POST",
    path: "/api/documents/archive",
    auth: "user",
    handler: (ctx) => {
      const parsed = parse(documentArchiveSchema, ctx.body);
      if (parsed.error) return parsed.error;
      const v = parsed.data;
      const d = domainA(ctx.db);
      const row: ArchivedDocument = {
        id: newId("ARC"),
        ownerId: ctx.user!.id,
        documentType: v.documentType,
        documentId: v.documentId,
        url: v.url.length <= 2048 ? v.url : "(PDF local — mode démo)",
        publicId: v.publicId,
        createdAt: new Date().toISOString(),
      };
      d.documentArchive.unshift(row);
      if (d.documentArchive.length > 200) d.documentArchive.length = 200;
      commit();
      return ok({ archiveId: row.id }, 201);
    },
  },

  /* ================= Notifications ================= */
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
