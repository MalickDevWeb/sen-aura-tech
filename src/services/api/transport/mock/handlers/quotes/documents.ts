/**
 * Documents : génération de factures et archivage. Les notifications (e-mails, WhatsApp, accusés) sont dans
 * ./notifications.ts et gardent leur place dans la table des routes (après les documents).
 */
import { documentArchiveSchema, invoiceGenerateSchema } from "../../../../contract/domains/quotes";
import { invoiceVerificationUrl } from "@/shared/routes";
import { audit, commit, newId } from "../../db";
import { eurOf, invoiceStore, sellerInfoFrom, usdOf } from "../documents/invoices";
import { ok, type MockRoute } from "../../router";
import { currentFiscal } from "../baremes/state";
import { notificationRoutes } from "./notifications";
import { type ArchivedDocument, type StoredInvoice, domainA, isAdmin, nextNumber, parse } from "./shared";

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
      // Factures des commandes d'abord : les numéros restent uniques et dans l'ordre
      const d = invoiceStore(ctx.db);
      const admin = isAdmin(ctx);
      const items = v.items.map((it) => ({
        ...it,
        description: it.description ?? "",
        totalFCFA: it.quantity && it.unitPriceFCFA ? it.quantity * it.unitPriceFCFA : it.totalFCFA,
      }));
      const subtotal = items.reduce((s, it) => s + it.totalFCFA, 0);
      // TVA du barème fiscal en vigueur, figée dans la facture.
      const vatRate = v.includeVAT ? currentFiscal(ctx.db).vatRate : 0;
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
        sellerInfo: sellerInfoFrom(ctx.db),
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
        totalEUR: eurOf(ctx.db, total),
        totalUSD: usdOf(ctx.db, total),
        paymentMethod: v.paymentMethod || "WAVE",
        notes: "Document généré en mode démo : non valable comme facture fiscale.",
        verificationUrl: invoiceVerificationUrl(invoiceNumber),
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

  ...notificationRoutes,
];
