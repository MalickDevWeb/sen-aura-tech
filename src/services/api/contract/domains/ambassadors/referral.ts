/** Contrat API, domaine e (Ambassadeurs) : parrainage par lien / QR code (clé de stockage, paramètre, lien public). */
import { z } from "@/shared/validation";

/**
 * Parrainage : clé de stockage (navigateur, via @/shared/storage) écrite dès qu'un visiteur arrive sur le site par
 * le lien `?amb=<MATRICULE>` (ou le QR code) d'un ambassadeur, puis confirmée (ou effacée) par le serveur. Valeur JSON :
 * `AmbassadorReferrer`, gardée `REFERRER_TTL_DAYS` jours.
 * Le code est joint en `referrerCode` à l'inscription (POST /api/db/users/sync), au passage de commande
 * (POST /api/checkout/process) et aux demandes de devis (POST /api/quotes/submit) :
 * voir `readAmbassadorReferrer()` dans services/api/endpoints/ambassadors.ts.
 */
export const AMBASSADOR_REFERRER_STORAGE_KEY = "sat_referrer";

/** Durée de vie du parrainage mémorisé (jours). */
export const REFERRER_TTL_DAYS = 30;

export interface AmbassadorReferrer {
  /** Matricule vérifié, ex. "SAT-AMB-0007". */
  code: string;
  /** Nom public de l'ambassadeur (carte vérifiée), pour « Parrainé par … ». */
  name?: string;
  /** Date ISO de l'arrivée par le lien / QR code. */
  at: string;
  /**
   * Code pas encore confirmé par le serveur (vérification lente ou impossible à l'arrivée) : gardé quand même, et
   * revérifié au prochain chargement. Le serveur ignore de toute façon un code invalide (`referrerAccepted: false`).
   */
  unverified?: boolean;
}

/** Paramètre d'URL portant le matricule dans le lien public. */
export const AMBASSADOR_LINK_PARAM = "amb";

/** Lien public de vérification + parrainage encodé dans le QR code d'un ambassadeur. */
export function buildAmbassadorLink(origin: string, matricule: string): string {
  return `${origin.replace(/\/$/, "")}/ambassadeurs?${AMBASSADOR_LINK_PARAM}=${encodeURIComponent(matricule)}`;
}

/** Code de parrainage mis en forme : rogné, en majuscules, 5 à 30 caractères A-Z, 0-9 et tirets ; sinon `undefined`. */
export function normalizeReferrerCode(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const code = value.trim().toUpperCase();
  return /^[A-Z0-9-]{5,30}$/.test(code) ? code : undefined;
}

/**
 * Champ `referrerCode` (inscription, commande) : jamais d'erreur. Un code mal formé est simplement ignoré
 * (le serveur répond alors `referrerAccepted: false`) : un code invalide ne bloque jamais l'achat.
 */
export const referrerCodeField = z.unknown().optional().transform(normalizeReferrerCode);
