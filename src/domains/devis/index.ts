/**
 * Domaine DEVIS (futur quotes-service) : demandes de devis, propositions chiffrées, décision du client.
 * Règles pures, partagées par les écrans (formulaire, espace client, admin) et le faux serveur.
 */
import { defineLifecycle } from "@/shared/domain";

export type QuoteStatus = "EN_ATTENTE" | "EN_ETUDE" | "PROPOSITION_ENVOYEE" | "VALIDE" | "REFUSE" | "ANNULE";

export const QUOTE_STATUS_LABELS: Record<QuoteStatus, string> = {
  EN_ATTENTE: "En attente",
  EN_ETUDE: "En étude",
  PROPOSITION_ENVOYEE: "Proposition envoyée",
  VALIDE: "Accepté",
  REFUSE: "Refusé",
  ANNULE: "Annulé",
};

/** Règlement d'un devis accepté (présent pour VALIDE ou ANNULE). */
export type QuotePaymentStatus = "EN_ATTENTE" | "PAYE" | "PARTIELLEMENT_REMBOURSE" | "REMBOURSE";

export const QUOTE_PAYMENT_LABELS: Record<QuotePaymentStatus, string> = {
  EN_ATTENTE: "À régler",
  PAYE: "Payé",
  PARTIELLEMENT_REMBOURSE: "Partiellement remboursé",
  REMBOURSE: "Remboursé",
};

/** Le client peut régler en ligne un devis accepté tant qu'aucun paiement n'est confirmé. */
export function canPayQuote(q: {
  status: QuoteStatus;
  paymentStatus?: QuotePaymentStatus;
  proposalAmountFCFA?: number;
}) {
  return q.status === "VALIDE" && (q.paymentStatus ?? "EN_ATTENTE") === "EN_ATTENTE" && (q.proposalAmountFCFA ?? 0) > 0;
}

/**
 * Cycle : la demande est étudiée, une proposition chiffrée est envoyée (et peut être révisée), puis le client
 * accepte ou refuse. Après un refus, l'équipe peut envoyer une nouvelle proposition. Un devis accepté ne peut
 * plus qu'être annulé par l'admin, avec un motif (ANNULE est final).
 */
export const quoteLifecycle = defineLifecycle<QuoteStatus>({
  EN_ATTENTE: ["EN_ETUDE", "PROPOSITION_ENVOYEE"],
  EN_ETUDE: ["PROPOSITION_ENVOYEE"],
  PROPOSITION_ENVOYEE: ["PROPOSITION_ENVOYEE", "VALIDE", "REFUSE"],
  VALIDE: ["ANNULE"],
  REFUSE: ["PROPOSITION_ENVOYEE"],
  ANNULE: [],
});

/** Une proposition expire à la fin de son jour de validité. */
export function isProposalExpired(validUntil?: string | null, now: Date = new Date()): boolean {
  if (!validUntil) return false;
  const t = Date.parse(validUntil);
  return Number.isFinite(t) && t < new Date(now).setHours(0, 0, 0, 0);
}

/** L'admin peut-il (ré)envoyer une proposition ? */
export function checkProposal(status: QuoteStatus): string | null {
  if (status === "VALIDE" || status === "ANNULE")
    return "Ce devis a déjà été accepté par le client : la proposition ne peut plus être modifiée.";
  return null;
}

/** Le client peut-il accepter / refuser ? */
export function checkClientDecision(
  status: QuoteStatus,
  validUntil?: string | null,
  now: Date = new Date(),
): string | null {
  if (status === "VALIDE" || status === "REFUSE" || status === "ANNULE")
    return "Votre décision a déjà été enregistrée pour ce devis.";
  if (status !== "PROPOSITION_ENVOYEE") return "Ce devis n'a pas encore de proposition chiffrée.";
  if (isProposalExpired(validUntil, now)) return "Cette proposition a expiré : demandez une mise à jour à nos équipes.";
  return null;
}

/** L'admin met à l'étude une demande encore en attente (EN_ATTENTE → EN_ETUDE). */
export function checkQuoteReview(status: QuoteStatus): string | null {
  return quoteLifecycle.can(status, "EN_ETUDE") ? null : "Seule une demande en attente peut être mise à l'étude.";
}

/** Le client ne peut annuler qu'une demande pas encore étudiée. */
export function checkClientCancellation(status: QuoteStatus): string | null {
  return status === "EN_ATTENTE"
    ? null
    : "Seule une demande pas encore étudiée peut être annulée. Contactez-nous pour ce devis.";
}

/** L'admin annule un devis accepté (VALIDE → ANNULE) ; déjà ANNULE : même réponse, sans nouvel effet. */
export function checkQuoteCancel(status: QuoteStatus): string | null {
  return status === "VALIDE" || status === "ANNULE" ? null : "Seul un devis accepté peut être annulé de cette façon.";
}

export const QUOTE_LOCKED_MESSAGE =
  "Ce devis a été accepté : il ne peut pas être supprimé. Annulez-le (avec un motif) pour arrêter le paiement, la mission et la commission.";

/** Suppression (= archivage) : jamais pour un devis accepté, annulé ou réglé, même par l'admin. */
export function checkQuoteDeletion(q: { status: QuoteStatus; paymentStatus?: QuotePaymentStatus }): string | null {
  const paid = !!q.paymentStatus && q.paymentStatus !== "EN_ATTENTE";
  return q.status === "VALIDE" || q.status === "ANNULE" || paid ? QUOTE_LOCKED_MESSAGE : null;
}

/** Même demande renvoyée peu après (double clic, rechargement) : on renvoie la première au lieu d'en créer une autre. */
export const DUPLICATE_WINDOW_MS = 10 * 60 * 1000;

export function isDuplicateQuote(
  previous: { userId?: string | null; serviceTitle: string; description: string; createdAt: string },
  candidate: { userId?: string | null; serviceTitle: string; description: string },
  now: Date = new Date(),
): boolean {
  return (
    (previous.userId ?? null) === (candidate.userId ?? null) &&
    previous.serviceTitle.trim() === candidate.serviceTitle.trim() &&
    previous.description.trim() === candidate.description.trim() &&
    now.getTime() - Date.parse(previous.createdAt) < DUPLICATE_WINDOW_MS
  );
}
