/**
 * Schémas de validation du domaine e (Ambassadeurs) — UNE source pour :
 *   - les formulaires (candidature, déclaration / modification de prospect, validation de candidature, suspension,
 *     signature d'un contrat, demande de retrait, versement d'un retrait, vérification d'un matricule) ;
 *   - le faux serveur (handlers/ambassadors.ts revalide chaque corps → 400 { error, fieldErrors }) ;
 *   - le contrat (ambassadors.ts décrit les mêmes règles pour le backend Rust, qui utilisera des requêtes paramétrées).
 *
 * Fichier séparé de `ambassadors.ts` : le générateur `npm run contract` (Node, sans alias `@/`) importe le registre
 * des routes, il ne doit donc pas charger zod / `@/shared/validation`.
 */
import {
  amountFCFA,
  code,
  email,
  httpsUrl,
  intRange,
  longText,
  oneOf,
  personName,
  phoneSN,
  shortText,
  tagList,
  z,
} from "@/shared/validation";

export const AMBASSADOR_TIER_VALUES = ["BRONZE", "SILVER", "GOLD", "ELITE"] as const;
export const APPLICATION_DECISIONS = ["VALIDE", "REFUSE", "COMPLEMENT_DEMANDE", "SUSPENDU"] as const;
export const PROSPECT_STATUS_VALUES = [
  "NOUVEAU",
  "CONTACTE",
  "PROPOSITION_ENVOYEE",
  "NEGOCIATION",
  "PROJET_SIGNE",
  "PAYE",
  "PERDU",
] as const;
/** Étapes réservées à l'équipe SEN AURA TECH (elles créent / valident une commission). */
export const ADMIN_ONLY_PROSPECT_STATUSES = ["PROJET_SIGNE", "PAYE"] as const;
export const AMBASSADOR_PAYOUT_METHODS = ["WAVE", "ORANGE_MONEY", "VIREMENT"] as const;
export const MIN_PAYOUT_FCFA = 5_000;

/** Champ facultatif : chaîne vide → undefined. */
const optional = <T extends z.ZodTypeAny>(schema: T) =>
  z.union([z.literal("").transform(() => undefined), schema]).optional();

/** Montant facultatif saisi dans un champ texte (vide → undefined). */
const optionalAmount = (label: string, opts?: { min?: number; max?: number }) =>
  z.union([z.literal("").transform(() => undefined), amountFCFA(label, opts)]).optional();

/** Matricule ambassadeur : lettres, chiffres, tirets (4 à 24), mis en majuscules. Ex. SAT-AMB-0007. */
export const matriculeSchema = code("Le matricule", { min: 4, max: 24 });

/** Formulaire « Vérifier un ambassadeur » (page publique). */
export const ambassadorVerifySchema = z.object({ matricule: matriculeSchema });

/** Téléphone international (candidats hors Sénégal acceptés) : 8 à 15 chiffres, « + » facultatif. */
const phoneIntl = (label = "Le téléphone") =>
  z
    .string({ message: `${label} est obligatoire.` })
    .trim()
    .min(1, `${label} est obligatoire.`)
    .max(25, `${label} est trop long.`)
    .regex(/^\+?[\d\s().-]+$/, `${label} ne doit contenir que des chiffres.`)
    .refine((v) => {
      const n = v.replace(/\D/g, "").length;
      return n >= 8 && n <= 15;
    }, `${label} doit contenir de 8 à 15 chiffres.`);

/* ------------------------------------------------------------------ */
/* Candidature (POST /api/ambassadors/apply)                            */
/* ------------------------------------------------------------------ */

/** Corps de l'API (revalidé par le serveur). */
export const ambassadorApplySchema = z.object({
  fullName: personName("Le nom complet"),
  email: email({ required: true }),
  phone: phoneIntl(),
  country: shortText("Le pays", { min: 2, max: 60 }),
  city: shortText("La ville", { min: 2, max: 80 }),
  profession: shortText("La profession", { min: 2, max: 120 }),
  experience: longText("L'expérience", { min: 10, max: 3000 }),
  skills: tagList("Les compétences", { max: 15, itemMax: 40 }).optional(),
  contactDomains: z
    .array(shortText("Le secteur", { min: 1, max: 60 }))
    .min(1, "Choisissez au moins un secteur.")
    .max(12, "12 secteurs maximum."),
  socialNetworks: z
    .record(z.string().max(20), shortText("Le réseau social", { min: 0, max: 300, required: false }))
    .optional(),
  motivation: longText("La motivation", { min: 20, max: 3000 }),
  cvUrl: httpsUrl("Le lien du CV"),
  linkedinUrl: httpsUrl("Le lien LinkedIn"),
  portfolioUrl: httpsUrl("Le lien du portfolio"),
  githubUrl: httpsUrl("Le lien GitHub"),
  avatarUrl: httpsUrl("La photo"),
});
export type AmbassadorApplyInput = z.input<typeof ambassadorApplySchema>;

/** Formulaire de candidature en 4 étapes (mêmes briques ; chaque étape valide son sous-ensemble). */
export const ambassadorApplicationFormSchema = z.object({
  firstName: personName("Le prénom"),
  lastName: personName("Le nom"),
  email: email({ required: true }),
  phone: phoneIntl(),
  country: shortText("Le pays", { min: 2, max: 60 }),
  city: shortText("La ville", { min: 2, max: 80 }),
  termsAccepted: z.literal(true, { message: "Vous devez accepter les conditions du programme." }),
  profession: shortText("La profession", { min: 2, max: 120 }),
  experience: longText("L'expérience", { min: 10, max: 3000 }),
  linkedinUrl: httpsUrl("Le lien LinkedIn"),
  portfolioUrl: httpsUrl("Le lien du portfolio"),
  contactDomains: z.array(z.string()).min(1, "Choisissez au moins un secteur."),
  motivation: longText("La motivation", { min: 20, max: 3000 }),
});
export const APPLICATION_STEP_FIELDS = [
  ["firstName", "lastName", "email", "phone", "country", "city", "termsAccepted"],
  ["profession", "experience", "linkedinUrl", "portfolioUrl"],
  ["contactDomains"],
  ["motivation"],
] as const;

/* ------------------------------------------------------------------ */
/* Décision sur une candidature (POST /api/ambassadors/applications/:id/status) */
/* ------------------------------------------------------------------ */

export const applicationDecisionSchema = z
  .object({
    status: oneOf(APPLICATION_DECISIONS, "Le statut"),
    ambassadorCode: matriculeSchema.optional(),
    tier: oneOf(AMBASSADOR_TIER_VALUES, "Le palier").optional(),
    commissionRatePercent: intRange("Le taux de commission", 1, 100).optional(),
    feedbackNotes: longText("Le message", { min: 0, max: 1000, required: false }).optional(),
  })
  .superRefine((v, ctx) => {
    if ((v.status === "REFUSE" || v.status === "SUSPENDU") && (v.feedbackNotes || "").length < 5) {
      ctx.addIssue({ code: "custom", path: ["feedbackNotes"], message: "Indiquez le motif (5 caractères minimum)." });
    }
  });
export type ApplicationDecisionInput = z.input<typeof applicationDecisionSchema>;

// Complément d'une candidature (POST /api/v1/ambassadeurs/moi/candidature/complement) : fichier voisin.
export { ambassadorComplementSchema, type AmbassadorComplementInput } from "./ambassadors-complement.schemas";

/* ------------------------------------------------------------------ */
/* Prospects                                                           */
/* ------------------------------------------------------------------ */

const prospectFields = {
  companyName: shortText("Le nom de l'entreprise", { min: 2, max: 120 }),
  contactName: personName("Le nom du contact"),
  phone: phoneSN("Le téléphone"),
  email: email(),
  sector: shortText("Le secteur", { min: 2, max: 60 }),
  city: shortText("La ville", { min: 2, max: 80 }),
  clientNeed: longText("Le besoin du client", { min: 5, max: 2000 }),
  estimatedBudgetFCFA: optionalAmount("Le budget estimé", { min: 0, max: 5_000_000_000 }),
  source: optional(shortText("La source", { min: 2, max: 60 })),
  notes: optional(longText("Les notes", { min: 0, max: 2000, required: false })),
};

/** Déclaration d'un prospect par un ambassadeur (son matricule est celui de la session). */
export const prospectCreateSchema = z.object(prospectFields);
export type ProspectCreateInput = z.input<typeof prospectCreateSchema>;

/** Déclaration par l'administration : + matricule de l'ambassadeur attribué. */
export const adminProspectCreateSchema = z.object({ ...prospectFields, ambassadorCode: matriculeSchema });
export type AdminProspectCreateInput = z.input<typeof adminProspectCreateSchema>;

/** Modification d'un prospect (champs non protégés ; companyName réservé à l'admin côté serveur). */
export const prospectUpdateSchema = z.object(prospectFields).partial();
export type ProspectUpdateInput = z.input<typeof prospectUpdateSchema>;

/** Changement d'étape ; montant et taux : signature par l'admin. */
export const prospectStatusSchema = z.object({
  status: oneOf(PROSPECT_STATUS_VALUES, "L'étape"),
  signedAmountFCFA: optionalAmount("Le montant signé", { min: 1, max: 5_000_000_000 }),
  commissionRatePercent: z
    .union([z.literal("").transform(() => undefined), intRange("Le taux de commission", 1, 100)])
    .optional(),
});
export type ProspectStatusInput = z.input<typeof prospectStatusSchema>;

/** Formulaire « Enregistrer le contrat signé » (admin). */
export const signDealSchema = z.object({
  signedAmountFCFA: amountFCFA("Le montant signé", { min: 1, max: 5_000_000_000 }),
  commissionRatePercent: intRange("Le taux de commission", 1, 100),
});

/* ------------------------------------------------------------------ */
/* Retraits                                                            */
/* ------------------------------------------------------------------ */

export const payoutRequestSchema = z
  .object({
    amountFCFA: amountFCFA("Le montant", { min: MIN_PAYOUT_FCFA, max: 100_000_000 }),
    payoutMethod: oneOf(AMBASSADOR_PAYOUT_METHODS, "Le moyen de versement"),
    payoutPhone: z
      .string({ message: "Le compte de réception est obligatoire." })
      .trim()
      .max(40, "Compte de réception trop long."),
  })
  .superRefine((v, ctx) => {
    if (v.payoutMethod === "VIREMENT") {
      if (!/^[A-Z0-9 ]{10,40}$/i.test(v.payoutPhone))
        ctx.addIssue({
          code: "custom",
          path: ["payoutPhone"],
          message: "IBAN / RIB invalide (10 à 40 lettres et chiffres).",
        });
    } else {
      const res = phoneSN("Le numéro de réception").safeParse(v.payoutPhone);
      if (!res.success)
        ctx.addIssue({
          code: "custom",
          path: ["payoutPhone"],
          message: res.error.issues[0]?.message || "Numéro invalide.",
        });
    }
  })
  // Numéro Wave / OM enregistré au format normalisé (+221 …), comme les autres téléphones.
  .transform((v) =>
    v.payoutMethod === "VIREMENT" ? v : { ...v, payoutPhone: phoneSN("Le numéro de réception").parse(v.payoutPhone) },
  );
export type PayoutRequestInput = z.input<typeof payoutRequestSchema>;

export const payoutProcessSchema = z
  .object({
    decision: oneOf(["PAYE", "REJETE"] as const, "La décision").default("PAYE"),
    transactionRef: optional(
      z
        .string()
        .trim()
        .min(4, "La référence : 4 caractères minimum.")
        .max(60, "La référence : 60 caractères maximum.")
        .regex(
          /^[A-Za-z0-9._/-]+$/,
          "La référence ne doit contenir que des lettres, chiffres, points, tirets ou barres obliques.",
        ),
    ),
    notes: optional(longText("La note", { min: 0, max: 1000, required: false })),
  })
  .superRefine((v, ctx) => {
    if (v.decision === "PAYE" && !v.transactionRef)
      ctx.addIssue({
        code: "custom",
        path: ["transactionRef"],
        message: "Saisissez la référence de la transaction effectuée.",
      });
    if (v.decision === "REJETE" && (v.notes || "").length < 5)
      ctx.addIssue({ code: "custom", path: ["notes"], message: "Indiquez le motif du rejet (5 caractères minimum)." });
  });
export type PayoutProcessInput = z.input<typeof payoutProcessSchema>;
