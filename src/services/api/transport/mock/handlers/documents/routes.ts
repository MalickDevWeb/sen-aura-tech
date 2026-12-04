/**
 * Faux serveur, contexte documents (routes v1) : mes documents, détail d'une facture, vérification publique.
 * Contrat : contract/domains/documents.ts (même schéma zod que les écrans).
 */
import {
  invoiceLookupSchema,
  myDocumentsQuerySchema,
  type MyDocumentDTO,
} from "../../../../contract/domains/documents";
import { validate } from "@/shared/validation";
import { fail, ok, type MockContext, type MockRoute } from "../../router";
import { isAdmin, parse } from "../quotes/shared";
import { abbreviateName, findInvoice, invoiceDTO, invoiceStore } from "./invoices";

const NOT_FOUND = "Facture introuvable.";
const byNewest = (a: MyDocumentDTO, b: MyDocumentDTO) =>
  (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0);

/** Lien utilisable tel quel (les PDF locaux du mode démo ne sont pas recopiés). */
const usableUrl = (url?: string) => (url && /^(https?:|blob:|data:)/.test(url) ? url : undefined);

function documentsOf(ctx: MockContext): MyDocumentDTO[] {
  const d = invoiceStore(ctx.db);
  const admin = isAdmin(ctx);
  const mine = (ownerId?: string | null) => admin || ownerId === ctx.user!.id;
  const list: MyDocumentDTO[] = d.invoices
    .filter((i) => mine(i.ownerId))
    .map((i) => ({
      id: i.invoiceNumber,
      documentType: "invoice",
      documentId: i.invoiceNumber,
      status: "DISPONIBLE",
      createdAt: i.createdAt || i.issueDate,
      label:
        i.items.length > 1 ? `${i.items[0].description} + ${i.items.length - 1} article(s)` : i.items[0]?.description,
      totalFCFA: i.totalFCFA,
      paymentStatus: i.paymentStatus,
      sourceId: i.sourceId || undefined,
    }));
  for (const e of ctx.db.enrollments.filter((x) => x.certificateId && mine(x.userId))) {
    list.push({
      id: e.certificateId!,
      documentType: "certificate",
      documentId: e.certificateId!,
      status: "DISPONIBLE",
      createdAt: e.certificateIssuedAt || e.createdAt,
      label: ctx.db.courses.find((c) => c.id === e.courseId)?.title,
    });
  }
  // PDF archivés : rattachés au document du même numéro, sinon listés à part.
  for (const a of d.documentArchive.filter((x) => mine(x.ownerId))) {
    const same = list.find((x) => x.documentType === a.documentType && x.documentId === a.documentId);
    if (same) same.url = same.url || usableUrl(a.url);
    else
      list.push({
        id: a.id,
        documentType: a.documentType as MyDocumentDTO["documentType"],
        documentId: a.documentId,
        url: usableUrl(a.url),
        status: "DISPONIBLE",
        createdAt: a.createdAt,
      });
  }
  return list.sort(byNewest);
}

/** Vérifications publiques récentes (limite simulée par « adresse » : ici, le navigateur). */
const recentChecks: number[] = [];
const VERIFY_LIMIT = 30;

export const documentsV1Routes: MockRoute[] = [
  {
    method: "GET",
    path: "/api/v1/documents/documents",
    auth: "user",
    handler: (ctx) => {
      const parsed = parse(myDocumentsQuerySchema, { type: ctx.query.get("type") || undefined });
      if (parsed.error) return parsed.error;
      const type = parsed.data.type;
      const documents = documentsOf(ctx).filter((x) => !type || x.documentType === type);
      return ok({ count: documents.length, documents });
    },
  },
  {
    method: "GET",
    path: "/api/v1/documents/factures/:numero",
    auth: "user",
    handler: (ctx) => {
      const lookup = validate(invoiceLookupSchema, { numero: ctx.params.numero });
      const invoice = lookup.ok ? findInvoice(ctx.db, lookup.data.numero) : undefined;
      // Facture d'un autre compte : même réponse qu'une facture inconnue (rien ne fuit)
      if (!invoice || (!isAdmin(ctx) && invoice.ownerId !== ctx.user!.id)) return fail(404, NOT_FOUND);
      return ok({ invoice: invoiceDTO(invoice) });
    },
  },
  {
    method: "GET",
    path: "/api/v1/documents/factures/:numero/verification",
    auth: "public",
    handler: (ctx) => {
      const now = Date.now();
      while (recentChecks.length && now - recentChecks[0] > 60_000) recentChecks.shift();
      if (recentChecks.length >= VERIFY_LIMIT) return fail(429, "Trop de requêtes : réessayez dans quelques minutes.");
      recentChecks.push(now);
      const lookup = validate(invoiceLookupSchema, { numero: ctx.params.numero });
      const invoice = lookup.ok ? findInvoice(ctx.db, lookup.data.numero) : undefined;
      if (!invoice) return fail(404, NOT_FOUND);
      return ok({
        verification: {
          valid: invoice.paymentStatus !== "ANNULEE",
          invoiceNumber: invoice.invoiceNumber,
          issueDate: invoice.issueDate,
          paymentStatus: invoice.paymentStatus,
          totalFCFA: invoice.totalFCFA,
          sellerName: invoice.sellerInfo.companyName,
          clientName: abbreviateName(invoice.clientInfo.name),
        },
      });
    },
  },
];
