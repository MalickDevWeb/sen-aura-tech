/**
 * Réservations faites sans compte, en attente de rattachement (jeton valable 24 h, gardé dans ce navigateur) :
 * voir @/shared/utils/claimStore. Même clé et même forme de stockage qu'avant (`bookingId`).
 */
import { createClaimStore } from "@/shared/utils/claimStore";

export interface PendingClaim {
  bookingId: string;
  token: string;
  /** Millisecondes depuis 1970. */
  savedAt: number;
}

const store = createClaimStore("sat_reservations_a_rattacher", "bookingId");

export function pendingClaims(now = Date.now()): PendingClaim[] {
  return store.list(now).map((c) => ({ bookingId: c.id, token: c.token, savedAt: c.savedAt }));
}

export function rememberClaim(bookingId: string, token: string, now = Date.now()) {
  store.remember(bookingId, token, now);
}

export function forgetClaim(bookingId: string) {
  store.forget(bookingId);
}
