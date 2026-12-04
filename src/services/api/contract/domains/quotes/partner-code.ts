/**
 * Codes facultatifs d'une demande de devis : matricule de l'ambassadeur parrain (`referrerCode`) et code du partenaire
 * apporteur (`partnerCode`, PART-001, PART-2026-0001…, lien ?partenaire=). Ignorés sans erreur s'ils ne sont pas actifs.
 */
import { code, z } from "@/shared/validation";

export const PARTNER_CODE_RE = /^PART-[A-Z0-9-]{3,20}$/;

/** Rogné, mis en majuscules, puis vérifié (même règle pour le formulaire, le lien ?partenaire= et le serveur). */
export const partnerCodeField = z
  .string()
  .trim()
  .toUpperCase()
  .regex(PARTNER_CODE_RE, "Le code partenaire n'est pas valide (ex. PART-001).");

/** "" / null → absent (champ facultatif envoyé vide). */
const emptyToUndef = (v: unknown) => (v === "" || v === null ? undefined : v);

/** Champs ajoutés au corps de POST /api/quotes/submit. */
export const quoteSubmitCodes = {
  referrerCode: z.preprocess(emptyToUndef, code("Le matricule du parrain", { min: 5, max: 30 }).optional()),
  partnerCode: z.preprocess(emptyToUndef, partnerCodeField.optional()),
};
