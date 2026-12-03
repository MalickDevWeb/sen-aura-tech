import { store } from "@/shared/state/store";
import { openQuoteDocument } from "@/features/documents";

/** Une proposition chiffrée a été publiée par SEN AURA TECH. */
export const hasProposal = (q: any) => ["PROPOSITION_ENVOYEE", "VALIDE", "Validé"].includes(q.status);
/** Le client peut encore accepter ou refuser. */
export const awaitingDecision = (q: any) => q.status === "PROPOSITION_ENVOYEE";

/** Ouvre le devis officiel (PDF) d'une proposition publiée. */
export const downloadPdf = (q: any) =>
  openQuoteDocument({
    id: q.id,
    reference: q.id,
    pole: q.pole,
    serviceTitle: q.serviceTitle,
    description: q.description,
    region: q.region || "",
    budgetFCFA: q.proposalAmountFCFA || q.budgetFCFA || 0,
    userName: q.userName || store.currentUser.fullName,
    userPhone: q.userPhone || store.currentUser.phone,
    userEmail: q.userEmail || store.currentUser.email,
    status: q.status,
    createdAt: q.publishedAt || q.createdAt,
    validUntil: q.validUntil,
    items: q.items?.map((it: any) => ({ description: it.description, totalFCFA: it.totalFCFA })),
  });
