import type { QuoteRequestDTO } from "@/services/api/contract/types";
import { openQuoteDocument } from "@/features/documents";
import { getSession } from "@/shared/shell";

/** Une proposition chiffrée a été publiée par SEN AURA TECH (elle reste lisible après une annulation). */
export const hasProposal = (q: QuoteRequestDTO) =>
  q.status === "PROPOSITION_ENVOYEE" || q.status === "VALIDE" || q.status === "ANNULE";
/** Le client peut encore accepter ou refuser. */
export const awaitingDecision = (q: QuoteRequestDTO) => q.status === "PROPOSITION_ENVOYEE";

/** Ouvre le devis officiel (PDF) d'une proposition publiée. */
export const downloadPdf = (q: QuoteRequestDTO) =>
  openQuoteDocument({
    id: q.id,
    reference: q.id,
    pole: q.pole,
    serviceTitle: q.serviceTitle,
    description: q.description,
    region: q.region,
    budgetFCFA: q.proposalAmountFCFA || q.budgetFCFA || 0,
    userName: q.userName || getSession().user.fullName,
    userPhone: q.userPhone || getSession().user.phone,
    userEmail: q.userEmail || getSession().user.email,
    status: q.status,
    createdAt: q.publishedAt || q.createdAt,
    validUntil: q.validUntil,
    items: q.items?.map((it) => ({ description: it.description, totalFCFA: it.totalFCFA })),
  });
