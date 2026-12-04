/**
 * Domaine e (Ambassadeurs) : complément d'une candidature (POST /api/v1/ambassadeurs/moi/candidature/complement).
 * Même schéma pour le formulaire « Envoyer le complément » et le faux serveur ; réexporté par ambassadors.schemas.ts.
 */
import { httpsUrl, longText, tagList, z } from "@/shared/validation";

/** Champ facultatif : chaîne vide → undefined. */
const optional = <T extends z.ZodTypeAny>(schema: T) =>
  z.union([z.literal("").transform(() => undefined), schema]).optional();

/** Réponse du candidat au complément demandé ; les champs facultatifs remplacent ceux du dépôt. */
export const ambassadorComplementSchema = z.object({
  complementMessage: longText("Votre réponse", { min: 5, max: 2000 }),
  experience: optional(longText("L'expérience", { min: 10, max: 3000 })),
  motivation: optional(longText("La motivation", { min: 20, max: 3000 })),
  skills: tagList("Les compétences", { max: 15, itemMax: 40 }).optional(),
  cvUrl: httpsUrl("Le lien du CV"),
  linkedinUrl: httpsUrl("Le lien LinkedIn"),
  portfolioUrl: httpsUrl("Le lien du portfolio"),
  githubUrl: httpsUrl("Le lien GitHub"),
  avatarUrl: httpsUrl("La photo"),
});
export type AmbassadorComplementInput = z.input<typeof ambassadorComplementSchema>;
