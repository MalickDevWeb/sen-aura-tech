/** Devis : dépôt (visiteur ou client), mise à l'étude, proposition, décision, suppression. */
import {
  DUPLICATE_WINDOW_MS,
  checkClientCancellation,
  checkClientDecision,
  checkProposal,
  checkQuoteReview,
  type QuoteStatus,
} from "@/domains/devis";
import {
  quoteDecisionSchema,
  quoteProposalSchema,
  quoteSubmitSchema,
  type QuoteDTO,
} from "../../../../contract/domains/quotes";
import { audit, cleanPhone, commit } from "../../db";
import { fail, ok, type MockRoute } from "../../router";
import { activeAmbassador, byNewest, findQuote, isAdmin, nextNumber, parse, stripEmpty } from "./shared";

export const devisRoutes: MockRoute[] = [
  /* ================= Devis ================= */
  {
    method: "POST",
    path: "/api/quotes/submit",
    auth: "user",
    handler: (ctx) => {
      const user = ctx.user!;
      const admin = isAdmin(ctx);
      const body = ctx.body && typeof ctx.body === "object" ? ctx.body : {};
      // Non-admin : coordonnées du compte par défaut.
      const input = admin
        ? body
        : { userName: user.fullName, userPhone: user.phone, userEmail: user.email || undefined, ...stripEmpty(body) };
      const parsed = parse(quoteSubmitSchema, input);
      if (parsed.error) return parsed.error;
      const v = parsed.data;
      const quotes = ctx.db.quotes as QuoteDTO[];

      // Propriétaire : la session (jamais l'userId envoyé) ; admin → client correspondant au téléphone.
      let owner: { id: string; region?: string } = { id: user.id, region: user.region };
      if (admin) {
        const digits = cleanPhone(v.userPhone);
        const match = ctx.db.users.find((u) => u.cleanPhone === digits);
        owner = match ? { id: match.id, region: match.region } : { id: `ext-${digits}` };
      }

      // Idempotence : même demande reçue il y a moins de 10 min → on renvoie la première.
      const dup = quotes.find(
        (q) =>
          q.userId === owner.id &&
          q.serviceTitle === v.serviceTitle &&
          q.description === v.description &&
          Date.now() - Date.parse(q.createdAt) < DUPLICATE_WINDOW_MS,
      );
      if (dup) return ok({ quoteId: dup.id, quote: dup, duplicate: true, referrerAccepted: Boolean(dup.referrerCode) });

      let referrerCode: string | undefined;
      let referrerName: string | undefined;
      if (v.referrerCode) {
        const amb = activeAmbassador(ctx.db, v.referrerCode);
        if (amb && amb.userId !== owner.id) {
          referrerCode = amb.ambassadorCode || amb.id;
          referrerName = amb.fullName;
        }
      }

      const now = new Date().toISOString();
      const quote: QuoteDTO = {
        id: nextNumber(
          "DEV",
          quotes.map((q) => q.id),
        ),
        userId: owner.id,
        userName: v.userName,
        userPhone: v.userPhone,
        userEmail: v.userEmail,
        userRegion: owner.region || v.region,
        pole: v.pole,
        serviceTitle: v.serviceTitle,
        projectType: v.projectType,
        description: v.description,
        region: v.region,
        budgetFCFA: v.budgetFCFA,
        options: v.options,
        timeframe: v.timeframe,
        status: "EN_ATTENTE",
        ...(referrerCode ? { referrerCode, referrerName } : {}),
        createdAt: now,
        updatedAt: now,
      };
      quotes.unshift(quote);
      audit(user.id, "QUOTE_SUBMITTED", quote.id, referrerCode ? `parrain ${referrerCode}` : undefined);
      commit();
      return ok({ quoteId: quote.id, quote, referrerAccepted: Boolean(referrerCode) }, 201);
    },
  },
  {
    method: "GET",
    path: "/api/quotes",
    auth: "user",
    handler: (ctx) => {
      const status = ctx.query.get("status");
      const quotes = (ctx.db.quotes as QuoteDTO[])
        .filter((q) => isAdmin(ctx) || q.userId === ctx.user!.id)
        .filter((q) => !status || q.status === status)
        .slice()
        .sort(byNewest);
      return ok({ quotes, count: quotes.length });
    },
  },
  {
    method: "GET",
    path: "/api/db/quotes",
    auth: ["ADMIN"],
    handler: (ctx) => {
      const quotes = (ctx.db.quotes as QuoteDTO[]).slice().sort(byNewest);
      return ok({ quotes, count: quotes.length });
    },
  },
  {
    /** Mise à l'étude par l'admin (EN_ATTENTE → EN_ETUDE) : le client ne peut plus annuler sa demande. */
    method: "POST",
    path: "/api/v1/devis/admin/devis/:id/etude",
    auth: ["ADMIN"],
    handler: (ctx) => {
      const quote = findQuote(ctx);
      if (!quote) return fail(404, "Devis introuvable.");
      const refused = checkQuoteReview(quote.status as QuoteStatus);
      if (refused) return fail(409, refused);
      Object.assign(quote, { status: "EN_ETUDE", updatedAt: new Date().toISOString() } satisfies Partial<QuoteDTO>);
      audit(ctx.user!.id, "QUOTE_IN_REVIEW", quote.id);
      commit();
      return ok({ quote });
    },
  },
  {
    method: "PUT",
    path: "/api/quotes/:id/proposal",
    auth: ["ADMIN"],
    handler: (ctx) => {
      const quote = findQuote(ctx);
      if (!quote) return fail(404, "Devis introuvable.");
      const refusedProposal = checkProposal(quote.status as QuoteStatus);
      if (refusedProposal) return fail(409, refusedProposal);
      const parsed = parse(quoteProposalSchema, ctx.body);
      if (parsed.error) return parsed.error;
      const v = parsed.data;
      const now = new Date().toISOString();
      Object.assign(quote, {
        proposalAmountFCFA: v.proposalAmountFCFA,
        items: v.items.map((it) => ({
          description: it.description ?? "",
          quantity: it.quantity,
          unitPriceFCFA: it.unitPriceFCFA,
          totalFCFA: it.quantity * it.unitPriceFCFA || it.totalFCFA,
        })),
        adminNotes: v.adminNotes,
        validUntil: v.validUntil,
        assignedExpertName: v.assignedExpertName,
        assignedExpertPhone: v.assignedExpertPhone,
        status: "PROPOSITION_ENVOYEE",
        clientDecision: "PENDING",
        clientNotes: undefined,
        decidedAt: undefined,
        publishedAt: now,
        updatedAt: now,
      } satisfies Partial<QuoteDTO>);
      audit(ctx.user!.id, "QUOTE_PROPOSAL_PUBLISHED", quote.id, `${v.proposalAmountFCFA} FCFA`);
      commit();
      return ok({ quote });
    },
  },
  {
    method: "PUT",
    path: "/api/quotes/:id/decision",
    auth: "user",
    handler: (ctx) => {
      const quote = findQuote(ctx);
      if (!quote) return fail(404, "Devis introuvable.");
      if (!isAdmin(ctx) && quote.userId !== ctx.user!.id) return fail(403, "Ce devis ne vous appartient pas.");
      const parsed = parse(quoteDecisionSchema, ctx.body);
      if (parsed.error) return parsed.error;
      // Règle du domaine Devis : décision unique, sur une proposition chiffrée encore valable.
      const refusedDecision = checkClientDecision(quote.status as QuoteStatus, quote.validUntil);
      if (refusedDecision) return fail(409, refusedDecision);
      const accepted = parsed.data.decision === "ACCEPTE";
      const now = new Date().toISOString();
      Object.assign(quote, {
        status: accepted ? "VALIDE" : "REFUSE",
        clientDecision: accepted ? "ACCEPTED" : "REJECTED",
        clientNotes: parsed.data.notes,
        decidedAt: now,
        updatedAt: now,
      } satisfies Partial<QuoteDTO>);
      audit(
        ctx.user!.id,
        accepted ? "QUOTE_ACCEPTED" : "QUOTE_REFUSED",
        quote.id,
        isAdmin(ctx) && quote.userId !== ctx.user!.id ? "saisi par l'admin" : undefined,
      );
      commit();
      return ok({ quote });
    },
  },
  {
    method: "DELETE",
    path: "/api/quotes/:id",
    auth: "user",
    handler: (ctx) => {
      const quote = findQuote(ctx);
      if (!quote) return fail(404, "Devis introuvable.");
      if (!isAdmin(ctx)) {
        if (quote.userId !== ctx.user!.id) return fail(403, "Ce devis ne vous appartient pas.");
        const refusedCancel = checkClientCancellation(quote.status as QuoteStatus);
        if (refusedCancel) return fail(409, refusedCancel);
      }
      ctx.db.quotes = ctx.db.quotes.filter((q) => q.id !== quote.id);
      audit(ctx.user!.id, "QUOTE_DELETED", quote.id);
      commit();
      return ok({ deleted: quote.id });
    },
  },
];
