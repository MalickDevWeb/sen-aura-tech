/**
 * Faux serveur, contexte documents : « Annuler la facture » (POST /api/v1/documents/factures/:numero/annulation, ADMIN).
 * Machine à états (api/specs/documents.yaml, `annuler_par_admin`) : EN_ATTENTE → ANNULEE avec un motif (facture libre
 * jamais payée, émise par erreur) ; déjà ANNULEE → même réponse ; PAYEE → 409 (seul un remboursement intégral l'annule).
 * ANNULEE est final : le numéro reste, la facture n'est ni modifiée ni supprimée, la vérification publique la dit annulée.
 */
import { INVOICE_PAID_CANCEL, invoiceCancelSchema, invoiceLookupSchema } from "../../../../contract/domains/documents";
import { validate } from "@/shared/validation";
import { audit, commit } from "../../db";
import { fail, ok, type MockRoute } from "../../router";
import { parse } from "../quotes/shared";
import { paymentsDb } from "../payments/state";
import { findInvoice, invoiceDTO } from "./invoices";

export const invoiceCancelRoutes: MockRoute[] = [
  {
    method: "POST",
    path: "/api/v1/documents/factures/:numero/annulation",
    auth: ["ADMIN"],
    handler: (ctx) => {
      const body = parse(invoiceCancelSchema, ctx.body);
      if (body.error) return body.error;
      const lookup = validate(invoiceLookupSchema, { numero: ctx.params.numero });
      const invoice = lookup.ok ? findInvoice(ctx.db, lookup.data.numero) : undefined;
      if (!invoice) return fail(404, "Facture introuvable.");
      if (invoice.paymentStatus === "ANNULEE") return ok({ invoice: invoiceDTO(invoice) });
      if (invoice.paymentStatus === "PAYEE") return fail(409, INVOICE_PAID_CANCEL);
      invoice.paymentStatus = "ANNULEE";
      // FactureAnnulee → paiements : le paiement attendu de la facture (s'il existe) est annulé.
      const now = new Date().toISOString();
      for (const p of paymentsDb(ctx.db).payments)
        if (p.purpose === "INVOICE" && p.objectReference === invoice.invoiceNumber)
          if (p.status === "EN_ATTENTE" || p.status === "ECHOUE")
            Object.assign(p, { status: "ANNULE", updatedAt: now });
      audit(ctx.user!.id, "INVOICE_CANCELLED", invoice.invoiceNumber, body.data.reason);
      commit();
      return ok({ invoice: invoiceDTO(invoice) });
    },
  },
];
