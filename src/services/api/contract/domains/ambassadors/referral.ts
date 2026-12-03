/** Contrat API, domaine e (Ambassadeurs) : parrainage par lien / QR code (clé de stockage, paramètre, lien public). */

/**
 * Parrainage : clé sessionStorage écrite par la page publique quand un visiteur arrive par le lien / QR code
 * d'un ambassadeur ACTIF (matricule vérifié). Valeur JSON : `AmbassadorReferrer`.
 * Le domaine « devis » (a) la lit pour joindre `referrerCode` à POST /api/quotes/submit
 * (voir `readAmbassadorReferrer()` dans services/api/endpoints/ambassadors.ts).
 */
export const AMBASSADOR_REFERRER_STORAGE_KEY = "sat_referrer";

export interface AmbassadorReferrer {
  /** Matricule vérifié, ex. "SAT-AMB-0007". */
  code: string;
  /** Date ISO de l'arrivée par le lien / QR code. */
  at: string;
}

/** Paramètre d'URL portant le matricule dans le lien public. */
export const AMBASSADOR_LINK_PARAM = "amb";

/** Lien public de vérification + parrainage encodé dans le QR code d'un ambassadeur. */
export function buildAmbassadorLink(origin: string, matricule: string): string {
  return `${origin.replace(/\/$/, "")}/ambassadeurs?${AMBASSADOR_LINK_PARAM}=${encodeURIComponent(matricule)}`;
}
