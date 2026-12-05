/**
 * Demandes faites sans compte (réservation, commande), en attente de rattachement : le serveur a rendu un jeton
 * (claimToken) valable 24 h ; dès que le visiteur se connecte (ou crée son compte), on les rattache à son compte.
 * Gardées dans ce navigateur (localStorage) pour survivre à un rechargement ; effacées après 24 h.
 */
export interface StoredClaim {
  id: string;
  token: string;
  /** Millisecondes depuis 1970. */
  savedAt: number;
}

const VALIDITE_MS = 24 * 60 * 60 * 1000;

/** Liste des jetons gardée sous la clé `cle` ; `champId` : nom du champ identifiant dans le stockage. */
export function createClaimStore(cle: string, champId = "id") {
  const lire = (now = Date.now()): StoredClaim[] => {
    try {
      const brut = JSON.parse(window.localStorage.getItem(cle) || "[]") as Record<string, unknown>[];
      if (!Array.isArray(brut)) return [];
      return brut
        .map((c) => ({ id: String(c?.[champId] ?? ""), token: String(c?.token ?? ""), savedAt: Number(c?.savedAt) }))
        .filter((c) => c.id && c.token && now - c.savedAt < VALIDITE_MS);
    } catch {
      return [];
    }
  };

  const ecrire = (liste: StoredClaim[]) => {
    try {
      const brut = liste.map((c) => ({ [champId]: c.id, token: c.token, savedAt: c.savedAt }));
      if (brut.length) window.localStorage.setItem(cle, JSON.stringify(brut));
      else window.localStorage.removeItem(cle);
    } catch {
      /* stockage indisponible : le rattachement se fera par l'équipe si besoin */
    }
  };

  return {
    list: lire,
    remember(id: string, token: string, now = Date.now()) {
      ecrire([...lire(now).filter((c) => c.id !== id), { id, token, savedAt: now }]);
    },
    forget(id: string) {
      ecrire(lire().filter((c) => c.id !== id));
    },
  };
}
