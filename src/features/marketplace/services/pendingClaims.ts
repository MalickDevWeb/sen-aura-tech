/**
 * Réservations faites sans compte, en attente de rattachement : le serveur a rendu un jeton (claimToken) valable
 * 24 h ; dès que le visiteur se connecte (ou crée son compte), on les rattache à son compte.
 * Gardées dans ce navigateur (localStorage) pour survivre à un rechargement ; effacées après 24 h.
 */
export interface PendingClaim {
  bookingId: string;
  token: string;
  /** Millisecondes depuis 1970. */
  savedAt: number;
}

const CLE = "sat_reservations_a_rattacher";
const VALIDITE_MS = 24 * 60 * 60 * 1000;

export function pendingClaims(now = Date.now()): PendingClaim[] {
  try {
    const liste = JSON.parse(window.localStorage.getItem(CLE) || "[]") as PendingClaim[];
    return Array.isArray(liste) ? liste.filter((c) => c?.bookingId && c?.token && now - c.savedAt < VALIDITE_MS) : [];
  } catch {
    return [];
  }
}

function ecrire(liste: PendingClaim[]) {
  try {
    if (liste.length) window.localStorage.setItem(CLE, JSON.stringify(liste));
    else window.localStorage.removeItem(CLE);
  } catch {
    /* stockage indisponible : le rattachement se fera par l'équipe si besoin */
  }
}

export function rememberClaim(bookingId: string, token: string, now = Date.now()) {
  ecrire([...pendingClaims(now).filter((c) => c.bookingId !== bookingId), { bookingId, token, savedAt: now }]);
}

export function forgetClaim(bookingId: string) {
  ecrire(pendingClaims().filter((c) => c.bookingId !== bookingId));
}
