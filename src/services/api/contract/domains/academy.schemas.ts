/**
 * Schémas de validation du domaine c (Academy, formateur, certificats) — UNE source pour :
 *   - les formulaires (FormateurCourseUploadForm, FormateurProfileEditor, demande de versement, progression,
 *     délivrance de certificat, vérification de certificat) ;
 *   - le faux serveur (handlers/academy.ts revalide chaque corps → 400 { error, fieldErrors }) ;
 *   - le contrat (academy.ts décrit les mêmes règles pour le backend Rust, qui utilisera des requêtes paramétrées).
 *
 * Fichier séparé de `academy.ts` : le générateur `npm run contract` (Node, sans alias `@/`) importe le registre
 * des routes, il ne doit donc pas charger zod / `@/shared/validation`.
 */
import { amountFCFA, code, intRange, longText, oneOf, phoneSN, shortText, tagList, z } from "@/shared/validation";

export const COURSE_LEVELS = ["Débutant", "Intermédiaire", "Avancé", "Tous niveaux"] as const;
export const COURSE_STATUSES = ["PUBLIE", "BROUILLON"] as const;
export const PAYOUT_METHODS = ["WAVE", "ORANGE_MONEY", "VIREMENT"] as const;

/** Média : https/http, chemin du site, data URL image/vidéo (mode démo) ou URL d'objet (mode démo, gros fichier). */
const MEDIA_URL =
  /^(https?:\/\/[^\s<>"']+|\/[^\s<>"']*|data:(image|video)\/[\w.+-]+;base64,[A-Za-z0-9+/=]+|blob:[^\s<>"']+)$/;
export const mediaUrl = (label: string) =>
  z
    .string({ message: `${label} est obligatoire.` })
    .trim()
    .min(1, `${label} est obligatoire.`)
    .max(1_500_000, `${label} : fichier trop volumineux.`)
    .regex(MEDIA_URL, `${label} : adresse de média invalide.`);

/** Statuts acceptés (alias historiques de l'admin et du backend Neon). */
export function normalizeCourseStatus(v: unknown): unknown {
  if (typeof v !== "string") return v;
  const s = v.trim().toUpperCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  if (["PUBLIE", "PUBLISHED", "PUBLIC"].includes(s)) return "PUBLIE";
  if (["BROUILLON", "DRAFT", "MASQUE"].includes(s)) return "BROUILLON";
  return v;
}

/** Alias acceptés dans le corps : price → priceFCFA, statut en clair → PUBLIE / BROUILLON. */
function courseAliases(input: unknown): unknown {
  if (!input || typeof input !== "object" || Array.isArray(input)) return input;
  const o: Record<string, unknown> = { ...(input as Record<string, unknown>) };
  if (o.priceFCFA === undefined && o.price !== undefined) o.priceFCFA = o.price;
  if (o.status !== undefined) o.status = normalizeCourseStatus(o.status);
  for (const k of Object.keys(o)) if (o[k] === null) delete o[k];
  return o;
}

const courseShape = {
  title: shortText("Le titre", { min: 2, max: 160 }),
  category: shortText("Le pôle", { min: 2, max: 80 }),
  level: oneOf(COURSE_LEVELS, "Le niveau"),
  description: longText("Le programme", { required: false, max: 5000 }),
  duration: shortText("La durée", { min: 1, max: 40 }),
  priceFCFA: amountFCFA("Les frais d'inscription", { max: 5_000_000 }),
  mediaType: oneOf(["image", "video"] as const, "Le type de média"),
  mainMediaUrl: mediaUrl("Le média principal"),
  attachmentImages: z.array(mediaUrl("Le support")).max(3, "3 supports maximum."),
  curriculum: tagList("Les modules", { max: 40, itemMax: 120 }),
  status: oneOf(COURSE_STATUSES, "Le statut de publication"),
};

/** POST /api/trainer/courses — titre, durée, frais et média principal obligatoires. */
export const courseCreateSchema = z.preprocess(
  courseAliases,
  z.object({
    ...courseShape,
    description: courseShape.description.optional(),
    mediaType: courseShape.mediaType.default("image"),
    attachmentImages: courseShape.attachmentImages.default([]),
    curriculum: courseShape.curriculum.default([]),
    status: courseShape.status.default("PUBLIE"),
    category: courseShape.category.default("Développement Web & Mobile"),
    level: courseShape.level.default("Tous niveaux"),
  }),
);

/** PUT /api/trainer/courses/:id et PUT /api/courses/:id — champs présents uniquement. */
export const courseUpdateSchema = z.preprocess(courseAliases, z.object(courseShape).partial());

/** POST /api/courses (admin) — média principal facultatif, propriétaire facultatif, brouillon par défaut. */
export const adminCourseCreateSchema = z.preprocess(
  courseAliases,
  z.object({
    ...courseShape,
    description: courseShape.description.optional(),
    duration: shortText("La durée", { min: 1, max: 40, required: false }).default(""),
    mediaType: courseShape.mediaType.default("image"),
    mainMediaUrl: courseShape.mainMediaUrl.optional(),
    attachmentImages: courseShape.attachmentImages.default([]),
    curriculum: courseShape.curriculum.default([]),
    status: courseShape.status.default("BROUILLON"),
    level: courseShape.level.default("Tous niveaux"),
    ownerId: z
      .string()
      .trim()
      .regex(/^[A-Za-z0-9_-]{3,80}$/, "Formateur invalide.")
      .optional(),
  }),
);

export type CourseCreateInput = z.output<typeof courseCreateSchema>;
export type CourseUpdateInput = z.output<typeof courseUpdateSchema>;
export type AdminCourseCreateInput = z.output<typeof adminCourseCreateSchema>;

/** POST /api/courses/enroll */
export const enrollSchema = z.object({
  courseId: z
    .string({ message: "La formation est obligatoire." })
    .trim()
    .regex(/^[A-Za-z0-9_-]{3,80}$/, "Formation invalide."),
});

/** Formulaire « Vérifier un certificat » et paramètre de GET /api/certificates/verify/:certificateId */
export const certificateVerifySchema = z.object({
  certificateId: code("Le numéro de certificat", { min: 6, max: 40 }),
});

/** PUT /api/trainer/enrollments/:id */
export const progressSchema = z.object({
  progressPercent: intRange("La progression", 0, 100),
});

/** POST /api/trainer/enrollments/:id/certificate */
export const certificateIssueSchema = z.object({
  mention: shortText("La mention", { required: false, max: 80 }).optional(),
});

/** PUT /api/trainer/profile */
export const trainerProfileSchema = z.object({
  displayName: shortText("Le nom affiché", { min: 2, max: 80 }),
  academyName: shortText("Le nom de l'académie", { required: false, max: 120 }).optional(),
  domain: shortText("Le domaine d'enseignement", { min: 2, max: 80 }),
  bio: longText("La présentation", { required: false, max: 2000 }).optional(),
  region: shortText("La région", { min: 2, max: 60 }),
  whatsapp: z.union([z.literal(""), phoneSN("Le numéro WhatsApp")]).optional(),
  hourlyRateFCFA: amountFCFA("Le tarif horaire", { max: 1_000_000 }).optional(),
  certifications: tagList("Les certifications", { max: 20, itemMax: 60 }).optional(),
  available: z.boolean().optional(),
  avatar: z.union([z.literal(""), mediaUrl("La photo")]).optional(),
});
export type TrainerProfileInput = z.output<typeof trainerProfileSchema>;

/** POST /api/trainer/payouts/request */
export const payoutRequestSchema = z.object({
  amountFCFA: amountFCFA("Le montant", { min: 5000, max: 10_000_000 }),
  method: oneOf(PAYOUT_METHODS, "Le moyen de versement"),
  phone: phoneSN("Le numéro de réception"),
});
export type PayoutRequestInput = z.output<typeof payoutRequestSchema>;
