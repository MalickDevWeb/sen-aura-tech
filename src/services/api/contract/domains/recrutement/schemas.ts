/**
 * Contrat API — Recrutement (api/contracts/v1/contenu.yaml) : schémas zod = LA règle de validation des formulaires
 * (page « Rejoindre », administration) ; le backend applique les mêmes règles (400 `{ error, fieldErrors }`).
 */
import {
  CV_DECISION_STATUSES,
  CV_PURPOSES,
  OFFER_TARGET_STATUSES,
  OFFER_TYPES,
  RECRUITMENT_MSG,
  WORK_MODES,
  todayIso,
} from "@/domains/contenu";
import { email, longText, oneOf, personName, phoneSN, shortText, z } from "@/shared/validation";

/** "" / null → undefined (champs facultatifs envoyés vides par les formulaires). */
const emptyToUndef = (v: unknown) => (v === "" || v === null ? undefined : v);
const optional = <T extends z.ZodTypeAny>(schema: T) => z.preprocess(emptyToUndef, schema.optional());

/** POST /api/community/cv-submission — vivier, réponse à une offre, bénévolat ou participation. */
export const cvSubmissionSchema = z
  .object({
    fullName: personName("Le nom complet"),
    email: email({ required: true }),
    phone: phoneSN("Le téléphone"),
    speciality: shortText("La spécialité", { max: 80 }),
    experienceLevel: shortText("Le niveau d'expérience", { max: 60 }),
    linkedinUrl: optional(
      z
        .string()
        .trim()
        .max(300, "Le lien LinkedIn est trop long.")
        .refine(
          (v) => /^https:\/\/([\w-]+\.)*linkedin\.com\/[^\s<>"']*$/i.test(v),
          "Lien LinkedIn invalide (https://www.linkedin.com/in/…).",
        ),
    ),
    bioSkills: optional(longText("La présentation", { min: 0, max: 2000, required: false })),
    /** URL renvoyée par POST /api/upload (https://). */
    cvUrl: optional(
      z
        .string()
        .max(2048, "Lien du CV trop long.")
        .refine((v) => v.startsWith("https://"), "Lien du CV invalide."),
    ),
    cvFileName: optional(shortText("Le nom du fichier", { min: 1, max: 160 })),
    /** Absent = CANDIDATURE_SPONTANEE. */
    purpose: optional(oneOf(CV_PURPOSES, "L'objet de la candidature")),
    offerId: optional(
      z
        .string()
        .trim()
        .toUpperCase()
        .regex(/^OFR-[A-Z0-9-]{1,30}$/, "L'offre n'est pas valide."),
    ),
  })
  .superRefine((v, ctx) => {
    const purpose = v.purpose ?? "CANDIDATURE_SPONTANEE";
    if (purpose === "OFFRE" && !v.offerId)
      ctx.addIssue({ code: "custom", path: ["offerId"], message: RECRUITMENT_MSG.offerRequired });
    if (purpose !== "OFFRE" && v.offerId)
      ctx.addIssue({ code: "custom", path: ["offerId"], message: RECRUITMENT_MSG.offerOnlyWithPurpose });
  });
export type CvSubmissionInput = z.input<typeof cvSubmissionSchema>;

/** POST /api/v1/contenu/admin/offres-recrutement et PUT …/{id} — offre créée en BROUILLON. */
export const recruitmentOfferSchema = z.object({
  title: shortText("Le titre", { min: 5, max: 120 }),
  type: optional(oneOf(OFFER_TYPES, "Le type d'offre")),
  location: optional(shortText("Le lieu", { min: 2, max: 80 })),
  workMode: optional(oneOf(WORK_MODES, "Le mode de travail")),
  description: longText("La description", { min: 20, max: 5000 }),
  profile: optional(longText("Le profil recherché", { min: 10, max: 3000 })),
  deadline: optional(
    z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "La date limite n'est pas valide (AAAA-MM-JJ).")
      .refine((v) => !Number.isNaN(Date.parse(v)), "La date limite n'est pas valide (AAAA-MM-JJ).")
      .refine((v) => v >= todayIso(), "La date limite doit être aujourd'hui ou plus tard."),
  ),
  imageUrl: z.preprocess(
    (v) => (typeof v === "string" && !v.trim() ? undefined : v),
    z
      .string()
      .transform((v) => v.trim())
      .pipe(
        z
          .string()
          .max(2048, "Adresse du visuel invalide (https:// attendu).")
          .refine((v) => v.startsWith("https://") && !/\s/.test(v), "Adresse du visuel invalide (https:// attendu)."),
      )
      .optional(),
  ),
  applicationEmail: email(),
});
export type RecruitmentOfferInput = z.input<typeof recruitmentOfferSchema>;

/** PUT /api/v1/contenu/admin/offres-recrutement/{id}/statut */
export const offerStatusSchema = z.object({ status: oneOf(OFFER_TARGET_STATUSES, "Le statut") });
export type OfferStatusInput = z.input<typeof offerStatusSchema>;

/** PUT /api/v1/contenu/admin/candidatures-cv/{id}/statut — note absente = inchangée, vide = effacée. */
export const cvDecisionSchema = z.object({
  status: oneOf(CV_DECISION_STATUSES, "Le statut"),
  internalNote: longText("La note interne", { min: 0, max: 2000, required: false }).optional(),
});
export type CvDecisionInput = z.input<typeof cvDecisionSchema>;
