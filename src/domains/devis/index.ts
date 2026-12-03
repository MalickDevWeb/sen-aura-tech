/**
 * Domaine DEVIS (futur quotes-service) : demandes de devis, propositions chiffrées, décision du client.
 * Règles pures, partagées par les écrans (formulaire, espace client, admin) et le faux serveur.
 */
import { defineLifecycle } from "@/shared/domain";

export type QuoteStatus = "EN_ATTENTE" | "EN_ETUDE" | "PROPOSITION_ENVOYEE" | "VALIDE" | "REFUSE";

export const QUOTE_STATUS_LABELS: Record<QuoteStatus, string> = {
  EN_ATTENTE: "En attente",
  EN_ETUDE: "En étude",
  PROPOSITION_ENVOYEE: "Proposition envoyée",
  VALIDE: "Accepté",
  REFUSE: "Refusé",
};

/**
 * Cycle : la demande est étudiée, une proposition chiffrée est envoyée (et peut être révisée), puis le client
 * accepte ou refuse. Accepté est définitif ; après un refus, l'équipe peut envoyer une nouvelle proposition.
 */
export const quoteLifecycle = defineLifecycle<QuoteStatus>({
  EN_ATTENTE: ["EN_ETUDE", "PROPOSITION_ENVOYEE"],
  EN_ETUDE: ["PROPOSITION_ENVOYEE"],
  PROPOSITION_ENVOYEE: ["PROPOSITION_ENVOYEE", "VALIDE", "REFUSE"],
  VALIDE: [],
  REFUSE: ["PROPOSITION_ENVOYEE"],
});

/** Une proposition expire à la fin de son jour de validité. */
export function isProposalExpired(validUntil?: string | null, now: Date = new Date()): boolean {
  if (!validUntil) return false;
  const t = Date.parse(validUntil);
  return Number.isFinite(t) && t < new Date(now).setHours(0, 0, 0, 0);
}

/** L'admin peut-il (ré)envoyer une proposition ? */
export function checkProposal(status: QuoteStatus): string | null {
  if (status === "VALIDE")
    return "Ce devis a déjà été accepté par le client : la proposition ne peut plus être modifiée.";
  return null;
}

/** Le client peut-il accepter / refuser ? */
export function checkClientDecision(
  status: QuoteStatus,
  validUntil?: string | null,
  now: Date = new Date(),
): string | null {
  if (status === "VALIDE" || status === "REFUSE") return "Votre décision a déjà été enregistrée pour ce devis.";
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
