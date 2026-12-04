/**
 * Domaine SUPPORT (futur support-service) : un ticket accepte des réponses tant qu'il n'est ni résolu,
 * ni anonymisé (demandeur supprimé), ni plein (100 messages au plus). Règles pures, partagées par les écrans
 * (client et administration) et le faux serveur. Référence : api/contracts/v1/support.yaml (tickets.reply).
 */

/** Nombre maximum de messages écrits dans un ticket. */
export const TICKET_MAX_MESSAGES = 100;

/** Pourquoi un ticket n'accepte plus de réponse. */
export type TicketLock = "ANONYMISE" | "RESOLU" | "PLEIN";

/** Messages du contrat (409 / 422). */
export const TICKET_LOCK_MESSAGES: Record<TicketLock, string> = {
  ANONYMISE: "Ce ticket est clos : son demandeur a supprimé son compte.",
  RESOLU: "Ce ticket est résolu. Ouvrez une nouvelle demande si besoin.",
  PLEIN: `Ce ticket a atteint ${TICKET_MAX_MESSAGES} messages. Ouvrez une nouvelle demande si besoin.`,
};

/** Code HTTP renvoyé pour chaque blocage (422 pour le ticket plein, 409 sinon). */
export const TICKET_LOCK_STATUS: Record<TicketLock, 409 | 422> = { ANONYMISE: 409, RESOLU: 409, PLEIN: 422 };

export interface LockableTicket {
  status: string;
  messages: readonly unknown[];
  /** Date d'anonymisation (demandeur supprimé), absente sinon. */
  anonymizedAt?: string;
}

/** Blocage d'une nouvelle réponse (null = réponse possible). L'anonymisation l'emporte sur le statut. */
export function ticketReplyLock(ticket: LockableTicket): TicketLock | null {
  if (ticket.anonymizedAt) return "ANONYMISE";
  if (ticket.status === "RESOLU") return "RESOLU";
  if (ticket.messages.length >= TICKET_MAX_MESSAGES) return "PLEIN";
  return null;
}

/** Messages encore possibles avant que le ticket soit plein. */
export const ticketMessagesLeft = (ticket: LockableTicket) => Math.max(0, TICKET_MAX_MESSAGES - ticket.messages.length);
