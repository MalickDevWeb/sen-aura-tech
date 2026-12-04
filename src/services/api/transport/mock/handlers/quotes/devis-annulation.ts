/**
 * Faux serveur — DEVIS : suppression (= archivage) et annulation d'un devis accepté par l'admin.
 * Règles et messages : api/contracts/v1/devis.yaml (`quotes.delete`, `nouveau.devis.admin.annuler`).
 */
import { checkClientCancellation, checkQuoteCancel, checkQuoteDeletion, type QuoteStatus } from "@/domains/devis";
import { cancelReasonSchema } from "../../../../contract/domains/cancel-reason";
import { audit, commit } from "../../db";
import { fail, ok, type MockRoute } from "../../router";
import { onQuoteCancelled, refreshQuotePayments, type StoredQuote } from "./devis-effects";
import { findQuote, isAdmin, parse } from "./shared";

export const devisAnnulationRoutes: MockRoute[] = [
  {
    /** Client : sa demande EN_ATTENTE ; admin : tout devis non accepté. Jamais effacé : archivé (caché des listes). */
    method: "DELETE",
    path: "/api/quotes/:id",
    auth: "user",
    handler: (ctx) => {
      const quote = findQuote(ctx) as StoredQuote | undefined;
      if (!quote) return fail(404, "Devis introuvable.");
      if (!isAdmin(ctx)) {
        if (quote.userId !== ctx.user!.id) return fail(403, "Ce devis ne vous appartient pas.");
        const refusedCancel = checkClientCancellation(quote.status as QuoteStatus);
        if (refusedCancel) return fail(409, refusedCancel);
      }
      refreshQuotePayments(ctx.db);
      const locked = checkQuoteDeletion({ status: quote.status as QuoteStatus, paymentStatus: quote.paymentStatus });
      if (locked) return fail(409, locked);
      quote.archivedAt = new Date().toISOString();
      audit(ctx.user!.id, "QUOTE_DELETED", quote.id);
      commit();
      return ok({ deleted: quote.id });
    },
  },
  {
    /** Admin : devis accepté → ANNULE (motif obligatoire). Déjà ANNULE : même réponse, sans nouvel effet. */
    method: "POST",
    path: "/api/v1/devis/admin/devis/:id/annulation",
    auth: ["ADMIN"],
    handler: (ctx) => {
      const quote = findQuote(ctx) as StoredQuote | undefined;
      if (!quote) return fail(404, "Devis introuvable.");
      const refused = checkQuoteCancel(quote.status as QuoteStatus);
      if (refused) return fail(409, refused);
      if (quote.status === "ANNULE") return ok({ quote });
      const parsed = parse(cancelReasonSchema, ctx.body);
      if (parsed.error) return parsed.error;
      const at = new Date().toISOString();
      refreshQuotePayments(ctx.db);
      Object.assign(quote, {
        status: "ANNULE",
        cancelledAt: at,
        cancelReason: parsed.data.reason,
        updatedAt: at,
      } satisfies Partial<StoredQuote>);
      const missions = onQuoteCancelled(ctx.db, quote, parsed.data.reason, at);
      audit(
        ctx.user!.id,
        "QUOTE_CANCELLED",
        quote.id,
        missions ? `${parsed.data.reason} · ${missions} mission(s) annulée(s)` : parsed.data.reason,
      );
      commit();
      return ok({ quote });
    },
  },
];
